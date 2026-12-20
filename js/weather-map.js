/**
 * WeatherWise – Standalone Interactive Weather Map Controller
 * Runs independently on weather-map.html without touching index.html state.
 * Uses Leaflet.js + OpenStreetMap + OpenWeatherMap Geocoding, Weather & Tile APIs.
 */

(function () {
  "use strict";

  // Keep placeholder here; runtime resolves key from localStorage or sessionStorage.
  const OPENWEATHER_API_KEY = "YOUR_OPENWEATHERMAP_API_KEY";

  const STORAGE_KEYS = {
    theme: "weatherwise_theme",
    unit: "weatherwise_unit",
    recent: "weatherwise_recent",
    apiKey: "weatherwise_api_key",
    activeSessionKey: "weatherwise_active_key",
    pinnedGeo: "weatherwise_pinned_geo",
  };

  const DEFAULT_VIEW = {
    lat: 20,
    lon: 10,
    zoom: 2,
  };

  const MAP_LAYERS = {
    temp_new: {
      label: "Temperature",
      titleC: "Temperature (°C)",
      titleF: "Temperature (°F)",
      unitC: "°C",
      unitF: "°F",
      gradient: "linear-gradient(90deg, #2563eb 0%, #06b6d4 34%, #facc15 68%, #ef4444 100%)",
      stopsC: ["-30°", "0°", "20°", "40°+"],
      stopsF: ["-22°", "32°", "68°", "104°+"],
      desc: "Blue indicates freezing air; yellow and red highlight warmer regions.",
    },
    clouds_new: {
      label: "Clouds",
      title: "Cloud Coverage",
      unit: "%",
      gradient: "linear-gradient(90deg, #e2e8f0 0%, #94a3b8 50%, #475569 100%)",
      stops: ["0%", "35%", "70%", "100%"],
      desc: "Light tones mark clear skies; deeper slate shading shows dense cloud cover.",
    },
    precipitation_new: {
      label: "Rain",
      title: "Precipitation Rate",
      unit: "mm/h",
      gradient: "linear-gradient(90deg, #bfdbfe 0%, #3b82f6 45%, #1d4ed8 75%, #7c3aed 100%)",
      stops: ["0 mm", "2 mm", "10 mm", "30+ mm"],
      desc: "Soft blue highlights light rain; deep blue and violet mark intense showers.",
    },
    wind_new: {
      label: "Wind",
      title: "Wind Speed",
      unit: "km/h",
      gradient: "linear-gradient(90deg, #99f6e4 0%, #14b8a6 45%, #f59e0b 78%, #dc2626 100%)",
      stops: ["0", "20", "50", "90+ km/h"],
      desc: "Teal marks gentle breezes; amber and red highlight stronger wind zones.",
    },
    pressure_new: {
      label: "Pressure",
      title: "Sea-Level Pressure",
      unit: "hPa",
      gradient: "linear-gradient(90deg, #a78bfa 0%, #6366f1 45%, #38bdf8 75%, #f59e0b 100%)",
      stops: ["960", "995", "1015", "1040+ hPa"],
      desc: "Compares low-pressure troughs (violet) with high-pressure ridges (amber).",
    },
  };

  const state = {
    unit: "C",
    theme: "light",
    activeLayer: "temp_new",
    overlayEnabled: true,
    map: null,
    baseTileLayer: null,
    weatherTileLayer: null,
    marker: null,
    selectedWeather: null,
    selectedLabel: "",
    suggestTimer: null,
    suggestIndex: -1,
    suggestions: [],
    isFullscreenFallback: false,
  };

  // =========================================================================
  // DOM References
  // =========================================================================
  const el = {
    unitC: document.getElementById("wmUnitC"),
    unitF: document.getElementById("wmUnitF"),
    themeToggle: document.getElementById("wmThemeToggle"),
    themeLabel: document.querySelector(".wm-theme-label"),

    searchForm: document.getElementById("wmSearchForm"),
    cityInput: document.getElementById("wmCityInput"),
    clearBtn: document.getElementById("wmClearBtn"),
    suggestions: document.getElementById("wmSuggestions"),
    locateBtn: document.getElementById("wmLocateBtn"),
    resetBtn: document.getElementById("wmResetBtn"),
    fullscreenBtn: document.getElementById("wmFullscreenBtn"),

    apiNotice: document.getElementById("wmApiNotice"),
    apiForm: document.getElementById("wmApiForm"),
    apiKeyInput: document.getElementById("wmApiKeyInput"),

    workspace: document.getElementById("wmWorkspace"),
    layerPanel: document.getElementById("wmLayerPanel"),
    activeLayerChip: document.getElementById("wmActiveLayerChip"),
    layerToggleBtn: document.getElementById("wmLayerToggleBtn"),
    overlaySwitch: document.getElementById("wmOverlaySwitch"),
    layerList: document.getElementById("wmLayerList"),

    legendTitle: document.getElementById("wmLegendTitle"),
    legendUnit: document.getElementById("wmLegendUnit"),
    legendBar: document.getElementById("wmLegendBar"),
    legendStops: document.getElementById("wmLegendStops"),
    legendDesc: document.getElementById("wmLegendDesc"),

    mapStage: document.getElementById("wmMapStage"),
    zoomInBtn: document.getElementById("wmZoomInBtn"),
    zoomOutBtn: document.getElementById("wmZoomOutBtn"),
    mapLoading: document.getElementById("wmMapLoading"),

    weatherCard: document.getElementById("wmWeatherCard"),
    closeCardBtn: document.getElementById("wmCloseCardBtn"),
    cardCity: document.getElementById("wmCardCity"),
    cardCoords: document.getElementById("wmCardCoords"),
    cardIcon: document.getElementById("wmCardIcon"),
    cardTemp: document.getElementById("wmCardTemp"),
    cardCond: document.getElementById("wmCardCond"),
    cardFeels: document.getElementById("wmCardFeels"),
    cardHumidity: document.getElementById("wmCardHumidity"),
    cardWind: document.getElementById("wmCardWind"),
    cardPressure: document.getElementById("wmCardPressure"),
    cardVisibility: document.getElementById("wmCardVisibility"),

    toastContainer: document.getElementById("wmToastContainer"),
  };

  // =========================================================================
  // Initialization
  // =========================================================================
  function init() {
    loadPreferences();
    bindEvents();
    updateLegendUI();

    if (!resolveApiKey()) {
      el.apiNotice?.classList.remove("hidden");
    }

    initLeafletMap();

    // Load the user's most recent city on the map if available so real weather is visible immediately.
    const recent = loadRecentCities();
    if (recent.length > 0 && resolveApiKey() && navigator.onLine !== false) {
      const latest = recent[0];
      const hasStaleMicroLabel = /housing society|co-?operative|\bchs\b/i.test(latest.name || "");
      const label = hasStaleMicroLabel ? "" : [latest.name, latest.country].filter(Boolean).join(", ");
      inspectCoordinates(latest.lat, latest.lon, label, 6, false);
    }
  }

  function loadPreferences() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
      state.theme = savedTheme === "dark" ? "dark" : "light";
      const savedUnit = localStorage.getItem(STORAGE_KEYS.unit);
      state.unit = savedUnit === "F" ? "F" : "C";
    } catch {
      state.theme = "light";
      state.unit = "C";
    }
    applyTheme(state.theme, false);
    applyUnitButtons();
  }

  function resolveApiKey() {
    try {
      const stored = (localStorage.getItem(STORAGE_KEYS.apiKey) || "").trim();
      if (stored) return stored;
      const sessionKey = (sessionStorage.getItem(STORAGE_KEYS.activeSessionKey) || "").trim();
      if (sessionKey) return sessionKey;
    } catch {
      // Ignore storage access errors.
    }
    const configured = OPENWEATHER_API_KEY.trim();
    if (configured && configured !== "YOUR_OPENWEATHERMAP_API_KEY") {
      return configured;
    }
    return "";
  }

  function loadRecentCities() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.recent);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveRecentCity(city) {
    if (!city || typeof city.lat !== "number" || typeof city.lon !== "number" || !city.name) {
      return;
    }
    try {
      const current = loadRecentCities().filter(
        (item) => item.name?.toLowerCase() !== city.name.toLowerCase() || item.country !== city.country
      );
      current.unshift({
        name: city.name,
        country: city.country || "",
        lat: city.lat,
        lon: city.lon,
      });
      localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(current.slice(0, 6)));
    } catch {
      // Ignore quota errors.
    }
  }

  // =========================================================================
  // Event Bindings
  // =========================================================================
  function bindEvents() {
    el.unitC?.addEventListener("click", () => setUnit("C"));
    el.unitF?.addEventListener("click", () => setUnit("F"));
    el.themeToggle?.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark", true);
    });

    el.searchForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      hideSuggestions();
      const query = el.cityInput?.value.trim() || "";
      if (!query) {
        showToast("Enter a city name or click anywhere on the map.", "error");
        el.cityInput?.focus();
        return;
      }
      searchCityOnMap(query);
    });

    el.cityInput?.addEventListener("input", () => {
      const val = el.cityInput.value.trim();
      el.clearBtn?.classList.toggle("hidden", !val);
      clearTimeout(state.suggestTimer);
      if (val.length < 2) {
        hideSuggestions();
        return;
      }
      state.suggestTimer = setTimeout(() => fetchSuggestions(val), 280);
    });

    el.cityInput?.addEventListener("keydown", handleSuggestionKeydown);

    el.clearBtn?.addEventListener("click", () => {
      if (el.cityInput) {
        el.cityInput.value = "";
        el.cityInput.focus();
      }
      el.clearBtn?.classList.add("hidden");
      hideSuggestions();
    });

    document.addEventListener("click", (event) => {
      if (el.searchForm && !el.searchForm.contains(event.target)) {
        hideSuggestions();
      }
    });

    el.locateBtn?.addEventListener("click", locateUserOnMap);
    el.resetBtn?.addEventListener("click", resetMapView);
    el.fullscreenBtn?.addEventListener("click", toggleFullscreen);

    el.apiForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const entered = el.apiKeyInput?.value.trim() || "";
      if (!entered) {
        showToast("Please paste a valid OpenWeatherMap API key.", "error");
        return;
      }
      try {
        localStorage.setItem(STORAGE_KEYS.apiKey, entered);
        sessionStorage.setItem(STORAGE_KEYS.activeSessionKey, entered);
      } catch {
        // Continue in memory if storage is blocked.
      }
      el.apiNotice?.classList.add("hidden");
      if (el.apiKeyInput) el.apiKeyInput.value = "";
      refreshWeatherOverlay();
      showToast("API key connected. Weather layers are now active.", "success");
    });

    el.layerToggleBtn?.addEventListener("click", () => {
      const isOpen = el.layerPanel?.classList.toggle("open");
      el.layerToggleBtn?.setAttribute("aria-expanded", String(Boolean(isOpen)));
      setTimeout(() => state.map?.invalidateSize(), 180);
    });

    el.overlaySwitch?.addEventListener("click", () => {
      state.overlayEnabled = !state.overlayEnabled;
      el.overlaySwitch.classList.toggle("on", state.overlayEnabled);
      el.overlaySwitch.setAttribute("aria-checked", String(state.overlayEnabled));
      refreshWeatherOverlay();
      showToast(state.overlayEnabled ? "Weather overlay enabled." : "Weather overlay hidden.");
    });

    el.layerList?.addEventListener("click", (event) => {
      const btn = event.target.closest(".wm-layer-btn");
      if (!btn) return;
      const layer = btn.getAttribute("data-layer");
      if (!layer || !MAP_LAYERS[layer]) return;
      selectWeatherLayer(layer);
    });

    el.zoomInBtn?.addEventListener("click", () => state.map?.zoomIn());
    el.zoomOutBtn?.addEventListener("click", () => state.map?.zoomOut());
    el.closeCardBtn?.addEventListener("click", closeWeatherCard);

    document.addEventListener("fullscreenchange", () => {
      setTimeout(() => state.map?.invalidateSize(), 180);
    });

    window.addEventListener("offline", () => {
      showToast("You appear to be offline. Map updates require an internet connection.", "error");
    });

    window.addEventListener("online", () => {
      showToast("Back online. Refreshing map layers...", "success");
      refreshWeatherOverlay();
    });
  }

  // =========================================================================
  // Theme & Units
  // =========================================================================
  function applyTheme(theme, persist = true) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    if (el.themeLabel) {
      el.themeLabel.textContent = state.theme === "dark" ? "Light" : "Dark";
    }
    el.themeToggle?.setAttribute(
      "aria-label",
      state.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEYS.theme, state.theme);
      } catch {
        // Ignore.
      }
    }
  }

  function setUnit(unit) {
    const normalized = unit === "F" ? "F" : "C";
    if (state.unit === normalized) return;
    state.unit = normalized;
    try {
      localStorage.setItem(STORAGE_KEYS.unit, normalized);
    } catch {
      // Ignore.
    }
    applyUnitButtons();
    updateLegendUI();
    if (state.selectedWeather) {
      renderWeatherCard(state.selectedWeather, state.selectedLabel);
      updateMarkerVisual(state.selectedWeather);
    }
  }

  function applyUnitButtons() {
    const isC = state.unit === "C";
    el.unitC?.classList.toggle("active", isC);
    el.unitF?.classList.toggle("active", !isC);
    el.unitC?.setAttribute("aria-pressed", String(isC));
    el.unitF?.setAttribute("aria-pressed", String(!isC));
  }

  // =========================================================================
  // Leaflet Map & Tile Layers
  // =========================================================================
  function initLeafletMap() {
    if (typeof L === "undefined") {
      showToast("Map library could not be loaded. Check your internet connection.", "error");
      return;
    }

    const map = L.map("weatherLeafletMap", {
      center: [DEFAULT_VIEW.lat, DEFAULT_VIEW.lon],
      zoom: DEFAULT_VIEW.zoom,
      minZoom: 2,
      maxZoom: 18,
      zoomControl: false,
      worldCopyJump: true,
    });

    const baseLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
    });
    baseLayer.addTo(map);

    state.map = map;
    state.baseTileLayer = baseLayer;

    refreshWeatherOverlay();

    map.on("click", (ev) => {
      if (!ev || !ev.latlng) return;
      const lat = Number(ev.latlng.lat.toFixed(4));
      const lon = Number(normalizeLongitude(ev.latlng.lng).toFixed(4));
      inspectCoordinates(lat, lon, "", Math.max(map.getZoom(), 5), false);
    });
  }

  function selectWeatherLayer(layerKey) {
    state.activeLayer = layerKey;
    const buttons = el.layerList?.querySelectorAll(".wm-layer-btn") || [];
    buttons.forEach((btn) => {
      const match = btn.getAttribute("data-layer") === layerKey;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-checked", String(match));
    });

    const cfg = MAP_LAYERS[layerKey];
    if (el.activeLayerChip && cfg) {
      el.activeLayerChip.textContent = cfg.label;
    }

    if (!state.overlayEnabled && el.overlaySwitch) {
      state.overlayEnabled = true;
      el.overlaySwitch.classList.add("on");
      el.overlaySwitch.setAttribute("aria-checked", "true");
    }

    updateLegendUI();
    refreshWeatherOverlay();
  }

  function refreshWeatherOverlay() {
    if (!state.map || typeof L === "undefined") return;

    if (state.weatherTileLayer) {
      state.map.removeLayer(state.weatherTileLayer);
      state.weatherTileLayer = null;
    }

    if (!state.overlayEnabled) return;

    const apiKey = resolveApiKey();
    if (!apiKey) {
      el.apiNotice?.classList.remove("hidden");
      return;
    }

    const tileUrl = `https://tile.openweathermap.org/map/${state.activeLayer}/{z}/{x}/{y}.png?appid=${encodeURIComponent(
      apiKey
    )}`;

    const overlay = L.tileLayer(tileUrl, {
      opacity: 0.72,
      maxZoom: 18,
      attribution:
        'Weather overlay &copy; <a href="https://openweathermap.org/" target="_blank" rel="noopener">OpenWeatherMap</a>',
    });
    overlay.addTo(state.map);
    state.weatherTileLayer = overlay;
  }

  function updateLegendUI() {
    const cfg = MAP_LAYERS[state.activeLayer];
    if (!cfg) return;

    const isTemp = state.activeLayer === "temp_new";
    const title = isTemp ? (state.unit === "F" ? cfg.titleF : cfg.titleC) : cfg.title;
    const unit = isTemp ? (state.unit === "F" ? cfg.unitF : cfg.unitC) : cfg.unit;
    const stops = isTemp ? (state.unit === "F" ? cfg.stopsF : cfg.stopsC) : cfg.stops;

    if (el.legendTitle) el.legendTitle.textContent = title;
    if (el.legendUnit) el.legendUnit.textContent = unit;
    if (el.legendBar) el.legendBar.style.background = cfg.gradient;
    if (el.legendDesc) el.legendDesc.textContent = cfg.desc;
    if (el.legendStops) {
      el.legendStops.innerHTML = stops.map((s) => `<span>${escapeHtml(s)}</span>`).join("");
    }
  }

  // =========================================================================
  // City Search & Autocomplete (OpenWeatherMap Geocoding API)
  // =========================================================================
  async function fetchSuggestions(query) {
    const apiKey = resolveApiKey();
    if (!apiKey || navigator.onLine === false) return;

    try {
      const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
        query
      )}&limit=5&appid=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      let list = res.ok ? await res.json() : [];
      if (!Array.isArray(list) || list.length === 0) {
        list = await searchMapPlaceCandidates(query, 5);
      }
      if (!Array.isArray(list) || list.length === 0) {
        hideSuggestions();
        return;
      }
      renderSuggestions(list);
    } catch {
      hideSuggestions();
    }
  }

  async function searchMapPlaceCandidates(query, limit = 5) {
    try {
      const arcUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=pjson&outFields=PlaceName,District,City,Subregion,Region,Country&maxLocations=${limit}&SingleLine=${encodeURIComponent(
        query
      )}`;
      const res = await fetch(arcUrl);
      if (!res.ok) return [];
      const data = await res.json();
      const candidates = Array.isArray(data?.candidates) ? data.candidates : [];
      const iso3To2 = { IND: "IN", USA: "US", GBR: "GB", CAN: "CA", AUS: "AU", DEU: "DE", FRA: "FR", JPN: "JP", ARE: "AE", SGP: "SG" };
      const seen = new Set();
      return candidates
        .filter((c) => Number(c.score) >= 70 && c.location && Number.isFinite(Number(c.location.y)) && Number.isFinite(Number(c.location.x)))
        .map((c) => {
          const a = c.attributes || {};
          const rawName = (a.PlaceName || a.District || a.City || c.address || query).trim();
          const stateName = [a.Subregion, a.Region]
            .filter((v, i, arr) => v && arr.indexOf(v) === i && v.toLowerCase() !== rawName.toLowerCase())
            .join(", ");
          const rawCountry = String(a.Country || "").trim().toUpperCase();
          const country = iso3To2[rawCountry] || (rawCountry.length === 2 ? rawCountry : rawCountry);
          return {
            name: rawName,
            state: stateName,
            country,
            lat: Number(c.location.y),
            lon: Number(c.location.x)
          };
        })
        .filter((item) => {
          const key = `${item.name.toLowerCase()}|${item.state.toLowerCase()}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    } catch {
      return [];
    }
  }

  function renderSuggestions(list) {
    if (!el.suggestions) return;
    state.suggestions = list;
    state.suggestIndex = -1;

    el.suggestions.innerHTML = list
      .map((item, idx) => {
        const meta = [item.state, item.country].filter(Boolean).join(", ");
        return `
          <li role="option" aria-selected="false">
            <button type="button" class="wm-suggestion-item" data-index="${idx}">
              <span class="wm-suggestion-name">${escapeHtml(item.name || "")}</span>
              <span class="wm-suggestion-meta">${escapeHtml(meta)}</span>
            </button>
          </li>`;
      })
      .join("");

    el.suggestions.classList.remove("hidden");
    el.cityInput?.setAttribute("aria-expanded", "true");

    el.suggestions.querySelectorAll(".wm-suggestion-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const index = Number(btn.getAttribute("data-index"));
        selectSuggestion(index);
      });
    });
  }

  function hideSuggestions() {
    state.suggestions = [];
    state.suggestIndex = -1;
    if (el.suggestions) {
      el.suggestions.innerHTML = "";
      el.suggestions.classList.add("hidden");
    }
    el.cityInput?.setAttribute("aria-expanded", "false");
  }

  function handleSuggestionKeydown(event) {
    if (!state.suggestions.length || el.suggestions?.classList.contains("hidden")) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      state.suggestIndex = (state.suggestIndex + 1) % state.suggestions.length;
      highlightSuggestion();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      state.suggestIndex =
        state.suggestIndex <= 0 ? state.suggestions.length - 1 : state.suggestIndex - 1;
      highlightSuggestion();
    } else if (event.key === "Enter" && state.suggestIndex >= 0) {
      event.preventDefault();
      selectSuggestion(state.suggestIndex);
    } else if (event.key === "Escape") {
      hideSuggestions();
    }
  }

  function highlightSuggestion() {
    const items = el.suggestions?.querySelectorAll(".wm-suggestion-item") || [];
    items.forEach((btn, idx) => {
      const active = idx === state.suggestIndex;
      btn.classList.toggle("active", active);
      btn.closest("li")?.setAttribute("aria-selected", String(active));
    });
  }

  function selectSuggestion(index) {
    const chosen = state.suggestions[index];
    if (!chosen) return;
    const label = [chosen.name, chosen.state, chosen.country].filter(Boolean).join(", ");
    if (el.cityInput) el.cityInput.value = label;
    hideSuggestions();
    saveRecentCity({
      name: chosen.name,
      country: chosen.country || "",
      lat: chosen.lat,
      lon: chosen.lon,
    });
    inspectCoordinates(chosen.lat, chosen.lon, [chosen.name, chosen.country].filter(Boolean).join(", "), 10, true);
  }

  async function searchCityOnMap(query) {
    const apiKey = resolveApiKey();
    if (!apiKey) {
      el.apiNotice?.classList.remove("hidden");
      showToast("Please enter an OpenWeatherMap API key first.", "error");
      return;
    }

    if (navigator.onLine === false) {
      showToast("No internet connection. Unable to search cities.", "error");
      return;
    }

    setLoading(true);
    try {
      const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
        query
      )}&limit=1&appid=${encodeURIComponent(apiKey)}`;
      const res = await fetch(geoUrl);
      if (res.status === 401) {
        throw new Error("Invalid OpenWeatherMap API key.");
      }
      if (res.status === 429) {
        throw new Error("API rate limit reached. Please wait a moment and try again.");
      }
      if (!res.ok) {
        throw new Error("Unable to search that city right now.");
      }
      let results = await res.json();
      if (!Array.isArray(results) || results.length === 0) {
        results = await searchMapPlaceCandidates(query, 1);
      }
      if (!Array.isArray(results) || results.length === 0) {
        throw new Error(`No matching location found for "${query}".`);
      }

      const match = results[0];
      const label = [match.name, match.country].filter(Boolean).join(", ");
      saveRecentCity({
        name: match.name,
        country: match.country || "",
        lat: match.lat,
        lon: match.lon,
      });
      await inspectCoordinates(match.lat, match.lon, label, 10, true);
    } catch (err) {
      showToast(err.message || "Search failed. Please try another city.", "error");
    } finally {
      setLoading(false);
    }
  }

  // =========================================================================
  // Location Weather Inspection (OpenWeatherMap Current Weather + Reverse Geo)
  // =========================================================================
  async function inspectCoordinates(lat, lon, explicitLabel = "", targetZoom = 8, flyToTarget = true) {
    const apiKey = resolveApiKey();
    if (!apiKey) {
      el.apiNotice?.classList.remove("hidden");
      showToast("Add an OpenWeatherMap API key to inspect live location weather.", "error");
      return;
    }

    if (navigator.onLine === false) {
      showToast("Offline: cannot fetch live weather for this location.", "error");
      return;
    }

    setLoading(true);
    try {
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lon)}&units=metric&appid=${encodeURIComponent(apiKey)}`;

      const arcgisUrl = explicitLabel
        ? null
        : `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?f=pjson&location=${encodeURIComponent(
            lon
          )},${encodeURIComponent(lat)}`;

      const reverseUrl = explicitLabel
        ? null
        : `https://api.openweathermap.org/geo/1.0/reverse?lat=${encodeURIComponent(
            lat
          )}&lon=${encodeURIComponent(lon)}&limit=1&appid=${encodeURIComponent(apiKey)}`;

      const bdcUrl = explicitLabel
        ? null
        : `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
            lat
          )}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;

      const [weatherRes, arcRes, reverseRes, bdcRes] = await Promise.all([
        fetch(weatherUrl),
        arcgisUrl ? fetch(arcgisUrl).catch(() => null) : Promise.resolve(null),
        reverseUrl ? fetch(reverseUrl).catch(() => null) : Promise.resolve(null),
        bdcUrl ? fetch(bdcUrl).catch(() => null) : Promise.resolve(null),
      ]);

      if (weatherRes.status === 401) {
        el.apiNotice?.classList.remove("hidden");
        throw new Error("OpenWeatherMap rejected the API key (401).");
      }
      if (weatherRes.status === 429) {
        throw new Error("Rate limit reached. Please retry in a few seconds.");
      }
      if (!weatherRes.ok) {
        throw new Error("Could not load weather details for these coordinates.");
      }

      const data = await weatherRes.json();
      let resolvedLabel = explicitLabel;

      const bdcJson = !resolvedLabel && bdcRes && bdcRes.ok ? await bdcRes.json().catch(() => null) : null;
      const revData = !resolvedLabel && reverseRes && reverseRes.ok ? await reverseRes.json().catch(() => null) : null;
      const cc =
        (bdcJson && bdcJson.countryCode ? String(bdcJson.countryCode).toUpperCase() : "") ||
        (Array.isArray(revData) && revData[0] && revData[0].country ? String(revData[0].country).toUpperCase() : "") ||
        (data.sys?.country || "");

      if (!resolvedLabel && arcRes && arcRes.ok) {
        const arcJson = await arcRes.json().catch(() => null);
        const addr = arcJson && arcJson.address ? arcJson.address : null;
        if (addr) {
          const isMicroLabel = (val) => /housing society|co-?operative|\bchs\b|apartment|complex|enclave/i.test(val || "");
          const primary = (addr.District || addr.Neighborhood || addr.City || addr.Subregion || "").trim();
          const cityCandidate = (addr.City && !isMicroLabel(addr.City) ? addr.City : addr.Subregion || "").trim();
          const parentCity = cityCandidate.toLowerCase() !== primary.toLowerCase() ? cityCandidate : (addr.Subregion || "").trim();
          const place = primary && parentCity && primary.toLowerCase() !== parentCity.toLowerCase()
            ? `${primary}, ${parentCity}`
            : primary || parentCity;
          if (place) {
            resolvedLabel = [place, cc].filter(Boolean).join(", ");
          }
        }
      }

      if (!resolvedLabel && bdcJson && bdcJson.lookupSource === "coordinates") {
        const locality = (bdcJson.locality || "").trim();
        const city = (bdcJson.city || "").trim();
        const place = locality && city && locality.toLowerCase() !== city.toLowerCase()
          ? `${locality}, ${city}`
          : locality || city;
        if (place) {
          resolvedLabel = [place, cc].filter(Boolean).join(", ");
        }
      }

      if (!resolvedLabel && Array.isArray(revData) && revData.length > 0) {
        resolvedLabel = [revData[0].name, revData[0].country].filter(Boolean).join(", ");
      }

      if (!resolvedLabel) {
        const city = data.name || "";
        const country = data.sys?.country || "";
        resolvedLabel = [city, country].filter(Boolean).join(", ") || "Open Ocean / Remote Area";
      }

      state.selectedWeather = { ...data, coord: { lat, lon } };
      state.selectedLabel = resolvedLabel;

      placeOrUpdateMarker(lat, lon, state.selectedWeather, resolvedLabel);
      renderWeatherCard(state.selectedWeather, resolvedLabel);

      if (state.map && flyToTarget) {
        state.map.flyTo([lat, lon], targetZoom, { duration: 0.85 });
      }
    } catch (err) {
      showToast(err.message || "Unable to fetch location weather.", "error");
    } finally {
      setLoading(false);
    }
  }

  function placeOrUpdateMarker(lat, lon, data, label) {
    if (!state.map || typeof L === "undefined") return;

    const icon = createWeatherMarkerIcon(data);
    if (state.marker) {
      state.marker.setLatLng([lat, lon]);
      state.marker.setIcon(icon);
    } else {
      state.marker = L.marker([lat, lon], {
        icon,
        title: label,
      }).addTo(state.map);
      state.marker.on("click", () => {
        if (state.selectedWeather) {
          renderWeatherCard(state.selectedWeather, state.selectedLabel);
        }
      });
    }
  }

  function updateMarkerVisual(data) {
    if (!state.marker || typeof L === "undefined") return;
    state.marker.setIcon(createWeatherMarkerIcon(data));
  }

  function createWeatherMarkerIcon(data) {
    const temp = formatTemp(data.main?.temp);
    return L.divIcon({
      className: "wm-custom-marker-wrap",
      html: `
        <div class="wm-custom-marker">
          <span class="wm-marker-temp-pill">${escapeHtml(temp)}</span>
          <span class="wm-marker-pulse" aria-hidden="true"></span>
          <span class="wm-marker-pin" aria-hidden="true"></span>
        </div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }

  function renderWeatherCard(data, label) {
    if (!el.weatherCard || !data) return;

    const lat = Number(data.coord?.lat ?? 0).toFixed(4);
    const lon = Number(data.coord?.lon ?? 0).toFixed(4);
    const weatherItem = Array.isArray(data.weather) && data.weather[0] ? data.weather[0] : {};
    const iconCode = weatherItem.icon || "01d";
    const conditionText = weatherItem.description || weatherItem.main || "Unavailable";
    const windMs = Number(data.wind?.speed);
    const visibilityMeters = Number(data.visibility);

    if (el.cardCity) el.cardCity.textContent = label;
    if (el.cardCoords) el.cardCoords.textContent = `Lat ${lat}°, Lon ${lon}°`;
    if (el.cardIcon) {
      el.cardIcon.src = getWeatherAssetPath(weatherItem.id, iconCode);
      el.cardIcon.alt = conditionText;
    }
    if (el.cardTemp) el.cardTemp.textContent = formatTemp(data.main?.temp);
    if (el.cardCond) el.cardCond.textContent = conditionText;
    if (el.cardFeels) el.cardFeels.textContent = formatTemp(data.main?.feels_like);
    if (el.cardHumidity) {
      el.cardHumidity.textContent =
        typeof data.main?.humidity === "number" ? `${data.main.humidity}%` : "--";
    }
    if (el.cardWind) {
      el.cardWind.textContent = Number.isFinite(windMs) ? formatWindSpeed(windMs) : "--";
    }
    if (el.cardPressure) {
      el.cardPressure.textContent =
        typeof data.main?.pressure === "number" ? `${data.main.pressure} hPa` : "--";
    }
    if (el.cardVisibility) {
      el.cardVisibility.textContent = Number.isFinite(visibilityMeters)
        ? `${(visibilityMeters / 1000).toFixed(1)} km`
        : "--";
    }

    el.weatherCard.classList.remove("hidden");
  }

  function closeWeatherCard() {
    el.weatherCard?.classList.add("hidden");
  }

  // =========================================================================
  // Exact Device Geolocation, Reset View & Fullscreen Controls
  // =========================================================================
  async function locateUserOnMap() {
    try {
      const rawPinned = localStorage.getItem(STORAGE_KEYS.pinnedGeo);
      const pinned = rawPinned ? JSON.parse(rawPinned) : null;
      if (pinned && typeof pinned.lat === "number" && typeof pinned.lon === "number" && pinned.name) {
        const label = [pinned.name, pinned.country].filter(Boolean).join(", ");
        await inspectCoordinates(pinned.lat, pinned.lon, label, 13, true);
        showToast(`Centered on pinned My Location: ${label}.`, "success");
        return;
      }
    } catch {
      // Ignore storage error and continue with live device geolocation
    }

    setLoading(true);
    try {
      const coords = await getExactBrowserCoordinates();
      await inspectCoordinates(coords.lat, coords.lon, "", 13, true);
      if (typeof coords.accuracy === "number" && coords.accuracy > 1000) {
        showToast(`Network location (±${(coords.accuracy / 1000).toFixed(1)} km) — may reflect ISP hub. Search your town above if needed.`);
      } else {
        const accMsg = typeof coords.accuracy === "number" ? ` (±${Math.round(coords.accuracy)}m)` : "";
        showToast(`Centered map on your exact location${accMsg}.`, "success");
      }
    } catch (err) {
      showToast(err.message || "Exact location unavailable. Enable browser & OS Location Services.", "error");
    } finally {
      setLoading(false);
    }
  }

  function getPositionPromise(options) {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
  }

  function refineMapPositionViaWatch(maxWaitMs = 9000) {
    return new Promise((resolve, reject) => {
      if (typeof navigator.geolocation.watchPosition !== "function") {
        reject(new Error("watchPosition unsupported"));
        return;
      }
      let best = null;
      let done = false;
      let watchId = null;

      const finish = (ok, val) => {
        if (done) return;
        done = true;
        if (watchId !== null && typeof navigator.geolocation.clearWatch === "function") {
          navigator.geolocation.clearWatch(watchId);
        }
        clearTimeout(timer);
        if (ok) resolve(val);
        else reject(val);
      };

      const timer = setTimeout(() => {
        if (best) finish(true, best);
        else finish(false, new Error("Exact location timed out. Enable Location Services and retry."));
      }, maxWaitMs);

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (!best || pos.coords.accuracy < best.coords.accuracy) best = pos;
          if (pos.coords.accuracy <= 150) finish(true, pos);
        },
        (err) => {
          if (err.code === 1) {
            finish(false, new Error("Location permission denied. Allow Location in browser settings."));
          } else if (best) {
            finish(true, best);
          }
        },
        { enableHighAccuracy: true, timeout: maxWaitMs, maximumAge: 0 }
      );
    });
  }

  async function getExactBrowserCoordinates() {
    if (!navigator.geolocation) {
      throw new Error("Your browser does not support device geolocation.");
    }

    let pos;
    try {
      pos = await getPositionPromise({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      if (pos.coords && pos.coords.accuracy > 500) {
        try {
          pos = await refineMapPositionViaWatch(3500);
        } catch {
          // Keep initial browser fix if watch refinement does not improve in time.
        }
      }
    } catch (err) {
      if (err && err.code === 1) {
        throw new Error("Location access was denied. Enable browser & device Location permissions.");
      }
      try {
        pos = await getPositionPromise({ enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 });
      } catch {
        pos = await refineMapPositionViaWatch(6000).catch(() => {
          throw new Error("Exact location unavailable. Enable Windows/device Location Services or search a city.");
        });
      }
    }

    return {
      lat: Number(pos.coords.latitude.toFixed(5)),
      lon: Number(pos.coords.longitude.toFixed(5)),
      accuracy: pos.coords.accuracy,
    };
  }

  function resetMapView() {
    if (!state.map) return;
    state.map.flyTo([DEFAULT_VIEW.lat, DEFAULT_VIEW.lon], DEFAULT_VIEW.zoom, { duration: 0.85 });
    closeWeatherCard();
    showToast("Map view reset to global overview.");
  }

  async function toggleFullscreen() {
    const target = el.workspace;
    if (!target) return;

    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      target.classList.remove("is-fullscreen");
      state.isFullscreenFallback = false;
      setTimeout(() => state.map?.invalidateSize(), 180);
      return;
    }

    if (target.requestFullscreen) {
      try {
        await target.requestFullscreen();
        setTimeout(() => state.map?.invalidateSize(), 180);
        return;
      } catch {
        // Fall through to CSS fullscreen fallback.
      }
    }

    state.isFullscreenFallback = !state.isFullscreenFallback;
    target.classList.toggle("is-fullscreen", state.isFullscreenFallback);
    setTimeout(() => state.map?.invalidateSize(), 180);
  }

  // =========================================================================
  // Utilities
  // =========================================================================
  function formatTemp(celsius) {
    if (typeof celsius !== "number" || !Number.isFinite(celsius)) return "--°";
    const value = state.unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
    return `${Math.round(value)}°${state.unit}`;
  }

  function formatWindSpeed(speedMs) {
    if (state.unit === "F") {
      return `${Math.round(speedMs * 2.23694)} mph`;
    }
    return `${Math.round(speedMs * 3.6)} km/h`;
  }

  function normalizeLongitude(lon) {
    return ((((lon + 180) % 360) + 360) % 360) - 180;
  }

  function getWeatherAssetPath(conditionId, iconCode) {
    const isNight = typeof iconCode === "string" && iconCode.endsWith("n");
    const id = Number(conditionId);

    if (id >= 200 && id < 300) return "assets/images/stormy.svg";
    if ((id >= 300 && id < 600) || iconCode.startsWith("09") || iconCode.startsWith("10")) {
      return "assets/images/rainy.svg";
    }
    if (id >= 600 && id < 700) return "assets/images/snowy.svg";
    if (id >= 700 && id < 800) return "assets/images/mist.svg";
    if (id === 800) return isNight ? "assets/images/clear-night.svg" : "assets/images/sunny.svg";
    if (id === 801 || id === 802) return "assets/images/partly-cloudy.svg";
    return "assets/images/cloudy.svg";
  }

  function setLoading(isLoading) {
    el.mapLoading?.classList.toggle("hidden", !isLoading);
  }

  function showToast(message, variant = "info") {
    if (!el.toastContainer || !message) return;
    const toast = document.createElement("div");
    toast.className = `wm-toast ${variant === "error" || variant === "success" ? variant : ""}`.trim();
    toast.textContent = message;
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
