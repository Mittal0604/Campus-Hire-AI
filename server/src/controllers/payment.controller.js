import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import Payment from '../models/Payment.js';
import User from '../models/User.js';

const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    const error = new Error('Razorpay credentials are not configured on the server.');
    error.statusCode = 500;
    throw error;
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
};

const verifyHmacSignature = (payload, providedSignature, secret) => {
  if (!providedSignature || typeof providedSignature !== 'string' || !secret) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  const providedBuffer = Buffer.from(providedSignature.trim(), 'utf8');

  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, providedBuffer);
};

/**
 * Transitions a Payment document from non-paid -> paid once and atomically increments credits.
 * Concurrent calls (e.g., verify endpoint + webhook) will never double-credit the user.
 */
const markPaymentPaidIdempotently = async ({ filter, razorpayPaymentId }) => {
  const existing = await Payment.findOne(filter);
  if (!existing) {
    return {
      found: false,
      alreadyPaid: false,
      payment: null,
      updatedUser: null,
    };
  }

  if (existing.status === 'paid') {
    const currentUser = await User.findById(existing.userId).select('premiumScanCredits');
    return {
      found: true,
      alreadyPaid: true,
      payment: existing,
      updatedUser: currentUser,
    };
  }

  const updatedPayment = await Payment.findOneAndUpdate(
    { _id: existing._id, status: { $ne: 'paid' } },
    {
      $set: {
        status: 'paid',
        ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      },
    },
    { returnDocument: 'after' }
  );

  if (!updatedPayment) {
    const refreshedPayment = await Payment.findById(existing._id);
    const currentUser = await User.findById(existing.userId).select('premiumScanCredits');
    return {
      found: true,
      alreadyPaid: true,
      payment: refreshedPayment,
      updatedUser: currentUser,
    };
  }

  const updatedUser = await User.findByIdAndUpdate(
    updatedPayment.userId,
    { $inc: { premiumScanCredits: updatedPayment.creditsGranted } },
    { returnDocument: 'after' }
  ).select('premiumScanCredits');

  return {
    found: true,
    alreadyPaid: false,
    payment: updatedPayment,
    updatedUser,
  };
};

export const createOrder = async (req, res, next) => {
  try {
    const priceInr = Number(process.env.PREMIUM_SCAN_PRICE_INR || 99);
    if (!Number.isFinite(priceInr) || priceInr <= 0) {
      return res.status(500).json({
        message: 'Invalid server pricing configuration.',
      });
    }

    const amount = Math.round(priceInr * 100);
    const razorpay = getRazorpayClient();
    const receipt = `scan_${req.user._id.toString().slice(-8)}_${Date.now()}`;

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt,
    });

    await Payment.create({
      userId: req.user._id,
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency || 'INR',
      creditsGranted: 1,
      status: 'created',
    });

    return res.status(201).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency || 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      return res.status(500).json({
        message: 'Razorpay credentials are not configured on the server.',
      });
    }

    const isSignatureValid = verifyHmacSignature(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      razorpay_signature,
      keySecret
    );

    if (!isSignatureValid) {
      return res.status(400).json({
        message: 'Invalid payment signature.',
      });
    }

    const result = await markPaymentPaidIdempotently({
      filter: {
        razorpayOrderId: razorpay_order_id,
        userId: req.user._id,
      },
      razorpayPaymentId: razorpay_payment_id,
    });

    if (!result.found) {
      return res.status(404).json({
        message: 'Payment order not found for this account.',
      });
    }

    return res.status(200).json({
      message: result.alreadyPaid
        ? 'Payment already verified.'
        : 'Payment verified and premium scan credit added.',
      alreadyPaid: result.alreadyPaid,
      creditsGranted: result.payment.creditsGranted,
      premiumScanCredits:
        result.updatedUser?.premiumScanCredits ?? req.user.premiumScanCredits ?? 0,
      payment: result.payment,
    });
  } catch (error) {
    return next(error);
  }
};

export const handleWebhook = async (req, res, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(500).json({
        message: 'Razorpay webhook secret is not configured on the server.',
      });
    }

    const signature = req.headers['x-razorpay-signature'];
    if (!Buffer.isBuffer(req.body) || typeof signature !== 'string') {
      return res.status(400).json({
        message: 'Invalid webhook payload or signature header.',
      });
    }

    const isSignatureValid = verifyHmacSignature(req.body, signature, webhookSecret);
    if (!isSignatureValid) {
      return res.status(400).json({
        message: 'Invalid webhook signature.',
      });
    }

    const event = JSON.parse(req.body.toString('utf8'));

    if (event?.event === 'payment.captured') {
      const paymentEntity = event?.payload?.payment?.entity;
      const razorpayOrderId = paymentEntity?.order_id;
      const razorpayPaymentId = paymentEntity?.id || '';

      if (razorpayOrderId) {
        await markPaymentPaidIdempotently({
          filter: { razorpayOrderId },
          razorpayPaymentId,
        });
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    return next(error);
  }
};
