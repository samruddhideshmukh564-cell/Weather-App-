/**
 * WeatherWise – Google Maps City Explorer Controller
 * Powered by Google Maps JavaScript API, Places API (New), Geocoding API,
 * and live meteorological data from OpenWeatherMap / Open-Meteo.
 * Keeps index.html & weather-map.html completely independent and untouched.
 */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "weatherwise_theme",
    unit: "weatherwise_unit",
    recent: "weatherwise_recent",
    owmKey: "weatherwise_api_key",
    owmSessionKey: "weatherwise_active_key"
  };

  const DEFAULT_CITY = {
    name: "Paris",
    country: "France",
    lat: 48.8566,
    lng: 2.3522
  };

  const CATEGORY_CONFIG = {
    tourist_attraction: {
      label: "Tourist attractions",
      includedTypes: ["tourist_attraction", "historical_landmark"],
      rankPreference: "POPULARITY"
    },
    park: {
      label: "Parks",
      includedTypes: ["park"],
      rankPreference: "POPULARITY"
    },
    restaurant: {
      label: "Restaurants",
      includedTypes: ["restaurant", "cafe"],
      rankPreference: "POPULARITY"
    },
    museum: {
      label: "Museums",
      includedTypes: ["museum", "art_gallery"],
      rankPreference: "POPULARITY"
    },
    shopping: {
      label: "Shopping",
      includedTypes: ["shopping_mall", "department_store"],
      rankPreference: "POPULARITY"
    },
    popular: {
      label: "Popular places",
      includedTypes: ["tourist_attraction", "museum", "park", "restaurant", "shopping_mall"],
      rankPreference: "POPULARITY"
    }
  };

  const state = {
    theme: "light",
    unit: "C",
    mapsReady: false,
    mapsLib: null,
    map: null,
    infoWindow: null,
    geocoder: null,
    sessionToken: null,
    cityMarker: null,
    landmarkMarkers: [],
    nearbyMarkers: [],
    selectedCity: null,
    selectedCategory: "tourist_attraction",
    selectedWeather: null,
    suggestions: [],
    suggestIndex: -1,
    suggestTimer: null,
    isFullscreenFallback: false
  };

  const el = {
    unitC: document.getElementById("ceUnitC"),
    unitF: document.getElementById("ceUnitF"),
    keyBtn: document.getElementById("ceKeyBtn"),
    themeToggle: document.getElementById("ceThemeToggle"),
    themeLabel: document.querySelector(".ce-theme-label"),

    searchForm: document.getElementById("ceSearchForm"),
    searchInput: document.getElementById("ceSearchInput"),
    clearBtn: document.getElementById("ceClearBtn"),
    suggestions: document.getElementById("ceSuggestions"),
    locateBtn: document.getElementById("ceLocateBtn"),
    resetBtn: document.getElementById("ceResetBtn"),
    fullscreenBtn: document.getElementById("ceFullscreenBtn"),
    quickChips: document.querySelectorAll(".ce-quick-chip"),

    apiPanel: document.getElementById("ceApiPanel"),
    apiTitle: document.getElementById("ceApiTitle"),
    apiDesc: document.getElementById("ceApiDesc"),
    apiForm: document.getElementById("ceApiForm"),
    apiKeyInput: document.getElementById("ceApiKeyInput"),
    clearKeyBtn: document.getElementById("ceClearKeyBtn"),

    mapStage: document.getElementById("ceMapStage"),
    mapEl: document.getElementById("ceGoogleMap"),
    mapFallback: document.getElementById("ceMapFallback"),
    fallbackHeading: document.getElementById("ceFallbackHeading"),
    fallbackText: document.getElementById("ceFallbackText"),
    retryMapBtn: document.getElementById("ceRetryMapBtn"),
    typeBtns: document.querySelectorAll(".ce-type-btn"),
    zoomInBtn: document.getElementById("ceZoomInBtn"),
    zoomOutBtn: document.getElementById("ceZoomOutBtn"),
    mapLoading: document.getElementById("ceMapLoading"),
    loadingLabel: document.getElementById("ceLoadingLabel"),

    weatherCard: document.getElementById("ceWeatherCard"),
    cityName: document.getElementById("ceCityName"),
    cityCoords: document.getElementById("ceCityCoords"),
    weatherIcon: document.getElementById("ceWeatherIcon"),
    temp: document.getElementById("ceTemp"),
    condition: document.getElementById("ceCondition"),
    feelsLike: document.getElementById("ceFeelsLike"),
    humidity: document.getElementById("ceHumidity"),
    wind: document.getElementById("ceWind"),
    weatherSource: document.getElementById("ceWeatherSource"),

    photosSubtitle: document.getElementById("cePhotosSubtitle"),
    photosCount: document.getElementById("cePhotosCount"),
    photosStatus: document.getElementById("cePhotosStatus"),
    photosGrid: document.getElementById("cePhotosGrid"),

    nearbySubtitle: document.getElementById("ceNearbySubtitle"),
    nearbyCount: document.getElementById("ceNearbyCount"),
    categoryBtns: document.querySelectorAll(".ce-cat-btn"),
    nearbyStatus: document.getElementById("ceNearbyStatus"),
    nearbyGrid: document.getElementById("ceNearbyGrid"),

    toastContainer: document.getElementById("ceToastContainer")
  };

  // =========================================================================
  // Initialization
  // =========================================================================
  async function init() {
    loadPreferences();
    bindEvents();

    const cfg = window.WeatherWiseMapsConfig;
    if (!cfg) {
      showApiError(
        "Configuration File Missing",
        "Could not load js/maps-config.js. Please make sure all City Explorer scripts are present.",
        true
      );
      return;
    }

    cfg.setAuthFailureHook((err) => {
      state.mapsReady = false;
      showApiError("Google Maps Authentication Error", err.message, true);
      showToast(err.message, "error");
    });

    await cfg.tryLoadLocalConfigFile();
    updateClearKeyVisibility();

    const keyInfo = cfg.resolveKey();
    if (!keyInfo.key) {
      showApiSetupPrompt();
      return;
    }

    await bootstrapGoogleMap();
  }

  function loadPreferences() {
    try {
      state.theme = localStorage.getItem(STORAGE_KEYS.theme) === "dark" ? "dark" : "light";
      state.unit = localStorage.getItem(STORAGE_KEYS.unit) === "F" ? "F" : "C";
    } catch {
      state.theme = "light";
      state.unit = "C";
    }
    applyTheme(state.theme, false);
    applyUnitButtons();
  }

  function bindEvents() {
    el.unitC?.addEventListener("click", () => setUnit("C"));
    el.unitF?.addEventListener("click", () => setUnit("F"));
    el.themeToggle?.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark", true);
    });

    el.keyBtn?.addEventListener("click", () => {
      el.apiPanel?.classList.toggle("hidden");
      if (!el.apiPanel?.classList.contains("hidden")) {
        el.apiKeyInput?.focus();
      }
    });

    el.apiForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawKey = (el.apiKeyInput?.value || "").trim();
      try {
        window.WeatherWiseMapsConfig.saveBrowserKey(rawKey);
        el.apiKeyInput.value = "";
        updateClearKeyVisibility();
        el.apiPanel?.classList.add("hidden");
        showToast("Google Maps API key saved. Loading interactive map...");
        await bootstrapGoogleMap();
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    el.clearKeyBtn?.addEventListener("click", () => {
      window.WeatherWiseMapsConfig.clearBrowserKey();
      updateClearKeyVisibility();
      state.mapsReady = false;
      showApiSetupPrompt();
      showToast("Stored browser API key cleared.");
    });

    el.retryMapBtn?.addEventListener("click", () => bootstrapGoogleMap());

    el.searchForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const query = (el.searchInput?.value || "").trim();
      if (!query) {
        showToast("Please enter a city name to search.", "error");
        el.searchInput?.focus();
        return;
      }
      hideSuggestions();
      searchCityByText(query);
    });

    el.searchInput?.addEventListener("input", () => {
      const value = (el.searchInput.value || "").trim();
      el.clearBtn?.classList.toggle("hidden", value.length === 0);
      clearTimeout(state.suggestTimer);
      if (value.length < 2) {
        hideSuggestions();
        return;
      }
      state.suggestTimer = setTimeout(() => fetchAutocompleteSuggestions(value), 260);
    });

    el.searchInput?.addEventListener("keydown", handleSuggestionKeydown);

    el.clearBtn?.addEventListener("click", () => {
      if (el.searchInput) el.searchInput.value = "";
      el.clearBtn.classList.add("hidden");
      hideSuggestions();
      el.searchInput?.focus();
    });

    document.addEventListener("click", (e) => {
      if (!el.searchForm?.contains(e.target)) {
        hideSuggestions();
      }
    });

    el.quickChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const city = chip.dataset.city;
        if (!city) return;
        if (el.searchInput) {
          el.searchInput.value = city;
          el.clearBtn?.classList.remove("hidden");
        }
        hideSuggestions();
        searchCityByText(city);
      });
    });

    el.locateBtn?.addEventListener("click", handleMyLocation);
    el.resetBtn?.addEventListener("click", resetMapView);
    el.fullscreenBtn?.addEventListener("click", toggleFullscreen);

    el.zoomInBtn?.addEventListener("click", () => {
      if (!state.map) return;
      state.map.setZoom((state.map.getZoom() || 3) + 1);
    });

    el.zoomOutBtn?.addEventListener("click", () => {
      if (!state.map) return;
      state.map.setZoom(Math.max(2, (state.map.getZoom() || 3) - 1));
    });

    el.typeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.mapType;
        if (!type || !state.map) return;
        state.map.setMapTypeId(type);
        el.typeBtns.forEach((b) => {
          const active = b.dataset.mapType === type;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", String(active));
        });
      });
    });

    el.categoryBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.dataset.category;
        if (!cat) return;
        state.selectedCategory = cat;
        el.categoryBtns.forEach((b) => {
          const active = b.dataset.category === cat;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        if (state.selectedCity && state.mapsReady) {
          loadNearbyPlaces(state.selectedCity);
        }
      });
    });

    window.addEventListener("offline", () => {
      showToast("Internet connection lost. Google Maps and weather updates require network access.", "error");
    });

    window.addEventListener("online", () => {
      showToast("Back online.");
      if (!state.mapsReady && window.WeatherWiseMapsConfig?.resolveKey().key) {
        bootstrapGoogleMap();
      }
    });
  }

  // =========================================================================
  // Theme & Temperature Units (Synced with WeatherWise Homepage)
  // =========================================================================
  function applyTheme(theme, persist) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    if (el.themeLabel) {
      el.themeLabel.textContent = state.theme === "dark" ? "Light" : "Dark";
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEYS.theme, state.theme);
      } catch {
        // Ignore storage error
      }
    }
  }

  function setUnit(unit) {
    state.unit = unit === "F" ? "F" : "C";
    try {
      localStorage.setItem(STORAGE_KEYS.unit, state.unit);
    } catch {
      // Ignore storage error
    }
    applyUnitButtons();
    if (state.selectedWeather) {
      renderWeatherCard(state.selectedWeather, state.selectedCity);
    }
  }

  function applyUnitButtons() {
    el.unitC?.classList.toggle("active", state.unit === "C");
    el.unitC?.setAttribute("aria-pressed", String(state.unit === "C"));
    el.unitF?.classList.toggle("active", state.unit === "F");
    el.unitF?.setAttribute("aria-pressed", String(state.unit === "F"));
  }

  function updateClearKeyVisibility() {
    const info = window.WeatherWiseMapsConfig?.resolveKey();
    el.clearKeyBtn?.classList.toggle("hidden", info?.source !== "browser-storage");
  }

  // =========================================================================
  // API Setup & Error Handling States
  // =========================================================================
  function showApiSetupPrompt() {
    el.apiPanel?.classList.remove("hidden", "is-error");
    if (el.apiTitle) el.apiTitle.textContent = "Google Maps API Key Required";
    if (el.apiDesc) {
      el.apiDesc.innerHTML =
        'Add your Google Maps Platform key in <code>js/maps-config.local.js</code> (local dev, excluded by <code>.gitignore</code>) or paste a referrer-restricted browser key below to activate the real Google Map, Places API (New), City Photos, and Nearby Attractions.';
    }
    el.mapFallback?.classList.remove("hidden");
    if (el.fallbackHeading) el.fallbackHeading.textContent = "Configure Google Maps API Key";
    if (el.fallbackText) {
      el.fallbackText.textContent =
        "GOOGLE_MAPS_API_KEY is currently set to YOUR_GOOGLE_MAPS_API_KEY. Configure your key above to initialize Google Maps and Places API (New).";
    }
  }

  function showApiError(title, message, keepFallback) {
    el.apiPanel?.classList.remove("hidden");
    el.apiPanel?.classList.add("is-error");
    if (el.apiTitle) el.apiTitle.textContent = title;
    if (el.apiDesc) el.apiDesc.textContent = message;

    if (keepFallback) {
      el.mapFallback?.classList.remove("hidden");
      if (el.fallbackHeading) el.fallbackHeading.textContent = title;
      if (el.fallbackText) el.fallbackText.textContent = message;
    }
  }

  function formatPlacesApiError(err, contextLabel) {
    const msg = String((err && (err.message || err.status || err.code)) || "");
    const upper = msg.toUpperCase();

    if (navigator.onLine === false) {
      return `Offline: cannot load ${contextLabel}. Please restore your internet connection.`;
    }
    if (upper.includes("PERMISSION_DENIED") || upper.includes("API_KEY_SERVICE_BLOCKED") || upper.includes("NOT ACTIVATED")) {
      return `Places API (New) appears disabled or restricted for your key. Enable "Places API (New)" in Google Cloud Console and allow it under API key restrictions.`;
    }
    if (upper.includes("BILLING")) {
      return `Google Cloud billing is required for ${contextLabel}. Please enable a billing account on your Google Cloud project.`;
    }
    if (upper.includes("RESOURCE_EXHAUSTED") || upper.includes("OVER_QUERY_LIMIT") || upper.includes("QUOTA")) {
      return `Google Maps API quota exceeded while loading ${contextLabel}. Please wait or review your Cloud Console quota limits.`;
    }
    if (upper.includes("REQUEST_DENIED") || upper.includes("INVALID")) {
      return `Google Maps request rejected (${msg}). Verify your API key and HTTP referrer restrictions.`;
    }
    return msg || `Unable to load ${contextLabel} right now.`;
  }

  // =========================================================================
  // Bootstrap Google Maps JavaScript API + Libraries
  // =========================================================================
  async function bootstrapGoogleMap() {
    setLoading(true, "Connecting to Google Maps Platform...");
    el.mapFallback?.classList.add("hidden");

    try {
      await window.WeatherWiseMapsConfig.loadGoogleMaps();

      const [mapsLib, placesLib, markerLib, geocodingLib] = await Promise.all([
        google.maps.importLibrary("maps"),
        google.maps.importLibrary("places"),
        google.maps.importLibrary("marker").catch(() => null),
        google.maps.importLibrary("geocoding")
      ]);

      state.mapsLib = { mapsLib, placesLib, markerLib, geocodingLib };
      state.geocoder = new geocodingLib.Geocoder();
      state.infoWindow = new mapsLib.InfoWindow();
      state.sessionToken = new placesLib.AutocompleteSessionToken();

      const initialCity = getInitialCity();
      const mapOptions = {
        center: { lat: initialCity.lat, lng: initialCity.lng },
        zoom: 12,
        mapTypeId: "roadmap",
        disableDefaultUI: true,
        gestureHandling: "greedy",
        clickableIcons: true
      };

      const configuredMapId = window.WeatherWiseMapsConfig.resolveMapId();
      if (configuredMapId) {
        mapOptions.mapId = configuredMapId;
      }

      state.map = new mapsLib.Map(el.mapEl, mapOptions);
      state.mapsReady = true;
      el.apiPanel?.classList.add("hidden");

      // Sync active map type button with active map
      el.typeBtns.forEach((b) => {
        const active = b.dataset.mapType === "roadmap";
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });

      await exploreCity(initialCity, null);
    } catch (err) {
      state.mapsReady = false;
      if (err.code === "API_KEY_MISSING") {
        showApiSetupPrompt();
      } else {
        const diagnostic = formatPlacesApiError(err, "Google Maps");
        showApiError("Google Maps Unavailable", diagnostic, true);
        showToast(diagnostic, "error");
      }
    } finally {
      setLoading(false);
    }
  }

  function getInitialCity() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.recent);
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list) && list.length > 0 && Number.isFinite(Number(list[0].lat)) && Number.isFinite(Number(list[0].lon))) {
        return {
          name: list[0].name || DEFAULT_CITY.name,
          country: list[0].country || "",
          lat: Number(list[0].lat),
          lng: Number(list[0].lon)
        };
      }
    } catch {
      // Ignore storage error
    }
    return { ...DEFAULT_CITY };
  }

  // =========================================================================
  // Places API (New): Worldwide Autocomplete & City Search
  // =========================================================================
  async function fetchAutocompleteSuggestions(input) {
    if (!state.mapsReady || !state.mapsLib?.placesLib?.AutocompleteSuggestion) return;

    try {
      const { AutocompleteSuggestion, AutocompleteSessionToken } = state.mapsLib.placesLib;
      if (!state.sessionToken) state.sessionToken = new AutocompleteSessionToken();

      let response = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input,
        includedPrimaryTypes: ["(cities)"],
        sessionToken: state.sessionToken
      });

      let suggestions = Array.isArray(response?.suggestions) ? response.suggestions : [];
      if (suggestions.length === 0) {
        response = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken: state.sessionToken
        });
        suggestions = Array.isArray(response?.suggestions) ? response.suggestions : [];
      }

      state.suggestions = suggestions.filter((s) => s.placePrediction).slice(0, 6);
      state.suggestIndex = -1;
      renderSuggestions();
    } catch (err) {
      hideSuggestions();
      const errMsg = formatPlacesApiError(err, "Places Autocomplete");
      if (errMsg.toLowerCase().includes("disabled") || errMsg.toLowerCase().includes("quota")) {
        showApiError("Places API (New) Error", errMsg, false);
      }
    }
  }

  function renderSuggestions() {
    if (!el.suggestions) return;
    if (state.suggestions.length === 0) {
      hideSuggestions();
      return;
    }

    el.suggestions.innerHTML = state.suggestions
      .map((s, idx) => {
        const pred = s.placePrediction;
        const mainText = (pred.mainText && pred.mainText.text) || (pred.text && pred.text.text) || "City";
        const subText = (pred.secondaryText && pred.secondaryText.text) || "";
        return `
          <li role="option" aria-selected="false">
            <button type="button" class="ce-suggestion-item" data-index="${idx}">
              <span class="ce-suggestion-main">${escapeHtml(mainText)}</span>
              <span class="ce-suggestion-sub">${escapeHtml(subText)}</span>
            </button>
          </li>
        `;
      })
      .join("");

    el.suggestions.classList.remove("hidden");
    el.searchInput?.setAttribute("aria-expanded", "true");

    el.suggestions.querySelectorAll(".ce-suggestion-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectSuggestion(Number(btn.dataset.index));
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
    el.searchInput?.setAttribute("aria-expanded", "false");
  }

  function handleSuggestionKeydown(event) {
    if (!state.suggestions.length || el.suggestions?.classList.contains("hidden")) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      state.suggestIndex = (state.suggestIndex + 1) % state.suggestions.length;
      highlightSuggestion();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      state.suggestIndex = state.suggestIndex <= 0 ? state.suggestions.length - 1 : state.suggestIndex - 1;
      highlightSuggestion();
    } else if (event.key === "Enter" && state.suggestIndex >= 0) {
      event.preventDefault();
      selectSuggestion(state.suggestIndex);
    } else if (event.key === "Escape") {
      hideSuggestions();
    }
  }

  function highlightSuggestion() {
    const items = el.suggestions?.querySelectorAll(".ce-suggestion-item") || [];
    items.forEach((btn, idx) => {
      const active = idx === state.suggestIndex;
      btn.classList.toggle("active", active);
      btn.closest("li")?.setAttribute("aria-selected", String(active));
    });
  }

  async function selectSuggestion(index) {
    const suggestion = state.suggestions[index];
    if (!suggestion || !suggestion.placePrediction) return;

    hideSuggestions();
    setLoading(true, "Fetching city details & coordinates...");

    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ["displayName", "formattedAddress", "location", "viewport", "addressComponents", "id"]
      });

      const { AutocompleteSessionToken } = state.mapsLib.placesLib;
      state.sessionToken = new AutocompleteSessionToken();

      if (!place.location) {
        throw new Error("Google Places did not return coordinates for that location.");
      }

      const cityMeta = extractCityFromPlace(place);
      if (el.searchInput) {
        el.searchInput.value = [cityMeta.name, cityMeta.country].filter(Boolean).join(", ");
      }
      await exploreCity(cityMeta, place.viewport || null);
    } catch (err) {
      const msg = formatPlacesApiError(err, "city details");
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  async function searchCityByText(query) {
    if (!state.mapsReady) {
      showApiSetupPrompt();
      showToast("Connect a valid Google Maps API key first.", "error");
      return;
    }

    setLoading(true, `Searching Google Places for "${query}"...`);
    try {
      const { Place } = state.mapsLib.placesLib;
      const { places } = await Place.searchByText({
        textQuery: query,
        fields: ["displayName", "formattedAddress", "location", "viewport", "addressComponents", "id"],
        maxResultCount: 1,
        language: "en"
      });

      if (Array.isArray(places) && places.length > 0 && places[0].location) {
        const place = places[0];
        const cityMeta = extractCityFromPlace(place);
        if (el.searchInput) {
          el.searchInput.value = [cityMeta.name, cityMeta.country].filter(Boolean).join(", ");
        }
        await exploreCity(cityMeta, place.viewport || null);
        return;
      }

      // Secondary fallback via Geocoding API
      const geoResult = await geocodeAddress(query);
      if (!geoResult) {
        throw new Error(`No city or location found for "${query}". Try adding the country name.`);
      }
      await exploreCity(geoResult.city, geoResult.viewport || null);
    } catch (err) {
      const msg = formatPlacesApiError(err, `search for "${query}"`);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  function extractCityFromPlace(place) {
    const comps = Array.isArray(place.addressComponents) ? place.addressComponents : [];
    const findType = (type) =>
      comps.find((c) => Array.isArray(c.types) && c.types.includes(type));

    const locality =
      findType("locality")?.longText ||
      findType("postal_town")?.longText ||
      findType("administrative_area_level_2")?.longText ||
      findType("administrative_area_level_1")?.longText ||
      place.displayName ||
      "Selected Location";

    const country = findType("country")?.longText || "";
    const lat = typeof place.location.lat === "function" ? place.location.lat() : Number(place.location.lat);
    const lng = typeof place.location.lng === "function" ? place.location.lng() : Number(place.location.lng);

    return {
      name: locality,
      country,
      displayName: place.displayName || locality,
      formattedAddress: place.formattedAddress || "",
      lat,
      lng
    };
  }

  async function geocodeAddress(address) {
    if (!state.geocoder) return null;
    try {
      const res = await state.geocoder.geocode({ address });
      const first = res?.results?.[0];
      if (!first) return null;
      const comps = first.address_components || [];
      const findComp = (type) => comps.find((c) => c.types?.includes(type));
      const name =
        findComp("locality")?.long_name ||
        findComp("administrative_area_level_2")?.long_name ||
        findComp("administrative_area_level_1")?.long_name ||
        address;
      const country = findComp("country")?.long_name || "";
      return {
        city: {
          name,
          country,
          lat: first.geometry.location.lat(),
          lng: first.geometry.location.lng()
        },
        viewport: first.geometry.viewport || null
      };
    } catch {
      return null;
    }
  }

  // =========================================================================
  // Core City Exploration Orchestrator
  // =========================================================================
  async function exploreCity(cityMeta, viewport) {
    state.selectedCity = cityMeta;
    saveRecentCity(cityMeta);

    // Move Google Map smoothly
    if (state.map) {
      if (viewport) {
        state.map.fitBounds(viewport, { top: 64, right: 48, bottom: 72, left: 48 });
      } else {
        state.map.panTo({ lat: cityMeta.lat, lng: cityMeta.lng });
        state.map.setZoom(12);
      }
    }

    placePrimaryCityMarker(cityMeta);

    await Promise.all([
      loadCityWeather(cityMeta),
      loadCityPhotos(cityMeta),
      loadNearbyPlaces(cityMeta)
    ]);
  }

  function createMapMarker({ position, title, color = "#2563eb", glyphText = "" }) {
    const markerLib = state.mapsLib?.markerLib;
    const mapHasId = Boolean(state.map && state.map.get("mapId"));

    if (mapHasId && markerLib?.AdvancedMarkerElement && markerLib?.PinElement) {
      try {
        const pin = new markerLib.PinElement({
          background: color,
          borderColor: "#ffffff",
          glyphColor: "#ffffff",
          glyph: glyphText || undefined
        });
        return new markerLib.AdvancedMarkerElement({
          map: state.map,
          position,
          title,
          content: pin.element
        });
      } catch {
        // Fallback smoothly to classic google.maps.Marker below
      }
    }

    return new google.maps.Marker({
      map: state.map,
      position,
      title,
      animation: google.maps.Animation?.DROP
    });
  }

  function clearMarkerList(markers) {
    markers.forEach((m) => {
      if (!m) return;
      if (typeof m.setMap === "function") {
        m.setMap(null);
      } else {
        m.map = null;
      }
    });
    markers.length = 0;
  }

  function placePrimaryCityMarker(city) {
    clearMarkerList([state.cityMarker]);
    state.cityMarker = createMapMarker({
      position: { lat: city.lat, lng: city.lng },
      title: [city.name, city.country].filter(Boolean).join(", "),
      color: "#2563eb"
    });

    const openCityWindow = () => {
      if (!state.infoWindow || !state.map) return;
      const title = [city.name, city.country].filter(Boolean).join(", ");
      const tempTxt = state.selectedWeather
        ? formatTemperature(state.selectedWeather.tempC)
        : "Live weather loading...";
      state.infoWindow.setContent(`
        <div class="ce-infowindow">
          <h4>${escapeHtml(title)}</h4>
          <p>${escapeHtml(tempTxt)}${state.selectedWeather ? " · " + escapeHtml(state.selectedWeather.description) : ""}</p>
          <p>${city.lat.toFixed(4)}°, ${city.lng.toFixed(4)}°</p>
        </div>
      `);
      state.infoWindow.open({ anchor: state.cityMarker, map: state.map });
    };

    if (typeof state.cityMarker.addListener === "function") {
      state.cityMarker.addListener("click", openCityWindow);
    }
  }

  // =========================================================================
  // Dynamic City Photos (Places API New)
  // =========================================================================
  async function loadCityPhotos(city) {
    if (!el.photosGrid || !el.photosStatus) return;

    el.photosGrid.innerHTML = "";
    el.photosCount?.classList.add("hidden");
    el.photosStatus.classList.remove("hidden");
    el.photosStatus.textContent = `Fetching landmarks & photographs in ${city.name} via Google Places API (New)...`;
    if (el.photosSubtitle) {
      el.photosSubtitle.textContent = `Top iconic landmarks in ${[city.name, city.country].filter(Boolean).join(", ")}. Click any photo to locate it on the map.`;
    }

    try {
      const { Place } = state.mapsLib.placesLib;
      const locationCenter = { lat: city.lat, lng: city.lng };

      const textRes = await Place.searchByText({
        textQuery: `top famous landmarks and tourist attractions in ${city.name} ${city.country || ""}`.trim(),
        fields: ["id", "displayName", "formattedAddress", "location", "rating", "userRatingCount", "primaryTypeDisplayName", "photos", "googleMapsURI"],
        locationBias: { center: locationCenter, radius: 30000 },
        maxResultCount: 12,
        language: "en"
      });

      let placesWithPhotos = collectPlacesWithPhotos(textRes?.places || [], city);

      if (placesWithPhotos.length < 4 && typeof Place.searchNearby === "function") {
        try {
          const nearRes = await Place.searchNearby({
            locationRestriction: { center: locationCenter, radius: 25000 },
            includedTypes: ["tourist_attraction", "historical_landmark", "museum", "park"],
            maxResultCount: 12,
            fields: ["id", "displayName", "formattedAddress", "location", "rating", "userRatingCount", "primaryTypeDisplayName", "photos", "googleMapsURI"],
            language: "en"
          });
          const seenIds = new Set(placesWithPhotos.map((p) => p.id));
          collectPlacesWithPhotos(nearRes?.places || [], city).forEach((p) => {
            if (!seenIds.has(p.id)) {
              seenIds.add(p.id);
              placesWithPhotos.push(p);
            }
          });
        } catch {
          // Supplemental search is optional
        }
      }

      const selected = placesWithPhotos.slice(0, 6);
      clearMarkerList(state.landmarkMarkers);

      if (selected.length === 0) {
        el.photosStatus.textContent = `No landmark photographs returned by Google Places for ${city.name}. Try nearby categories below or search a major city.`;
        return;
      }

      el.photosStatus.classList.add("hidden");
      if (el.photosCount) {
        el.photosCount.textContent = `${selected.length} photos`;
        el.photosCount.classList.remove("hidden");
      }

      renderCityPhotoCards(selected);
    } catch (err) {
      el.photosStatus.classList.remove("hidden");
      el.photosStatus.textContent = formatPlacesApiError(err, "city photographs");
    }
  }

  function collectPlacesWithPhotos(places, city) {
    return (places || []).filter((place) => {
      if (!place || !Array.isArray(place.photos) || place.photos.length === 0 || !place.location) {
        return false;
      }
      // Keep results geographically tied to the selected city (~75 km max radius)
      const pLat = typeof place.location.lat === "function" ? place.location.lat() : Number(place.location.lat);
      const pLng = typeof place.location.lng === "function" ? place.location.lng() : Number(place.location.lng);
      return haversineKm(city.lat, city.lng, pLat, pLng) <= 75;
    });
  }

  function renderCityPhotoCards(places) {
    const fragment = document.createDocumentFragment();

    places.forEach((place) => {
      const photo = place.photos[0];
      const photoUri = typeof photo.getURI === "function" ? photo.getURI({ maxWidth: 800, maxHeight: 540 }) : "";
      if (!photoUri) return;

      const card = document.createElement("article");
      card.className = "ce-photo-card";
      card.tabIndex = 0;

      const typeLabel = place.primaryTypeDisplayName || "Landmark";
      const ratingText = Number.isFinite(place.rating) ? `★ ${place.rating.toFixed(1)}` : "";
      const metaLine = [typeLabel, ratingText].filter(Boolean).join(" · ");

      const attrHtml = buildAttributionHtml(photo.authorAttributions);

      card.innerHTML = `
        <div class="ce-photo-media">
          <img src="${escapeHtml(photoUri)}" alt="${escapeHtml(place.displayName || "Landmark photo")}" class="ce-photo-img" loading="lazy" decoding="async" />
        </div>
        <div class="ce-photo-body">
          <h3 class="ce-photo-title">${escapeHtml(place.displayName || "City Landmark")}</h3>
          <p class="ce-photo-meta">${escapeHtml(metaLine)}</p>
          <p class="ce-photo-attr">${attrHtml}</p>
        </div>
      `;

      const mediaBox = card.querySelector(".ce-photo-media");
      const img = card.querySelector(".ce-photo-img");
      img.addEventListener("load", () => mediaBox.classList.add("is-loaded"));
      img.addEventListener("error", () => {
        mediaBox.classList.add("is-loaded");
        mediaBox.innerHTML = `<div class="ce-section-status">Photo unavailable</div>`;
      });

      const pos = {
        lat: typeof place.location.lat === "function" ? place.location.lat() : Number(place.location.lat),
        lng: typeof place.location.lng === "function" ? place.location.lng() : Number(place.location.lng)
      };

      const marker = createMapMarker({
        position: pos,
        title: place.displayName || "Landmark",
        color: "#f59e0b"
      });
      state.landmarkMarkers.push(marker);

      const focusPlace = () => {
        focusMapOnPlace(pos, marker, place);
      };

      if (typeof marker.addListener === "function") {
        marker.addListener("click", focusPlace);
      }

      card.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        focusPlace();
        el.mapStage?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          focusPlace();
        }
      });

      fragment.appendChild(card);
    });

    el.photosGrid.innerHTML = "";
    el.photosGrid.appendChild(fragment);
  }

  function buildAttributionHtml(attributions) {
    if (!Array.isArray(attributions) || attributions.length === 0) {
      return "Photo via Google Places";
    }
    const first = attributions[0];
    const authorName = escapeHtml(first.displayName || "Google Contributor");
    if (first.uri) {
      return `Photo by <a href="${escapeHtml(first.uri)}" target="_blank" rel="noopener noreferrer">${authorName}</a>`;
    }
    return `Photo by ${authorName}`;
  }

  // =========================================================================
  // Nearby Places & Filter Categories (Places API New)
  // =========================================================================
  async function loadNearbyPlaces(city) {
    if (!el.nearbyGrid || !el.nearbyStatus) return;

    const cfg = CATEGORY_CONFIG[state.selectedCategory] || CATEGORY_CONFIG.tourist_attraction;
    el.nearbyGrid.innerHTML = "";
    el.nearbyCount?.classList.add("hidden");
    el.nearbyStatus.classList.remove("hidden");
    el.nearbyStatus.textContent = `Loading ${cfg.label.toLowerCase()} near ${city.name}...`;
    if (el.nearbySubtitle) {
      el.nearbySubtitle.textContent = `Showing ${cfg.label.toLowerCase()} around ${[city.name, city.country].filter(Boolean).join(", ")}. Click any card to center the map.`;
    }

    try {
      const { Place, SearchNearbyRankPreference } = state.mapsLib.placesLib;
      const fields = [
        "id",
        "displayName",
        "formattedAddress",
        "location",
        "rating",
        "userRatingCount",
        "primaryTypeDisplayName",
        "photos",
        "googleMapsURI"
      ];

      let places = [];
      if (typeof Place.searchNearby === "function") {
        const nearbyReq = {
          locationRestriction: { center: { lat: city.lat, lng: city.lng }, radius: 12000 },
          includedTypes: cfg.includedTypes,
          maxResultCount: 9,
          fields,
          language: "en"
        };
        if (SearchNearbyRankPreference && cfg.rankPreference === "POPULARITY") {
          nearbyReq.rankPreference = SearchNearbyRankPreference.POPULARITY;
        }
        const nearRes = await Place.searchNearby(nearbyReq);
        places = Array.isArray(nearRes?.places) ? nearRes.places : [];
      }

      if (places.length === 0) {
        const textRes = await Place.searchByText({
          textQuery: `${cfg.label} in ${city.name} ${city.country || ""}`.trim(),
          locationBias: { center: { lat: city.lat, lng: city.lng }, radius: 15000 },
          maxResultCount: 9,
          fields,
          language: "en"
        });
        places = Array.isArray(textRes?.places) ? textRes.places : [];
      }

      clearMarkerList(state.nearbyMarkers);

      if (places.length === 0) {
        el.nearbyStatus.textContent = `No ${cfg.label.toLowerCase()} found near ${city.name}. Try another filter or city.`;
        return;
      }

      el.nearbyStatus.classList.add("hidden");
      if (el.nearbyCount) {
        el.nearbyCount.textContent = `${places.length} places`;
        el.nearbyCount.classList.remove("hidden");
      }

      renderNearbyCards(places);
    } catch (err) {
      clearMarkerList(state.nearbyMarkers);
      el.nearbyStatus.classList.remove("hidden");
      el.nearbyStatus.textContent = formatPlacesApiError(err, cfg.label.toLowerCase());
    }
  }

  function renderNearbyCards(places) {
    const fragment = document.createDocumentFragment();
    const cardsList = [];

    places.forEach((place, index) => {
      if (!place.location) return;
      const pos = {
        lat: typeof place.location.lat === "function" ? place.location.lat() : Number(place.location.lat),
        lng: typeof place.location.lng === "function" ? place.location.lng() : Number(place.location.lng)
      };

      const photo = Array.isArray(place.photos) && place.photos[0] ? place.photos[0] : null;
      const thumbUri = photo && typeof photo.getURI === "function" ? photo.getURI({ maxWidth: 260, maxHeight: 260 }) : "";
      const typeLabel = place.primaryTypeDisplayName || "Place";
      const ratingHtml = Number.isFinite(place.rating)
        ? `★ ${place.rating.toFixed(1)}${place.userRatingCount ? ` (${place.userRatingCount.toLocaleString()})` : ""}`
        : "Rating unavailable";

      const card = document.createElement("article");
      card.className = "ce-place-card";
      card.tabIndex = 0;
      cardsList.push(card);

      const thumbHtml = thumbUri
        ? `<img src="${escapeHtml(thumbUri)}" alt="${escapeHtml(place.displayName || "Place")}" class="ce-place-thumb" loading="lazy" />`
        : `<div class="ce-place-thumb-placeholder" aria-hidden="true">${escapeHtml((place.displayName || "P").slice(0, 1).toUpperCase())}</div>`;

      const mapsLinkHtml = place.googleMapsURI
        ? `<a href="${escapeHtml(place.googleMapsURI)}" class="ce-place-ext" target="_blank" rel="noopener noreferrer">Open in Maps</a>`
        : "";

      card.innerHTML = `
        ${thumbHtml}
        <div class="ce-place-info">
          <span class="ce-place-type">${escapeHtml(typeLabel)}</span>
          <h3 class="ce-place-name">${escapeHtml(place.displayName || "Place")}</h3>
          <span class="ce-place-rating">${escapeHtml(ratingHtml)}</span>
          <p class="ce-place-address">${escapeHtml(place.formattedAddress || "")}</p>
          <div class="ce-place-actions">
            <span class="ce-place-focus">Focus on Map</span>
            ${mapsLinkHtml}
          </div>
        </div>
      `;

      const marker = createMapMarker({
        position: pos,
        title: place.displayName || "Place",
        color: "#0ea5e9",
        glyphText: String(index + 1)
      });
      state.nearbyMarkers.push(marker);

      const activateCardAndMarker = () => {
        cardsList.forEach((c) => c.classList.remove("is-selected"));
        card.classList.add("is-selected");
        focusMapOnPlace(pos, marker, place);
      };

      if (typeof marker.addListener === "function") {
        marker.addListener("click", activateCardAndMarker);
      }

      card.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        activateCardAndMarker();
        el.mapStage?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activateCardAndMarker();
        }
      });

      fragment.appendChild(card);
    });

    el.nearbyGrid.innerHTML = "";
    el.nearbyGrid.appendChild(fragment);
  }

  function focusMapOnPlace(pos, marker, place) {
    if (!state.map) return;
    state.map.panTo(pos);
    if ((state.map.getZoom() || 0) < 14) {
      state.map.setZoom(15);
    }
    if (state.infoWindow) {
      const rating = Number.isFinite(place.rating) ? `★ ${place.rating.toFixed(1)}` : "";
      const sub = [place.primaryTypeDisplayName, rating].filter(Boolean).join(" · ");
      const link = place.googleMapsURI
        ? `<p><a href="${escapeHtml(place.googleMapsURI)}" target="_blank" rel="noopener noreferrer">View on Google Maps ↗</a></p>`
        : "";
      state.infoWindow.setContent(`
        <div class="ce-infowindow">
          <h4>${escapeHtml(place.displayName || "Location")}</h4>
          ${sub ? `<p>${escapeHtml(sub)}</p>` : ""}
          ${place.formattedAddress ? `<p>${escapeHtml(place.formattedAddress)}</p>` : ""}
          ${link}
        </div>
      `);
      state.infoWindow.open({ anchor: marker, map: state.map });
    }
  }

  // =========================================================================
  // Live Weather Integration (Reuses OWM Key or Open-Meteo Live Weather)
  // =========================================================================
  function getStoredOwmKey() {
    try {
      const local = (localStorage.getItem(STORAGE_KEYS.owmKey) || "").trim();
      if (local) return local;
      const sess = (sessionStorage.getItem(STORAGE_KEYS.owmSessionKey) || "").trim();
      if (sess) return sess;
    } catch {
      // Ignore
    }
    return "";
  }

  async function loadCityWeather(city) {
    const owmKey = getStoredOwmKey();

    try {
      if (owmKey) {
        const owmUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${encodeURIComponent(city.lat)}&lon=${encodeURIComponent(city.lng)}&units=metric&appid=${encodeURIComponent(owmKey)}`;
        const res = await fetch(owmUrl);
        if (res.ok) {
          const data = await res.json();
          const w = (data.weather && data.weather[0]) || { id: 800, description: "clear sky", icon: "01d" };
          state.selectedWeather = {
            tempC: data.main.temp,
            feelsC: data.main.feels_like,
            humidity: data.main.humidity,
            windKmh: (data.wind?.speed || 0) * 3.6,
            description: w.description || "Clear",
            iconPath: mapWeatherIconByOwm(w.id, w.icon),
            source: "OpenWeatherMap"
          };
          renderWeatherCard(state.selectedWeather, city);
          return;
        }
      }

      // Live Open-Meteo fallback so weather always displays real data worldwide
      const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(city.lat)}&longitude=${encodeURIComponent(city.lng)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&timezone=auto`;
      const omRes = await fetch(omUrl);
      if (!omRes.ok) throw new Error("Weather forecast endpoint returned an error.");
      const omData = await omRes.json();
      const cur = omData.current;
      if (!cur) throw new Error("Live current weather unavailable.");

      const mapped = mapWmoCode(cur.weather_code, Boolean(cur.is_day));
      state.selectedWeather = {
        tempC: cur.temperature_2m,
        feelsC: cur.apparent_temperature,
        humidity: cur.relative_humidity_2m,
        windKmh: cur.wind_speed_10m,
        description: mapped.label,
        iconPath: mapped.iconPath,
        source: "Open-Meteo"
      };
      renderWeatherCard(state.selectedWeather, city);
    } catch {
      el.weatherCard?.classList.add("hidden");
      showToast("Unable to fetch live weather for this location right now.", "error");
    }
  }

  function renderWeatherCard(weather, city) {
    if (!weather || !city || !el.weatherCard) return;
    el.weatherCard.classList.remove("hidden");

    if (el.cityName) el.cityName.textContent = [city.name, city.country].filter(Boolean).join(", ");
    if (el.cityCoords) el.cityCoords.textContent = `${city.lat.toFixed(4)}°, ${city.lng.toFixed(4)}°`;
    if (el.weatherIcon) {
      el.weatherIcon.src = weather.iconPath;
      el.weatherIcon.alt = weather.description;
    }
    if (el.temp) el.temp.textContent = formatTemperature(weather.tempC);
    if (el.condition) el.condition.textContent = weather.description;
    if (el.feelsLike) el.feelsLike.textContent = formatTemperature(weather.feelsC);
    if (el.humidity) el.humidity.textContent = `${Math.round(weather.humidity)}%`;
    if (el.wind) {
      el.wind.textContent =
        state.unit === "F"
          ? `${(weather.windKmh * 0.621371).toFixed(1)} mph`
          : `${weather.windKmh.toFixed(1)} km/h`;
    }
    if (el.weatherSource) el.weatherSource.textContent = weather.source;
  }

  function formatTemperature(tempC) {
    const val = state.unit === "F" ? (tempC * 9) / 5 + 32 : tempC;
    return `${Math.round(val)}°${state.unit}`;
  }

  function mapWeatherIconByOwm(id, iconCode) {
    const isNight = String(iconCode || "").endsWith("n");
    if (id >= 200 && id < 300) return "assets/images/stormy.svg";
    if (id >= 300 && id < 600) return "assets/images/rainy.svg";
    if (id >= 600 && id < 700) return "assets/images/snowy.svg";
    if (id >= 700 && id < 800) return "assets/images/mist.svg";
    if (id === 800) return isNight ? "assets/images/clear-night.svg" : "assets/images/sunny.svg";
    if (id === 801 || id === 802) return "assets/images/partly-cloudy.svg";
    return "assets/images/cloudy.svg";
  }

  function mapWmoCode(code, isDay) {
    const c = Number(code);
    if (c === 0) return { label: "Clear Sky", iconPath: isDay ? "assets/images/sunny.svg" : "assets/images/clear-night.svg" };
    if (c === 1 || c === 2) return { label: "Partly Cloudy", iconPath: "assets/images/partly-cloudy.svg" };
    if (c === 3) return { label: "Overcast Clouds", iconPath: "assets/images/cloudy.svg" };
    if (c === 45 || c === 48) return { label: "Fog & Mist", iconPath: "assets/images/mist.svg" };
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { label: "Rain Showers", iconPath: "assets/images/rainy.svg" };
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { label: "Snowy", iconPath: "assets/images/snowy.svg" };
    if (c >= 95) return { label: "Thunderstorm", iconPath: "assets/images/stormy.svg" };
    return { label: "Partly Cloudy", iconPath: "assets/images/partly-cloudy.svg" };
  }

  // =========================================================================
  // Browser Geolocation & Google Geocoding
  // =========================================================================
  function handleMyLocation() {
    if (!state.mapsReady) {
      showApiSetupPrompt();
      showToast("Connect Google Maps first before centering on your location.", "error");
      return;
    }

    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser.", "error");
      return;
    }

    setLoading(true, "Requesting accurate browser location...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let resolvedCity = {
          name: "My Current Location",
          country: "",
          lat,
          lng
        };

        try {
          if (state.geocoder) {
            const geoRes = await state.geocoder.geocode({ location: { lat, lng } });
            const best = geoRes?.results?.[0];
            if (best) {
              const comps = best.address_components || [];
              const findComp = (t) => comps.find((c) => c.types?.includes(t));
              const locality =
                findComp("sublocality_level_1")?.long_name ||
                findComp("locality")?.long_name ||
                findComp("administrative_area_level_2")?.long_name ||
                findComp("administrative_area_level_1")?.long_name ||
                "Current Location";
              const country = findComp("country")?.long_name || "";
              resolvedCity = { name: locality, country, lat, lng };
            }
          }
        } catch {
          // Keep coordinate fallback cleanly
        }

        if (el.searchInput) {
          el.searchInput.value = [resolvedCity.name, resolvedCity.country].filter(Boolean).join(", ");
          el.clearBtn?.classList.remove("hidden");
        }
        await exploreCity(resolvedCity, null);
        setLoading(false);
        showToast(`Centered on ${resolvedCity.name}`);
      },
      (err) => {
        setLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          showToast("Location permission denied. Allow location access in your browser settings or search a city manually.", "error");
        } else if (err.code === err.TIMEOUT) {
          showToast("Location request timed out. Please try again or search a city.", "error");
        } else {
          showToast("Unable to determine your location right now.", "error");
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  function resetMapView() {
    if (!state.map) return;
    if (state.selectedCity) {
      state.map.panTo({ lat: state.selectedCity.lat, lng: state.selectedCity.lng });
      state.map.setZoom(12);
    } else {
      state.map.panTo({ lat: 20, lng: 10 });
      state.map.setZoom(3);
    }
  }

  function toggleFullscreen() {
    if (!el.mapStage) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    if (!state.isFullscreenFallback && el.mapStage.requestFullscreen) {
      el.mapStage.requestFullscreen().catch(() => {
        state.isFullscreenFallback = true;
        el.mapStage.classList.add("is-fullscreen");
      });
    } else {
      state.isFullscreenFallback = !state.isFullscreenFallback;
      el.mapStage.classList.toggle("is-fullscreen", state.isFullscreenFallback);
    }
  }

  // =========================================================================
  // Utilities
  // =========================================================================
  function setLoading(isLoading, label = "Loading...") {
    if (el.loadingLabel) el.loadingLabel.textContent = label;
    el.mapLoading?.classList.toggle("hidden", !isLoading);
  }

  function saveRecentCity(city) {
    if (!city || !city.name) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.recent);
      const list = raw ? JSON.parse(raw) : [];
      const clean = Array.isArray(list) ? list : [];
      const next = [
        { name: city.name, country: city.country || "", lat: city.lat, lon: city.lng },
        ...clean.filter((item) => String(item.name).toLowerCase() !== String(city.name).toLowerCase())
      ].slice(0, 6);
      localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message, type = "info") {
    if (!el.toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `ce-toast ${type === "error" ? "is-error" : ""}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
