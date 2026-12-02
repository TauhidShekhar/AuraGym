import MembershipPlan from '../models/MembershipPlan.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected, isValidObjectId } from '../utils/dbHelpers.js';

export const getPublicPlans = asyncHandler(async (_req, res) => {
  ensureDbConnected();
  const plans = await MembershipPlan.find({ isActive: true })
    .sort({ displayOrder: 1, durationMonths: 1, price: 1 })
    .lean();

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(new ApiResponse(200, 'Membership plans retrieved.', plans));
});

export const getPublicPlanById = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { id } = req.params;

  const query = isValidObjectId(id) ? { _id: id, isActive: true } : { slug: id.toLowerCase(), isActive: true };
  const plan = await MembershipPlan.findOne(query).lean();

  if (!plan) {
    throw new ApiError(404, 'Membership plan not found.');
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(new ApiResponse(200, 'Membership plan retrieved.', plan));
});
