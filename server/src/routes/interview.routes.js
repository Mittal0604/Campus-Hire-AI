import { Router } from 'express';
import {
  getInterviewById,
  getMyInterviews,
  startInterview,
  submitAnswer,
} from '../controllers/interview.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/rbac.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  startInterviewSchema,
  submitAnswerSchema,
} from '../validators/interview.validator.js';

const router = Router();

router.use(verifyToken, authorizeRoles('student'));

router.post('/', validate(startInterviewSchema, 'body'), startInterview);
router.post(
  '/:id/answer',
  validate(submitAnswerSchema, 'body'),
  submitAnswer
);
router.get('/my', getMyInterviews);
router.get('/:id', getInterviewById);

export default router;
