// src/utils/locationHelper.js
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCATION_STORAGE_KEY = 'spareparts:user_location:v1';
const LOCATION_PERMISSION_KEY = 'spareparts:location_permission:v1';

// Default location (Dubai)
export const DEFAULT_LOCATION = {
  latitude: 25.276987,
  longitude: 55.296249,
  accuracy: null,
  altitude: null,
  timestamp: Date.now(),
  source: 'default',
};

/**
 * Get stored user location from AsyncStorage
 * @returns {Promise<Object|null>} Location object or null
 */
export async function getStoredLocation() {
  try {
    const stored = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed;
    }
    return null;
  } catch (error) {
    console.error('Error getting stored location:', error);
    return null;
  }
}

/**
 * Save user location to AsyncStorage
 * @param {Object} locationData - Location coordinates
 * @returns {Promise<Object|null>} Saved location or null
 */
export async function saveLocation(locationData) {
  try {
    const dataToStore = {
      latitude: locationData.latitude,
      longitude: locationData.longitude,
      accuracy: locationData.accuracy || null,
      altitude: locationData.altitude || null,
      timestamp: Date.now(),
      source: locationData.source || 'device',
    };
    await AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(dataToStore));
    return dataToStore;
  } catch (error) {
    console.error('Error saving location:', error);
    return null;
  }
}

/**
 * Check if location permission is granted
 * @returns {Promise<boolean>}
 */
export async function hasLocationPermission() {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error checking location permission:', error);
    return false;
  }
}

/**
 * Request location permission
 * @returns {Promise<{granted: boolean, status: string, canAskAgain: boolean}>}
 */
export async function requestLocationPermission() {
  try {
    const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
    return {
      granted: status === 'granted',
      status,
      canAskAgain,
    };
  } catch (error) {
    console.error('Error requesting location permission:', error);
    return {
      granted: false,
      status: 'error',
      canAskAgain: false,
    };
  }
}

/**
 * Get current device location
 * @param {Object} options - Location options
 * @returns {Promise<Object|null>} Location coordinates or null
 */
export async function getCurrentLocation(options = {}) {
  const {
    accuracy = Location.Accuracy.Balanced,
    timeout = 15000,
    saveToStorage = true,
  } = options;

  try {
    // Check permission first
    const hasPermission = await hasLocationPermission();
    if (!hasPermission) {
      console.log('Location permission not granted');
      return null;
    }

    // Get current position with timeout
    const location = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Location timeout')), timeout)
      ),
    ]);

    if (location?.coords) {
      const locationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        altitude: location.coords.altitude,
        source: 'device',
      };

      if (saveToStorage) {
        await saveLocation(locationData);
      }

      return locationData;
    }

    return null;
  } catch (error) {
    console.error('Error getting current location:', error);

    // Try last known location as fallback
    try {
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown?.coords) {
        const locationData = {
          latitude: lastKnown.coords.latitude,
          longitude: lastKnown.coords.longitude,
          accuracy: lastKnown.coords.accuracy,
          altitude: lastKnown.coords.altitude,
          source: 'last_known',
        };

        if (saveToStorage) {
          await saveLocation(locationData);
        }

        return locationData;
      }
    } catch (fallbackError) {
      console.error('Error getting last known location:', fallbackError);
    }

    return null;
  }
}

/**
 * Get user location - from storage, current, or default
 * @param {Object} options - Options
 * @returns {Promise<Object>} Location object (never null)
 */
export async function getUserLocationSafe(options = {}) {
  const {
    forceRefresh = false,
    maxAge = 30 * 60 * 1000, // 30 minutes
  } = options;

  try {
    // Try stored location first (if not forcing refresh)
    if (!forceRefresh) {
      const stored = await getStoredLocation();
      if (stored) {
        const age = Date.now() - (stored.timestamp || 0);
        if (age < maxAge) {
          return stored;
        }
      }
    }

    // Try to get fresh location
    const hasPermission = await hasLocationPermission();
    if (hasPermission) {
      const current = await getCurrentLocation({ saveToStorage: true });
      if (current) {
        return current;
      }
    }

    // Check stored again (might be old but still usable)
    const stored = await getStoredLocation();
    if (stored) {
      return stored;
    }

    // Return default location
    return DEFAULT_LOCATION;
  } catch (error) {
    console.error('Error in getUserLocationSafe:', error);
    return DEFAULT_LOCATION;
  }
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 * @param {number} lat1 - Latitude 1
 * @param {number} lon1 - Longitude 1
 * @param {number} lat2 - Latitude 2
 * @param {number} lon2 - Longitude 2
 * @returns {number} Distance in kilometers
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

/**
 * Format distance for display
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string} Formatted distance string
 */
export function formatDistance(distanceKm) {
  if (typeof distanceKm !== 'number' || isNaN(distanceKm)) {
    return 'Distance unavailable';
  }
  
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m away`;
  }
  
  return `${distanceKm.toFixed(1)} km away`;
}

/**
 * Clear stored location
 */
export async function clearStoredLocation() {
  try {
    await AsyncStorage.removeItem(LOCATION_STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing stored location:', error);
  }
}