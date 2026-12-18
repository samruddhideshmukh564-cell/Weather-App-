/**
 * WeatherWise – Google Maps Platform Configuration & Dynamic Loader
 *
 * Placeholder configuration:
 *   GOOGLE_MAPS_API_KEY = "YOUR_GOOGLE_MAPS_API_KEY"
 *
 * Key resolution priority:
 *   1. Local dev override file: js/maps-config.local.js (gitignored, loaded automatically on localhost)
 *   2. Runtime browser key stored by user in localStorage / sessionStorage (for live testing)
 *   3. Production restricted browser key set in GOOGLE_MAPS_API_KEY below (HTTP-referrer restricted)
 */

(function (global) {
  "use strict";

  // Production configuration placeholder (never commit an unrestricted key)
  const GOOGLE_MAPS_API_KEY = "YOUR_GOOGLE_MAPS_API_KEY";
  const DEFAULT_MAP_ID = "DEMO_MAP_ID";
  const STORAGE_KEY = "weatherwise_google_maps_api_key";
  const PLACEHOLDER_TOKEN = "YOUR_GOOGLE_MAPS_API_KEY";

  let loadPromise = null;
  let localChecked = false;
  let authFailedMessage = "";

  function isValidConfiguredKey(val) {
    if (!val || typeof val !== "string") return false;
    const trimmed = val.trim();
    return Boolean(trimmed) && trimmed !== PLACEHOLDER_TOKEN && !trimmed.includes("YOUR_GOOGLE_MAPS");
  }

  function isLocalEnvironment() {
    const host = (global.location && global.location.hostname) || "";
    const proto = (global.location && global.location.protocol) || "";
    return (
      proto === "file:" ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "[::1]" ||
      host.endsWith(".local")
    );
  }

  async function tryLoadLocalConfigFile() {
    if (localChecked) return;
    localChecked = true;

    if (!isLocalEnvironment()) return;

    // file:// cannot fetch cleanly in some browsers; inject script directly only for file:
    if (global.location && global.location.protocol === "file:") {
      await new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "js/maps-config.local.js";
        script.onload = () => resolve();
        script.onerror = () => resolve();
        document.head.appendChild(script);
      });
      return;
    }

    try {
      const res = await fetch("js/maps-config.local.js", { cache: "no-store" });
      if (!res.ok) return;
      await new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = `js/maps-config.local.js?t=${Date.now()}`;
        script.onload = () => resolve();
        script.onerror = () => resolve();
        document.head.appendChild(script);
      });
    } catch {
      // Optional local file unavailable; proceed cleanly.
    }
  }

  function resolveKey() {
    const globalCfg = global.WEATHERWISE_MAPS_CONFIG || {};
    if (isValidConfiguredKey(globalCfg.GOOGLE_MAPS_API_KEY)) {
      return { key: globalCfg.GOOGLE_MAPS_API_KEY.trim(), source: "local-config" };
    }

    try {
      const stored = global.localStorage.getItem(STORAGE_KEY) || "";
      if (isValidConfiguredKey(stored)) {
        return { key: stored.trim(), source: "browser-storage" };
      }
    } catch {
      // Storage blocked
    }

    if (isValidConfiguredKey(GOOGLE_MAPS_API_KEY)) {
      return { key: GOOGLE_MAPS_API_KEY.trim(), source: "production-config" };
    }

    return { key: "", source: "missing" };
  }

  function resolveMapId() {
    const globalCfg = global.WEATHERWISE_MAPS_CONFIG || {};
    return (globalCfg.GOOGLE_MAPS_MAP_ID && String(globalCfg.GOOGLE_MAPS_MAP_ID).trim()) || DEFAULT_MAP_ID;
  }

  function saveBrowserKey(key) {
    const cleaned = String(key || "").trim();
    if (!isValidConfiguredKey(cleaned)) {
      throw new Error("Please enter a valid Google Maps API key (not the placeholder).");
    }
    try {
      global.localStorage.setItem(STORAGE_KEY, cleaned);
    } catch {
      throw new Error("Browser storage is unavailable. Add the key to js/maps-config.local.js instead.");
    }
    // Reset cached loader so the newly saved key takes effect cleanly
    loadPromise = null;
    authFailedMessage = "";
    return cleaned;
  }

  function clearBrowserKey() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    loadPromise = null;
  }

  function setAuthFailureHook(onFailure) {
    global.gm_authFailure = () => {
      authFailedMessage =
        "Google Maps authentication failed. Verify that your API key is valid, HTTP referrer restrictions allow this origin, billing is enabled, and Maps JavaScript API, Places API (New), and Geocoding API are enabled.";
      if (typeof onFailure === "function") {
        onFailure(new Error(authFailedMessage));
      }
    };
  }

  async function loadGoogleMaps() {
    await tryLoadLocalConfigFile();
    const resolved = resolveKey();

    if (!resolved.key) {
      const err = new Error("Google Maps API key is not configured.");
      err.code = "API_KEY_MISSING";
      throw err;
    }

    if (global.navigator && global.navigator.onLine === false) {
      const err = new Error("Internet connection is offline. Google Maps requires an active network connection.");
      err.code = "NETWORK_OFFLINE";
      throw err;
    }

    if (global.google && global.google.maps && typeof global.google.maps.importLibrary === "function") {
      return global.google.maps;
    }

    if (loadPromise) return loadPromise;

    loadPromise = new Promise((resolve, reject) => {
      const previousAuth = global.gm_authFailure;
      global.gm_authFailure = () => {
        authFailedMessage =
          "Google Maps rejected this API key (InvalidKey / RefererNotAllowed / BillingNotEnabled). Check Google Cloud Console key restrictions, billing, and enabled APIs.";
        const authErr = new Error(authFailedMessage);
        authErr.code = "AUTH_FAILURE";
        if (typeof previousAuth === "function") {
          try {
            previousAuth();
          } catch {
            // Ignore
          }
        }
        reject(authErr);
      };

      const callbackName = "__weatherwiseGmapsReady";
      global[callbackName] = () => {
        delete global[callbackName];
        if (authFailedMessage) {
          const authErr = new Error(authFailedMessage);
          authErr.code = "AUTH_FAILURE";
          reject(authErr);
          return;
        }
        if (global.google && global.google.maps) {
          resolve(global.google.maps);
        } else {
          const err = new Error("Google Maps loaded without google.maps namespace.");
          err.code = "LOAD_FAILED";
          reject(err);
        }
      };

      const existingScript = document.querySelector('script[data-weatherwise-gmaps="true"]');
      if (existingScript) existingScript.remove();

      const script = document.createElement("script");
      script.dataset.weatherwiseGmaps = "true";
      script.async = true;
      script.defer = true;
      script.src =
        "https://maps.googleapis.com/maps/api/js" +
        `?key=${encodeURIComponent(resolved.key)}` +
        "&libraries=places,marker" +
        "&v=weekly" +
        "&loading=async" +
        `&callback=${callbackName}`;

      script.onerror = () => {
        delete global[callbackName];
        loadPromise = null;
        const err = new Error("Failed to download Google Maps JavaScript API script. Check your internet connection or content blockers.");
        err.code = "SCRIPT_LOAD_ERROR";
        reject(err);
      };

      document.head.appendChild(script);
    });

    return loadPromise;
  }

  global.WeatherWiseMapsConfig = {
    GOOGLE_MAPS_API_KEY,
    PLACEHOLDER_TOKEN,
    tryLoadLocalConfigFile,
    resolveKey,
    resolveMapId,
    saveBrowserKey,
    clearBrowserKey,
    setAuthFailureHook,
    loadGoogleMaps
  };
})(window);
