// src/config/api.js
import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * API Configuration
 * Automatically detects the correct API URL based on environment
 */

// ════════════════════════════════════════════════════════════
// ⚠️ CONFIGURATION - UPDATE THESE VALUES ⚠️
// ════════════════════════════════════════════════════════════

// Your computer's local IP (for real device testing)
// Find it: Mac: `ifconfig getifaddr en0` | Windows: `ipconfig`
const YOUR_LOCAL_IP = '192.168.1.14'; // <-- CHANGE THIS TO YOUR IP

// Your backend port
const API_PORT = '8001';

// Your production API URL (after deploying to Vercel/Railway/etc)
const PRODUCTION_API_URL = 'https://spare-parts-backend.vercel.app'; // <-- CHANGE WHEN DEPLOYED

// ════════════════════════════════════════════════════════════

/**
 * Determines if the app is running in production mode
 */
const isProduction = () => {
  // Check if we have a production URL in environment
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl && envUrl.startsWith('https://')) {
    return true;
  }
  
  // Check if not in development mode
  if (!__DEV__) {
    return true;
  }
  
  return false;
};

/**
 * Get the correct API base URL based on environment
 */
const getApiBaseUrl = () => {
  try {
    // ═══════════════════════════════════════════
    // 1. PRODUCTION - Use environment variable or production URL
    // ═══════════════════════════════════════════
    if (isProduction()) {
      const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
      if (envUrl) {
        return envUrl.replace(/\/$/, ''); // Remove trailing slash
      }
      return PRODUCTION_API_URL;
    }

    // ═══════════════════════════════════════════
    // 2. DEVELOPMENT - Auto-detect based on platform
    // ═══════════════════════════════════════════

    // Try to get IP from Expo debugger host (works in Expo Go)
    const expoHost =
      Constants.expoConfig?.hostUri ||
      Constants.manifest?.debuggerHost ||
      Constants.manifest2?.extra?.expoGo?.debuggerHost ||
      '';

    const hostIp = expoHost.split(':')[0];

    // If we got a valid IP from Expo (not localhost)
    if (hostIp && hostIp !== 'localhost' && hostIp !== '127.0.0.1') {
      return `http://${hostIp}:${API_PORT}`;
    }

    // ═══════════════════════════════════════════
    // 3. PLATFORM-SPECIFIC FALLBACKS
    // ═══════════════════════════════════════════

    // Android Emulator - uses special IP 10.0.2.2 to access host machine
    if (Platform.OS === 'android' && !Constants.isDevice) {
      return `http://10.0.2.2:${API_PORT}`;
    }

    // iOS Simulator - localhost works fine
    if (Platform.OS === 'ios' && !Constants.isDevice) {
      return `http://localhost:${API_PORT}`;
    }

    // Real Device (both iOS and Android) - use your computer's IP
    return `http://${YOUR_LOCAL_IP}:${API_PORT}`;

  } catch (error) {
    console.error('❌ Error getting API URL:', error);
    // Fallback to local IP
    return `http://${YOUR_LOCAL_IP}:${API_PORT}`;
  }
};

// ═══════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════

export const API_BASE_URL = getApiBaseUrl();

/**
 * Build a full API URL from a path
 * @param {string} path - API path (e.g., '/api/shops' or 'api/shops')
 * @returns {string} Full URL
 */
export const buildUrl = (path) => {
  if (!path) return API_BASE_URL;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
};

/**
 * Resolve an image URL (handles both full URLs and relative paths)
 * @param {string} imagePath - Image path or URL
 * @returns {string|null} Full image URL or null
 */
export const resolveImageUrl = (imagePath) => {
  if (!imagePath || typeof imagePath !== 'string') return null;
  if (imagePath.startsWith('http')) return imagePath;
  const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  return `${API_BASE_URL}${cleanPath}`;
};

/**
 * Make a fetch request with proper error handling
 * @param {string} path - API path
 * @param {object} options - Fetch options
 * @param {number} timeout - Request timeout in ms
 * @returns {Promise<Response>}
 */
export const apiFetch = async (path, options = {}, timeout = 15000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const url = buildUrl(path);
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers,
      },
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
};

/**
 * Make a GET request and return JSON
 * @param {string} path - API path
 * @param {object} options - Additional fetch options
 * @returns {Promise<any>}
 */
export const apiGet = async (path, options = {}) => {
  const response = await apiFetch(path, { method: 'GET', ...options });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Request failed: ${response.status}`);
  }
  return response.json();
};

/**
 * Make a POST request and return JSON
 * @param {string} path - API path
 * @param {object} data - Request body
 * @param {object} options - Additional fetch options
 * @returns {Promise<any>}
 */
export const apiPost = async (path, data = {}, options = {}) => {
  const response = await apiFetch(path, {
    method: 'POST',
    body: JSON.stringify(data),
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Request failed: ${response.status}`);
  }
  return response.json();
};

// ═══════════════════════════════════════════
// DEBUG LOGGING (only in development)
// ═══════════════════════════════════════════
if (__DEV__) {
  console.log('');
  console.log('════════════════════════════════════════════');
  console.log('🌐 API CONFIGURATION');
  console.log('════════════════════════════════════════════');
  console.log('📍 API_BASE_URL:', API_BASE_URL);
  console.log('📱 Platform:', Platform.OS);
  console.log('📱 Is Real Device:', Constants.isDevice ? 'Yes' : 'No (Emulator/Simulator)');
  console.log('🔧 Environment:', isProduction() ? 'Production' : 'Development');
  console.log('════════════════════════════════════════════');
  console.log('');
}

// Default export for convenience
export default {
  API_BASE_URL,
  buildUrl,
  resolveImageUrl,
  apiFetch,
  apiGet,
  apiPost,
};