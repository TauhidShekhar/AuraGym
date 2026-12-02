import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';

export function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Database is not connected. Configure MONGODB_URI in server/.env.');
  }
}

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export function parsePagination(query = {}, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
