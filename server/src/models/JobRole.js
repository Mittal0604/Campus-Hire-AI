import mongoose from 'mongoose';

const jobRoleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
      default: 'Remote / Hybrid',
    },
    ctc: {
      type: String,
      trim: true,
      default: 'Competitive',
    },
    experienceLevel: {
      type: String,
      trim: true,
      default: 'Fresher',
    },
    description: {
      type: String,
      required: true,
    },
    requiredSkills: {
      type: [String],
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

const JobRole = mongoose.model('JobRole', jobRoleSchema);

export default JobRole;
