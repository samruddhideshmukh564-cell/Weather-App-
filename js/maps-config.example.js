/**
 * WeatherWise – Local Google Maps API Key Configuration Example
 *
 * 1. Copy this file to: js/maps-config.local.js (excluded from Git via .gitignore).
 * 2. Replace "YOUR_GOOGLE_MAPS_API_KEY" with your Google Maps Platform API key.
 * 3. Enable in Google Cloud Console:
 *    - Maps JavaScript API
 *    - Places API (New)
 *    - Geocoding API
 * 4. Restrict your key by HTTP referrer (e.g., localhost and your
 *    production domain) and API restrictions.
 */

window.WEATHERWISE_MAPS_CONFIG = Object.assign({}, window.WEATHERWISE_MAPS_CONFIG, {
  GOOGLE_MAPS_API_KEY: "YOUR_GOOGLE_MAPS_API_KEY",
  // Optional Cloud Map ID for vector maps & AdvancedMarkerElement styling
  GOOGLE_MAPS_MAP_ID: "DEMO_MAP_ID"
});
