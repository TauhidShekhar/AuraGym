import env from '../config/env.js';
import Payment from '../models/Payment.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected } from '../utils/dbHelpers.js';
import {
  createRazorpayOrderForUser,
  getUserOrderStatus,
  markUserPaymentFailed,
  verifyAndSettleRazorpayPayment,
} from '../services/paymentService.js';

function getTestInjectedClient(req) {
  if (env.NODE_ENV === 'test' && req.app?.locals?.razorpayClient) {
    return {
      client: req.app.locals.razorpayClient,
      keyId: req.app.locals.razorpayKeyId || env.RAZORPAY_KEY_ID,
      keySecret: req.app.locals.razorpayKeySecret || env.RAZORPAY_KEY_SECRET,
    };
  }
  return {
    client: null,
    keyId: env.RAZORPAY_KEY_ID,
    keySecret: env.RAZORPAY_KEY_SECRET,
  };
}

export const createPaymentOrder = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { client, keyId } = getTestInjectedClient(req);

  const orderData = await createRazorpayOrderForUser({
    userId: req.user.id,
    planId: req.body.planId,
    planSlug: req.body.planSlug,
    razorpayClient: client,
    keyIdOverride: keyId,
  });

  res.status(201).json(new ApiResponse(201, 'Razorpay payment order created.', orderData));
});

export const verifyPayment = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { client, keySecret } = getTestInjectedClient(req);

  const result = await verifyAndSettleRazorpayPayment({
    userId: req.user.id,
    razorpay_order_id: req.body.razorpay_order_id,
    razorpay_payment_id: req.body.razorpay_payment_id,
    razorpay_signature: req.body.razorpay_signature,
    razorpayClient: client,
    keySecret,
  });

  const message = result.pendingConfirmation
    ? 'Payment is authorized and awaiting final gateway confirmation.'
    : result.alreadyProcessed
      ? 'Payment was already verified and membership is active.'
      : 'Payment verified and membership activated successfully.';

  res.status(200).json(new ApiResponse(200, message, result));
});

export const markPaymentFailed = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const payment = await markUserPaymentFailed({
    userId: req.user.id,
    razorpay_order_id: req.body.razorpay_order_id,
    razorpay_payment_id: req.body.razorpay_payment_id,
    reason: req.body.reason,
  });

  res.status(200).json(new ApiResponse(200, 'Payment failure recorded.', { payment }));
});

export const getPaymentOrderStatus = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const data = await getUserOrderStatus({
    userId: req.user.id,
    orderId: req.params.orderId,
  });

  res.status(200).json(new ApiResponse(200, 'Payment order status retrieved.', data));
});

export const getMyPaymentHistory = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const payments = await Payment.find({ userId: req.user.id })
    .populate('membershipId', 'membershipId status startDate endDate')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json(new ApiResponse(200, 'Payment history retrieved.', payments));
});
