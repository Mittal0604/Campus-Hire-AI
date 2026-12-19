import mongoose from 'mongoose';
import JobRole from '../models/JobRole.js';
import { queryJobRoles } from '../utils/jobQuery.js';

export const getJobs = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      sortBy = 'newest',
    } = req.validatedQuery || req.query;

    const result = await queryJobRoles({
      page,
      limit,
      search,
      sortBy,
      status: 'active',
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

export const createJob = async (req, res, next) => {
  try {
    const {
      title,
      company,
      location,
      ctc,
      experienceLevel,
      description,
      requiredSkills,
      isActive,
    } = req.body;

    const job = await JobRole.create({
      title,
      company,
      ...(location ? { location } : {}),
      ...(ctc ? { ctc } : {}),
      ...(experienceLevel ? { experienceLevel } : {}),
      description,
      requiredSkills,
      ...(typeof isActive === 'boolean' ? { isActive } : {}),
      createdBy: req.user._id,
    });

    return res.status(201).json({ job });
  } catch (error) {
    return next(error);
  }
};

export const updateJob = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid job role ID.' });
    }

    const job = await JobRole.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!job) {
      return res.status(404).json({ message: 'Job role not found.' });
    }

    return res.status(200).json({ job });
  } catch (error) {
    return next(error);
  }
};

export const deactivateJob = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid job role ID.' });
    }

    const job = await JobRole.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!job) {
      return res.status(404).json({ message: 'Job role not found.' });
    }

    return res.status(200).json({
      message: 'Job role deactivated.',
      job,
    });
  } catch (error) {
    return next(error);
  }
};
