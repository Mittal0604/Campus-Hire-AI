import { Router } from 'express';
import { createScan, getMyScans } from '../controllers/scan.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/rbac.middleware.js';
import { uploadResumePdf } from '../middlewares/upload.middleware.js';

const router = Router();

router.use(verifyToken, authorizeRoles('student'));

router.post('/', uploadResumePdf, createScan);
router.get('/my', getMyScans);

export default router;
