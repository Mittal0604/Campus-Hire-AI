import mongoose from 'mongoose';

const resumeScanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    jobRoleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobRole',
      required: true,
    },
    heuristicScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    feedback: {
      type: String,
      default: '',
    },
    scanType: {
      type: String,
      enum: ['standard', 'premium'],
      default: 'standard',
    },
    atsKeywordBreakdown: {
      type: [
        {
          keyword: { type: String, trim: true },
          found: { type: Boolean, default: false },
          suggestion: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    rewrittenBullets: {
      type: [
        {
          original: { type: String, trim: true, default: '' },
          improved: { type: String, trim: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

resumeScanSchema.index({ userId: 1, createdAt: -1 });

const ResumeScan = mongoose.model('ResumeScan', resumeScanSchema);

export default ResumeScan;
