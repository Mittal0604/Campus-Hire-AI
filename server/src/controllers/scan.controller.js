import { extractText } from 'unpdf';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import User from '../models/User.js';
import { analyzeResumeWithLLM } from '../services/llm.service.js';
import { createScanSchema } from '../validators/scan.validator.js';

const hasPdfMagicBytes = (buffer) =>
  Buffer.isBuffer(buffer) &&
  buffer.length >= 5 &&
  buffer.subarray(0, 5).toString('ascii') === '%PDF-';

const extractPdfText = async (buffer) => {
  const { text } = await extractText(new Uint8Array(buffer), {
    mergePages: true,
  });
  return (text || '').trim();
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

    const { jobRoleId, scanType } = parsedBody.data;
    const isPremium = scanType === 'premium';

    const jobRole = await JobRole.findOne({ _id: jobRoleId, isActive: true });
    if (!jobRole) {
      return res.status(404).json({
        message: 'Active job role not found.',
      });
    }

    let reservedCredit = false;
    let remainingCredits = req.user.premiumScanCredits ?? 0;

    if (isPremium) {
      if (remainingCredits <= 0) {
        return res.status(402).json({
          message:
            'Insufficient premium scan credits. Purchase a Premium Scan pack (₹99) to unlock deep reports.',
        });
      }

      const decrementedUser = await User.findOneAndUpdate(
        { _id: req.user._id, premiumScanCredits: { $gt: 0 } },
        { $inc: { premiumScanCredits: -1 } },
        { returnDocument: 'after' }
      ).select('premiumScanCredits');

      if (!decrementedUser) {
        return res.status(402).json({
          message:
            'Insufficient premium scan credits. Purchase a Premium Scan pack (₹99) to unlock deep reports.',
        });
      }

      reservedCredit = true;
      remainingCredits = decrementedUser.premiumScanCredits;
    }

    let createdScan;
    try {
      const analysis = await analyzeResumeWithLLM({
        resumeText,
        jobRole,
        scanType,
      });

      createdScan = await ResumeScan.create({
        userId: req.user._id,
        jobRoleId: jobRole._id,
        scanType,
        heuristicScore: analysis.heuristicScore,
        matchedSkills: analysis.matchedSkills,
        missingSkills: analysis.missingSkills,
        feedback: analysis.feedback,
        atsKeywordBreakdown: isPremium ? analysis.atsKeywordBreakdown || [] : [],
        rewrittenBullets: isPremium ? analysis.rewrittenBullets || [] : [],
      });
    } catch (scanError) {
      if (reservedCredit) {
        await User.findByIdAndUpdate(req.user._id, {
          $inc: { premiumScanCredits: 1 },
        }).catch((refundErr) => {
          console.error('Failed to refund premium scan credit:', refundErr);
        });
      }
      throw scanError;
    }

    const populatedScan = await ResumeScan.findById(createdScan._id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    return res.status(201).json({
      scan: populatedScan,
      remainingCredits,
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
