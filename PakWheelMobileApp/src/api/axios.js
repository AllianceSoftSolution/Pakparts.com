// api/axios.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL as BASE_URL, apiGet, resolveImageUrl } from "../config/api";
// IMPORTANT: for Android emulator you might use http://10.0.2.2:8001
// For real device, use your machine's LAN IP: e.g. http://192.168.1.10:8001

const API_BASE_URL = BASE_URL

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Attach token on every request
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // if token read fails, just proceed without it
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Optional: centralized response error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // You can handle global 401 / 500 here if you want
    return Promise.reject(error);
  }
);

export default api;