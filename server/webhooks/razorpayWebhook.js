import { ensureDbConnected } from '../utils/dbHelpers.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { processRazorpayWebhook } from '../services/paymentService.js';

export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  ensureDbConnected();

  if (!Buffer.isBuffer(req.body)) {
    throw new ApiError(400, 'Raw request body is required for webhook signature verification.');
  }

  const signature = req.get('x-razorpay-signature') || '';
  const eventIdHeader = req.get('x-razorpay-event-id') || '';

  const result = await processRazorpayWebhook({
    rawBody: req.body,
    signature,
    eventIdHeader,
  });

  if (result.inProgress) {
    return res
      .status(409)
      .json(
        new ApiResponse(409, 'Webhook event is currently being processed by another worker.', result)
      );
  }

  return res.status(200).json(new ApiResponse(200, 'Webhook processed.', result));
});
