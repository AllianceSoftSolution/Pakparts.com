// api/auth.api.js
import api from './axios';

// Helper to extract backend error message
const getErrorMessage = (error, fallback = 'Something went wrong.') => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.message) return error.message;
  return fallback;
};

export const registerUser = async ({
  fullName,
  lastName,
  email,
  phone,
  location,
  password,
  confirmPassword,
}) => {
  try {
    const res = await api.post('/api/auth/register/user', {
      fullName,
      lastName,
      email,
      phone,
      location,
      password,
      confirmPassword,
    });
    return res.data; // { message, user, token? }
  } catch (err) {
    throw new Error(
      getErrorMessage(err, 'Registration failed. Please try again.')
    );
  }
};

export const loginUser = async ({ email, password }) => {
  try {
    const res = await api.post('/api/auth/login', { email, password });
    return res.data; // { message, user, token }
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Login failed. Please try again.'));
  }
};

export const googleLoginUser = async ({ googleId, email, fullName, avatar }) => {
  try {
    const res = await api.post('/api/auth/mobile/google', { googleId, email, fullName, avatar });
    return res.data;
  } catch (err) {
    throw new Error(
      getErrorMessage(err, 'Google login failed. Please try again.')
    );
  }
};

export const appleLoginUser = async ({ appleId, email, fullName }) => {
  try {
    const res = await api.post('/api/auth/mobile/apple', { appleId, email, fullName });
    return res.data;
  } catch (err) {
    throw new Error(
      getErrorMessage(err, 'Apple login failed. Please try again.')
    );
  }
};

export const forgotPasswordRequest = async (email) => {
  try {
    const res = await api.post('/api/auth/forgot-password', { email });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Failed to send OTP. Please try again.'));
  }
};

export const verifyOtpRequest = async (email, otp) => {
  try {
    const res = await api.post('/api/auth/verify-otp', { email, otp });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'OTP verification failed. Please try again.'));
  }
};

export const resetPasswordRequest = async (email, otp, newPassword) => {
  try {
    const res = await api.post('/api/auth/reset-password', { email, otp, newPassword });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Password reset failed. Please try again.'));
  }
};

// Additive endpoint (DELETE /api/auth/push-token). Best effort: older backends 404.
export const unregisterPushToken = async (expoPushToken) => {
  try {
    const res = await api.delete('/api/auth/push-token', { data: expoPushToken ? { expoPushToken } : {}, timeout: 6000 });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Failed to unregister push token.'));
  }
};

export const registerPushToken = async (expoPushToken) => {
  try {
    const res = await api.post('/api/auth/push-token', { expoPushToken });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Failed to register push token.'));
  }
};