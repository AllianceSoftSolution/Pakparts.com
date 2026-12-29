// src/hooks/useUserLocation.js
import { useState, useEffect, useCallback } from 'react';
import {
  getUserLocationSafe,
  getCurrentLocation,
  hasLocationPermission,
  DEFAULT_LOCATION,
} from '../utils/locationHelper';

/**
 * Custom hook for user location
 * @param {Object} options - Hook options
 * @returns {Object} Location state and methods
 */
export function useUserLocation(options = {}) {
  const {
    autoFetch = true,
    refreshOnMount = false,
  } = options;

  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);

  // Fetch location
  const fetchLocation = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);

    try {
      const permission = await hasLocationPermission();
      setHasPermission(permission);

      const loc = await getUserLocationSafe({ forceRefresh });
      setLocation(loc);
    } catch (e) {
      console.error('useUserLocation error:', e);
      setError(e.message || 'Failed to get location');
      setLocation(DEFAULT_LOCATION);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh location (force fetch new)
  const refreshLocation = useCallback(() => {
    return fetchLocation(true);
  }, [fetchLocation]);

  // Initial fetch
  useEffect(() => {
    if (autoFetch) {
      fetchLocation(refreshOnMount);
    }
  }, [autoFetch, refreshOnMount, fetchLocation]);

  return {
    location,
    latitude: location?.latitude || DEFAULT_LOCATION.latitude,
    longitude: location?.longitude || DEFAULT_LOCATION.longitude,
    loading,
    error,
    hasPermission,
    isDefault: location?.source === 'default',
    refreshLocation,
    fetchLocation,
  };
}

export default useUserLocation;