import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import { analyzeResumeWithLLM } from '../services/llm.service.js';
import { createScanSchema } from '../validators/scan.validator.js';

const hasPdfMagicBytes = (buffer) =>
  Buffer.isBuffer(buffer) &&
  buffer.length >= 5 &&
  buffer.subarray(0, 5).toString('ascii') === '%PDF-';

const extractPdfText = async (buffer) => {
  if (!globalThis.pdfjsWorker) {
    globalThis.pdfjsWorker = await import(
      'pdfjs-dist/legacy/build/pdf.worker.mjs'
    );
  }
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: buffer, verbosity: 0 });
  try {
    const result = await parser.getText();
    return (result?.text || '').trim();
  } finally {
    await parser.destroy().catch(() => {});
  }
};

export const createScan = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'Resume PDF file is required under field name "resume".',
      });
    }

    const parsedBody = createScanSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      const firstIssue = parsedBody.error.issues[0];
      return res.status(400).json({
        message: firstIssue?.message || 'Invalid scan request.',
      });
    }

    if (!hasPdfMagicBytes(req.file.buffer)) {
      return res.status(400).json({
        message: 'Uploaded file is not a valid PDF document.',
      });
    }

    let resumeText = '';
    try {
      resumeText = await extractPdfText(req.file.buffer);
    } catch (parseError) {
      console.error('PDF parse error:', parseError);
      return res.status(400).json({
        message: 'Unable to parse the uploaded PDF file.',
      });
    }

    if (!resumeText) {
      return res.status(400).json({
        message:
          'No readable text was found in this PDF. Please upload a text-based PDF resume.',
      });
    }

    const { jobRoleId } = parsedBody.data;
    const jobRole = await JobRole.findOne({ _id: jobRoleId, isActive: true });
    if (!jobRole) {
      return res.status(404).json({
        message: 'Active job role not found.',
      });
    }

    const analysis = await analyzeResumeWithLLM({ resumeText, jobRole });

    const createdScan = await ResumeScan.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      heuristicScore: analysis.heuristicScore,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      feedback: analysis.feedback,
    });

    const populatedScan = await ResumeScan.findById(createdScan._id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    return res.status(201).json({
      scan: populatedScan,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyScans = async (req, res, next) => {
  try {
    const scans = await ResumeScan.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company requiredSkills');

    return res.status(200).json({
      items: scans,
    });
  } catch (error) {
    return next(error);
  }
};
