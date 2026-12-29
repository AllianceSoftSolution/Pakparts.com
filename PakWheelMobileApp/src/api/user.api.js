// // src/api/user.api.js
// import api from './axios';

// // Helper to extract backend error message
// const getErrorMessage = (error, fallback = 'Something went wrong.') => {
//   if (error.response?.data?.message) return error.response.data.message;
//   if (error.message) return error.message;
//   return fallback;
// };

// /**
//  * GET /api/users/me
//  * Fetch current logged-in user profile
//  */
// export const getMyProfile = async () => {
//   try {
//     const res = await api.get('/api/users/me');
//     return res.data; // { user: {...} }
//   } catch (err) {
//     throw new Error(getErrorMessage(err, 'Failed to fetch profile.'));
//   }
// };

// /**
//  * PATCH /api/users/me
//  * Update current logged-in user profile
//  */
// export const updateMyProfile = async (profileData) => {
//   try {
//     const res = await api.patch('/api/users/me', profileData);
//     return res.data; // { message, user: {...} }
//   } catch (err) {
//     throw new Error(getErrorMessage(err, 'Failed to update profile.'));
//   }
// };

// /**
//  * PATCH /api/users/me/password
//  * Change password
//  */
// export const changePassword = async (passwordData) => {
//   try {
//     const res = await api.patch('/api/users/me/password', passwordData);
//     return res.data; // { message }
//   } catch (err) {
//     throw new Error(getErrorMessage(err, 'Failed to change password.'));
//   }
// };

// /**
//  * DELETE /api/users/me
//  * Delete account
//  */
// export const deleteMyAccount = async (password) => {
//   try {
//     const res = await api.delete('/api/users/me', { data: { password } });
//     return res.data; // { message }
//   } catch (err) {
//     throw new Error(getErrorMessage(err, 'Failed to delete account.'));
//   }
// };


// src/api/user.api.js
import { API_BASE_URL } from "../config/api";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Get auth token from storage
 */
const getAuthToken = async () => {
  try {
    const token = await AsyncStorage.getItem("authToken");
    return token;
  } catch (error) {
    console.error("Error getting auth token:", error);
    return null;
  }
};

/**
 * Get my profile
 * GET /api/users/me
 */
export const getMyProfile = async () => {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to get profile");
    }

    return data;
  } catch (error) {
    console.error("Get profile API error:", error);
    throw error;
  }
};

/**
 * Update my profile
 * PATCH /api/users/me
 * @param {Object|FormData} profileData - Profile data or FormData with avatar
 * @param {boolean} isFormData - Whether profileData is FormData
 */
export const updateMyProfile = async (profileData, isFormData = false) => {
  try {
    const token = await getAuthToken();

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    // ✅ Don't set Content-Type for FormData - let browser set it with boundary
    if (!isFormData) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: "PATCH",
      headers,
      body: isFormData ? profileData : JSON.stringify(profileData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update profile");
    }

    return data;
  } catch (error) {
    console.error("Update profile API error:", error);
    throw error;
  }
};

/**
 * Update avatar only
 * PATCH /api/users/me/avatar
 * @param {Object} avatarFile - { uri, type, name }
 */
export const updateMyAvatar = async (avatarFile) => {
  try {
    const token = await getAuthToken();

    const formData = new FormData();
    formData.append("avatar", {
      uri: avatarFile.uri,
      type: avatarFile.type || "image/jpeg",
      name: avatarFile.name || `avatar_${Date.now()}.jpg`,
    });

    const response = await fetch(`${API_BASE_URL}/api/users/me/avatar`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        // Don't set Content-Type - let it be set automatically with boundary
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update avatar");
    }

    return data;
  } catch (error) {
    console.error("Update avatar API error:", error);
    throw error;
  }
};

/**
 * Delete avatar
 * DELETE /api/users/me/avatar
 */
export const deleteMyAvatar = async () => {
  try {
    const token = await getAuthToken();

    const response = await fetch(`${API_BASE_URL}/api/users/me/avatar`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete avatar");
    }

    return data;
  } catch (error) {
    console.error("Delete avatar API error:", error);
    throw error;
  }
};

/**
 * Change password
 * PATCH /api/users/me/password
 */
export const changePassword = async (currentPassword, newPassword) => {
  try {
    const token = await getAuthToken();

    const response = await fetch(`${API_BASE_URL}/api/users/me/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to change password");
    }

    return data;
  } catch (error) {
    console.error("Change password API error:", error);
    throw error;
  }
};

/**
 * Delete my account
 * DELETE /api/users/me
 */
export const deleteMyAccount = async () => {
  try {
    const token = await getAuthToken();

    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete account");
    }

    return data;
  } catch (error) {
    console.error("Delete account API error:", error);
    throw error;
  }
};

export default {
  getMyProfile,
  updateMyProfile,
  updateMyAvatar,
  deleteMyAvatar,
  changePassword,
  deleteMyAccount,
};