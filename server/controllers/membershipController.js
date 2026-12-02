import Membership from '../models/Membership.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDbConnected } from '../utils/dbHelpers.js';
import {
  computeEffectiveMembershipStatus,
  getMemberCurrentAndQueuedSummary,
  syncExpiredMemberships,
} from '../services/membershipService.js';

export const getMyMembership = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const membership = await getMemberCurrentAndQueuedSummary(req.user.id);
  res.status(200).json(new ApiResponse(200, 'Member current membership retrieved.', membership || null));
});

export const getMyMembershipHistory = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const now = new Date();
  await syncExpiredMemberships({ userId: req.user.id, now });

  const memberships = await Membership.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  const enriched = memberships.map((m) => ({
    ...m,
    status: computeEffectiveMembershipStatus(m, now),
    isQueued: m.status === 'Active' && new Date(m.startDate).getTime() > now.getTime(),
  }));

  res.status(200).json(new ApiResponse(200, 'Membership history retrieved.', enriched));
});
