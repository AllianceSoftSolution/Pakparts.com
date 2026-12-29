// utils/apiResponse.js

class ApiResponse {
  constructor(statusCode, message, data = null) {
    this.success = statusCode >= 200 && statusCode < 300;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
  }
}

const sendResponse = (res, statusCode, message, data = null) => {
  const response = new ApiResponse(statusCode, data, message);
  return res.status(statusCode).json(response);
};

// Success Responses
const success = (res, data = null, message = "Success") => {
  return sendResponse(res, 200, data, message);
};

const created = (res, data = null, message = "Created successfully") => {
  return sendResponse(res, 201, data, message);
};

// Error Responses
const badRequest = (res, message = "Bad request") => {
  return sendResponse(res, 400, message);
};

const unauthorized = (res, message = "Unauthorized") => {
  return sendResponse(res, 401, message);
};

const forbidden = (res, message = "Forbidden") => {
  return sendResponse(res, 403, message);
};

const notFound = (res, message = "Resource not found") => {
  return sendResponse(res, 404, message);
};

const validationError = (res, message = "Validation failed", errors = null) => {
  return sendResponse(res, 422, message, errors);
};

const serverError = (res, message = "Internal server error") => {
  return sendResponse(res, 500, message);
};

export {
  ApiResponse,
  sendResponse,
  success,
  created,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  validationError,
  serverError
};