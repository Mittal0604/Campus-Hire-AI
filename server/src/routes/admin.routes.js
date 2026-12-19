import { Router } from 'express';
import {
  getAdminAnalytics,
  getAdminJobs,
  getRegisteredStudents,
  updateStudentRole,
} from '../controllers/admin.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/rbac.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  adminJobsQuerySchema,
  adminStudentsQuerySchema,
  updateUserRoleSchema,
} from '../validators/admin.validator.js';

const router = Router();

// Strictly protect all admin console endpoints
router.use(verifyToken, authorizeRoles('admin'));

router.get('/analytics', getAdminAnalytics);
router.get(
  '/students',
  validate(adminStudentsQuerySchema, 'query'),
  getRegisteredStudents
);
router.patch(
  '/students/:id/role',
  validate(updateUserRoleSchema, 'body'),
  updateStudentRole
);
router.get('/jobs', validate(adminJobsQuerySchema, 'query'), getAdminJobs);

export default router;
