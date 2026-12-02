import { ApiError } from '../utils/ApiError.js';

function formatIssues(issues) {
  const fieldErrors = {};
  for (const issue of issues) {
    const key = issue.path.join('.') || 'form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(new ApiError(400, 'Validation failed', formatIssues(result.error.issues)));
  }
  req.body = result.data;
  return next();
};

export const validateQuery = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    return next(new ApiError(400, 'Invalid query parameters', formatIssues(result.error.issues)));
  }
  req.validatedQuery = result.data;
  return next();
};

export const validateParams = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) {
    return next(new ApiError(400, 'Invalid route parameter', formatIssues(result.error.issues)));
  }
  req.params = result.data;
  return next();
};
