import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import JobRole from '../models/JobRole.js';
import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
} from '../services/llm.service.js';

const MAX_INTERVIEW_TURNS = 5;

export const startInterview = async (req, res, next) => {
  try {
    const { jobRoleId } = req.body;

    const jobRole = await JobRole.findOne({ _id: jobRoleId, isActive: true });
    if (!jobRole) {
      return res.status(404).json({
        message: 'Active job role not found.',
      });
    }

    const firstQuestion = await generateInterviewQuestion({
      jobRole,
      previousTurns: [],
    });

    const createdSession = await InterviewSession.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      status: 'in_progress',
      turns: [{ question: firstQuestion }],
      overallScore: 0,
    });

    const session = await InterviewSession.findById(createdSession._id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    return res.status(201).json({ session });
  } catch (error) {
    return next(error);
  }
};

export const submitAnswer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { answer } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid interview session ID.' });
    }

    const session = await InterviewSession.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Forbidden: you do not own this interview session.',
      });
    }

    if (session.status !== 'in_progress' || session.turns.length === 0) {
      return res.status(400).json({
        message: 'This interview session is already completed.',
      });
    }

    const jobRole = await JobRole.findById(session.jobRoleId);
    if (!jobRole) {
      return res.status(404).json({
        message: 'Associated job role not found.',
      });
    }

    const currentTurn = session.turns[session.turns.length - 1];
    if (currentTurn.answer && currentTurn.answer.trim().length > 0) {
      return res.status(400).json({
        message: 'The current interview question has already been answered.',
      });
    }

    const evaluation = await evaluateInterviewAnswer({
      jobRole,
      question: currentTurn.question,
      answer,
    });

    currentTurn.answer = answer;
    currentTurn.score = evaluation.score;
    currentTurn.feedback = evaluation.feedback;

    if (session.turns.length < MAX_INTERVIEW_TURNS) {
      const nextQuestion = await generateInterviewQuestion({
        jobRole,
        previousTurns: session.turns,
      });
      session.turns.push({ question: nextQuestion });
    } else {
      session.status = 'completed';
      const totalScore = session.turns.reduce(
        (sum, turn) => sum + (turn.score || 0),
        0
      );
      session.overallScore = Math.round(
        (totalScore / session.turns.length) * 10
      );
    }

    await session.save();

    const populated = await InterviewSession.findById(session._id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    return res.status(200).json({ session: populated });
  } catch (error) {
    return next(error);
  }
};

export const getMyInterviews = async (req, res, next) => {
  try {
    const items = await InterviewSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company');

    return res.status(200).json({ items });
  } catch (error) {
    return next(error);
  }
};

export const getInterviewById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid interview session ID.' });
    }

    const session = await InterviewSession.findById(id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    if (!session) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Forbidden: you do not have access to this interview session.',
      });
    }

    return res.status(200).json({ session });
  } catch (error) {
    return next(error);
  }
};
