import React, { useCallback, useEffect, useRef, useState } from "react";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { MapPinFieldIcon, NavigationFieldIcon } from "@/components/common/FieldIcons";
import { useTranslation } from "react-i18next";

// Bias (not restrict) suggestions toward the UAE, like Google Maps does for a local user.
const UAE_BOUNDS = { south: 22.5, west: 51.0, north: 26.4, east: 56.6 };
const DEFAULT_CENTER = { lat: 25.2048, lng: 55.2708 }; // Dubai
const REVERSE_GEOCODE_DELAY_MS = 700;

const parseCoord = (value, limit) => {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
};
const coordKey = (lat, lng) => `${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
const mapsReady = () => Boolean(window.google?.maps);

const inputBase =
  "w-full rounded-2xl border px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-1";
const inputOk = "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]";
const inputErr = "border-red-400 focus:border-red-500 focus:ring-red-500";

const Spinner = () => (
  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#B7E1C8] border-t-[#0E7A43]" aria-hidden="true" />
);

/**
 * Google Maps location picker: place search (establishments + addresses),
 * a draggable map pin and latitude / longitude inputs, all kept in sync.
 *
 * Props
 *  - lat, lng, address : current values (strings or numbers)
 *  - onChange({ lat, lng, address }) : any of the keys may be present
 *  - latInputProps / lngInputProps   : react-hook-form register() results
 *  - latError / lngError             : messages
 */
const LocationPicker = ({
  lat,
  lng,
  address = "",
  onChange,
  latInputProps,
  lngInputProps,
  latError,
  lngError,
  required = true,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const searchRef = useRef(null);
  const mapRef = useRef(null);
  const mapObj = useRef(null);
  const markerObj = useRef(null);
  const geocoder = useRef(null);
  const onChangeRef = useRef(onChange);
  const skipReverseFor = useRef(""); // coords we set ourselves (no reverse geocode)
  const [query, setQuery] = useState(address || "");
  const [geocoding, setGeocoding] = useState(false);
  const [notice, setNotice] = useState("");
  const [available] = useState(mapsReady);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Keep the search box in sync with the stored address (form reset, edit load)
  useEffect(() => {
    setQuery(address || "");
  }, [address]);

  const reverseGeocode = useCallback((la, ln) => {
    if (!mapsReady()) return;
    geocoder.current ||= new window.google.maps.Geocoder();
    setGeocoding(true);
    setNotice("");
    geocoder.current
      .geocode({ location: { lat: la, lng: ln } })
      .then(({ results }) => {
        const formatted = results?.[0]?.formatted_address || "";
        if (formatted) {
          setQuery(formatted);
          onChangeRef.current?.({ address: formatted });
        } else {
          setNotice(t("users.location_no_address"));
        }
      })
      .catch((err) => {
        console.warn("Reverse geocoding failed:", err);
        setNotice(t("users.location_lookup_failed"));
      })
      .finally(() => setGeocoding(false));
  }, [t]);

  // Coordinates picked on the map / by dragging the pin
  const setFromMap = useCallback(
    (la, ln) => {
      const latStr = String(Number(la.toFixed(7)));
      const lngStr = String(Number(ln.toFixed(7)));
      skipReverseFor.current = coordKey(latStr, lngStr);
      onChangeRef.current?.({ lat: latStr, lng: lngStr });
      reverseGeocode(la, ln);
    },
    [reverseGeocode]
  );

  // Places Autocomplete: no `types` filter, so shops, restaurants and other
  // establishments are returned together with addresses.
  useEffect(() => {
    if (!available || !window.google.maps.places || !searchRef.current) return undefined;
    const autocomplete = new window.google.maps.places.Autocomplete(searchRef.current, {
      fields: ["geometry", "formatted_address", "name", "place_id"],
      bounds: UAE_BOUNDS,
      strictBounds: false,
    });
    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (!place?.geometry?.location) {
        setNotice(t("users.location_pick_suggestion"));
        return;
      }
      const la = place.geometry.location.lat();
      const ln = place.geometry.location.lng();
      const formatted = place.formatted_address || "";
      const name = place.name || "";
      const label = name && !formatted.toLowerCase().startsWith(name.toLowerCase())
        ? `${name}, ${formatted}`
        : formatted || name;
      const latStr = String(Number(la.toFixed(7)));
      const lngStr = String(Number(ln.toFixed(7)));
      skipReverseFor.current = coordKey(latStr, lngStr);
      setNotice("");
      setQuery(label);
      onChangeRef.current?.({ lat: latStr, lng: lngStr, address: label });
    });
    return () => {
      window.google?.maps?.event?.removeListener(listener);
      window.google?.maps?.event?.clearInstanceListeners(autocomplete);
    };
  }, [available, t]);

  // Map + draggable pin
  useEffect(() => {
    if (!available || !mapRef.current) return undefined;
    const la = parseCoord(lat, 90);
    const ln = parseCoord(lng, 180);
    const start = la !== null && ln !== null ? { lat: la, lng: ln } : DEFAULT_CENTER;
    const map = new window.google.maps.Map(mapRef.current, {
      center: start,
      zoom: la !== null && ln !== null ? 16 : 11,
      streetViewControl: false,
      mapTypeControl: false,
      fullscreenControl: false,
      clickableIcons: false,
    });
    const marker = new window.google.maps.Marker({
      map,
      position: start,
      draggable: !disabled,
      visible: la !== null && ln !== null,
    });
    const dragListener = marker.addListener("dragend", (e) => setFromMap(e.latLng.lat(), e.latLng.lng()));
    const clickListener = map.addListener("click", (e) => {
      if (disabled || !e.latLng) return;
      marker.setPosition(e.latLng);
      marker.setVisible(true);
      setFromMap(e.latLng.lat(), e.latLng.lng());
    });
    mapObj.current = map;
    markerObj.current = marker;
    return () => {
      window.google?.maps?.event?.removeListener(dragListener);
      window.google?.maps?.event?.removeListener(clickListener);
      marker.setMap(null);
      mapObj.current = null;
      markerObj.current = null;
    };
    // the map is created once; later coordinate changes are applied below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available, disabled, setFromMap]);

  // Coordinates changed (typed, picked or loaded): move the pin, and when the
  // user typed them, look up the address after a short pause.
  useEffect(() => {
    const la = parseCoord(lat, 90);
    const ln = parseCoord(lng, 180);
    if (la === null || ln === null) return undefined;

    if (markerObj.current && mapObj.current) {
      const pos = { lat: la, lng: ln };
      markerObj.current.setPosition(pos);
      markerObj.current.setVisible(true);
      mapObj.current.panTo(pos);
      if (mapObj.current.getZoom() < 14) mapObj.current.setZoom(16);
    }

    const key = coordKey(la, ln);
    if (key === skipReverseFor.current) return undefined;
    const timer = setTimeout(() => {
      if (skipReverseFor.current === key) return;
      skipReverseFor.current = key;
      reverseGeocode(la, ln);
    }, REVERSE_GEOCODE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [lat, lng, reverseGeocode]);

  // Coordinates that came with the stored address (edit load) need no lookup
  useEffect(() => {
    const la = parseCoord(lat, 90);
    const ln = parseCoord(lng, 180);
    if (address && la !== null && ln !== null) skipReverseFor.current = coordKey(la, ln);
    // only when the stored address changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  // nothing picked yet: flag the search box too, since that is where to start
  const searchInvalid = !!(latError || lngError) && String(lat ?? "").trim() === "" && String(lng ?? "").trim() === "";

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium text-gray-900">{t("users.location_search_label")}</label>
        <FieldIconWrap icon={<MapPinFieldIcon />} error={searchInvalid}>
          <input
            ref={searchRef}
            data-focus-target
            aria-invalid={searchInvalid || undefined}
            type="text"
            autoComplete="off"
            disabled={disabled || !available}
            placeholder={available ? t("users.location_search_placeholder") : t("users.location_maps_unavailable")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setNotice("");
            }}
            onKeyDown={(e) => {
              // Enter picks a suggestion; never submit the whole form from here
              if (e.key === "Enter") e.preventDefault();
            }}
            className={`${inputBase} ${searchInvalid ? inputErr : inputOk} ps-10 pe-10`}
          />
          {geocoding && (
            <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center" role="status" aria-label={t("users.location_looking_up")}>
              <Spinner />
            </span>
          )}
        </FieldIconWrap>
        <p className={`mt-1 text-xs ${notice ? "text-amber-600" : "text-gray-500"}`}>
          {notice || (geocoding ? t("users.location_looking_up") : t("users.location_search_hint"))}
        </p>
      </div>

      {available && (
        <div className="md:col-span-2">
          <div ref={mapRef} className="h-64 w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-100" aria-label={t("users.location_map_label")} />
          <p className="mt-1 text-xs text-gray-500">{t("users.location_map_hint")}</p>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-900">
          {t("users.latitude")} {required && <span className="text-red-500">*</span>}
        </label>
        <FieldIconWrap icon={<NavigationFieldIcon />} error={!!latError}>
          <input type="number" step="any" min={-90} max={90} placeholder="25.276987" disabled={disabled} aria-invalid={latError ? true : undefined} {...latInputProps} className={`${inputBase} ${latError ? inputErr : inputOk} ps-10`} />
        </FieldIconWrap>
        {latError && <p className="mt-1 text-xs text-red-600">{latError}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-900">
          {t("users.longitude")} {required && <span className="text-red-500">*</span>}
        </label>
        <FieldIconWrap icon={<NavigationFieldIcon />} error={!!lngError}>
          <input type="number" step="any" min={-180} max={180} placeholder="55.296249" disabled={disabled} aria-invalid={lngError ? true : undefined} {...lngInputProps} className={`${inputBase} ${lngError ? inputErr : inputOk} ps-10`} />
        </FieldIconWrap>
        {lngError && <p className="mt-1 text-xs text-red-600">{lngError}</p>}
      </div>
    </div>
  );
};

export default LocationPicker;
