import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import User from '../models/User.js';
import { escapeRegex, queryJobRoles } from '../utils/jobQuery.js';

const STUDENT_SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1, createdAt: -1 },
};

export const getAdminAnalytics = async (_req, res, next) => {
  try {
    const [
      totalStudents,
      totalAdmins,
      totalScans,
      totalInterviews,
      activeJobRoles,
      totalJobRoles,
      scanStats,
      missingSkillAgg,
      studentBestScores,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'admin' }),
      ResumeScan.countDocuments(),
      InterviewSession.countDocuments(),
      JobRole.countDocuments({ isActive: true }),
      JobRole.countDocuments(),
      ResumeScan.aggregate([
        {
          $group: {
            _id: null,
            avgScore: { $avg: '$heuristicScore' },
          },
        },
      ]),
      ResumeScan.aggregate([
        { $unwind: '$missingSkills' },
        {
          $group: {
            _id: '$missingSkills',
            missingCount: { $sum: 1 },
          },
        },
        { $sort: { missingCount: -1 } },
        { $limit: 5 },
      ]),
      ResumeScan.aggregate([
        {
          $group: {
            _id: '$userId',
            avgScore: { $avg: '$heuristicScore' },
          },
        },
      ]),
    ]);

    const averageHeuristicScore =
      scanStats.length > 0 ? Math.round(scanStats[0].avgScore || 0) : 0;

    let readyCount = 0;
    let developingCount = 0;
    let supportCount = 0;

    studentBestScores.forEach((entry) => {
      if (entry.avgScore >= 80) readyCount += 1;
      else if (entry.avgScore >= 60) developingCount += 1;
      else supportCount += 1;
    });

    const scannedStudentsCount = studentBestScores.length;
    const placedOrInterviewReadyPct =
      scannedStudentsCount > 0
        ? Math.round((readyCount / scannedStudentsCount) * 100)
        : 0;

    const topMissingSkills = missingSkillAgg.map((item) => ({
      skill: item._id,
      missingCount: item.missingCount,
      percentage:
        totalScans > 0 ? Math.round((item.missingCount / totalScans) * 100) : 0,
    }));

    return res.status(200).json({
      totalStudents,
      totalAdmins,
      totalScans,
      totalInterviews,
      activeJobRoles,
      totalJobRoles,
      averageHeuristicScore,
      placedOrInterviewReadyPct,
      scannedStudentsCount,
      topMissingSkills,
      readinessBands: [
        { label: 'Ready (80–100%)', count: readyCount, colorClass: 'bg-emerald-500' },
        { label: 'Developing (60–79%)', count: developingCount, colorClass: 'bg-indigo-500' },
        { label: 'Needs Support (<60%)', count: supportCount, colorClass: 'bg-amber-500' },
      ],
    });
  } catch (error) {
    return next(error);
  }
};

export const getRegisteredStudents = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      sortBy = 'newest',
    } = req.validatedQuery || req.query;

    const filter = { role: 'student' };
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: pattern }, { email: pattern }];
    }

    const sort = STUDENT_SORT_OPTIONS[sortBy] || STUDENT_SORT_OPTIONS.newest;
    const skip = (page - 1) * limit;

    const [students, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const studentIds = students.map((s) => s._id);

    const [scanSummaries, interviewSummaries] =
      studentIds.length > 0
        ? await Promise.all([
            ResumeScan.aggregate([
              { $match: { userId: { $in: studentIds } } },
              {
                $group: {
                  _id: '$userId',
                  scansCount: { $sum: 1 },
                  avgHeuristicScore: { $avg: '$heuristicScore' },
                  lastScanAt: { $max: '$createdAt' },
                },
              },
            ]),
            InterviewSession.aggregate([
              { $match: { userId: { $in: studentIds } } },
              {
                $group: {
                  _id: '$userId',
                  interviewsCount: { $sum: 1 },
                },
              },
            ]),
          ])
        : [[], []];

    const scanMap = new Map(
      scanSummaries.map((item) => [item._id.toString(), item])
    );
    const interviewMap = new Map(
      interviewSummaries.map((item) => [item._id.toString(), item])
    );

    const items = students.map((student) => {
      const key = student._id.toString();
      const scanMeta = scanMap.get(key);
      const interviewMeta = interviewMap.get(key);
      return {
        id: student._id,
        name: student.name,
        email: student.email,
        role: student.role,
        authProvider: student.authProvider || 'local',
        isVerified: Boolean(student.isVerified),
        createdAt: student.createdAt,
        scansCount: scanMeta?.scansCount || 0,
        avgHeuristicScore:
          scanMeta?.avgHeuristicScore != null
            ? Math.round(scanMeta.avgHeuristicScore)
            : null,
        lastScanAt: scanMeta?.lastScanAt || null,
        interviewsCount: interviewMeta?.interviewsCount || 0,
      };
    });

    return res.status(200).json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminJobs = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      sortBy = 'newest',
      status = 'all',
    } = req.validatedQuery || req.query;

    const result = await queryJobRoles({
      page,
      limit,
      search,
      sortBy,
      status,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

export const updateStudentRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    if (id === req.user._id.toString() && role !== 'admin') {
      return res.status(400).json({
        message: 'You cannot demote your own active admin account.',
      });
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true }
    ).select('-passwordHash');

    if (!updated) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      message: `Updated ${updated.email} role to ${updated.role}.`,
      user: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};
