import express from 'express';
import { createOrder, verifyPayment } from '../controllers/payment.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { verifyPaymentSchema } from '../validators/payment.validator.js';

const router = express.Router();

router.post('/create-order', verifyToken, createOrder);
router.post('/verify', verifyToken, validate(verifyPaymentSchema, 'body'), verifyPayment);

export default router;
