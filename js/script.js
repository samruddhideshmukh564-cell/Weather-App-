/* ==========================================================================
   WeatherWise – Smart Weather Forecast
   Vanilla JavaScript Application Logic, APIs, Analytics, Map & Interactions
   ========================================================================== */

(() => {
  "use strict";

  /**
   * ------------------------------------------------------------------------
   * API CONFIGURATION
   * Replace "YOUR_OPENWEATHERMAP_API_KEY" with your OpenWeatherMap API key.
   * Get a free key at: https://openweathermap.org/api
   * ------------------------------------------------------------------------
   */
  const OPENWEATHER_API_KEY = "5ff959da58bc9af475bb72c8e3c382c0";

  const API_ENDPOINTS = {
    GEO_DIRECT: "https://api.openweathermap.org/geo/1.0/direct",
    GEO_REVERSE: "https://api.openweathermap.org/geo/1.0/reverse",
    CURRENT: "https://api.openweathermap.org/data/2.5/weather",
    SEVEN_DAY: "https://api.open-meteo.com/v1/forecast",
    AIR_QUALITY: "https://air-quality-api.open-meteo.com/v1/air-quality"
  };

  const STORAGE_KEYS = {
    THEME: "weatherwise_theme",
    UNIT: "weatherwise_unit",
    FAVORITES: "weatherwise_favorites",
    RECENT: "weatherwise_recent",
    API_KEY: "weatherwise_api_key",
    WELCOME_SESSION: "weatherwise_welcomed",
    PINNED_GEO: "weatherwise_pinned_geo"
  };

  const MAX_RECENT_CITIES = 6;
  const MAX_FAVORITE_CITIES = 10;

  // Application State
  const state = {
    unit: localStorage.getItem(STORAGE_KEYS.UNIT) === "F" ? "F" : "C",
    theme: localStorage.getItem(STORAGE_KEYS.THEME) === "dark" ? "dark" : "light",
    favorites: loadStoredList(STORAGE_KEYS.FAVORITES),
    recent: loadStoredList(STORAGE_KEYS.RECENT),
    favoritePreviews: new Map(),
    currentWeather: null,
    hourlyForecast: [],
    sevenDayForecast: [],
    selectedSevenDayIndex: 0,
    yesterdayWeather: null,
    uvIndexNow: null,
    airQuality: null,
    activeChartMetric: "temperature",
    weatherChartInstance: null,
    mapLayer: "temp_new",
    mapZoom: 7,
    resolvedLocation: null,
    lastRequest: null,
    clockTimerId: null,
    suggestTimerId: null,
    suggestToken: 0,
    suggestions: [],
    highlightedSuggestion: -1
  };

  // DOM Element References
  const el = {
    html: document.documentElement,
    body: document.body,
    introWelcome: document.getElementById("introWelcome"),
    appShell: document.getElementById("appShell"),
    visitWebsiteBtn: document.getElementById("visitWebsiteBtn"),
    themeToggle: document.getElementById("themeToggle"),
    themeLabel: document.querySelector(".theme-label"),
    navToggle: document.getElementById("navToggle"),
    navMenu: document.getElementById("navMenu"),
    navLinks: document.querySelectorAll(".nav-link"),
    favoritesShortcutBtn: document.getElementById("favoritesShortcutBtn"),
    favoritesCountBadge: document.getElementById("favoritesCountBadge"),
    offlineBanner: document.getElementById("offlineBanner"),

    searchForm: document.getElementById("searchForm"),
    cityInput: document.getElementById("cityInput"),
    clearInputBtn: document.getElementById("clearInputBtn"),
    searchSuggestions: document.getElementById("searchSuggestions"),
    searchBtn: document.getElementById("searchBtn"),
    geoBtn: document.getElementById("geoBtn"),
    unitC: document.getElementById("unitC"),
    unitF: document.getElementById("unitF"),

    savedLists: document.getElementById("savedLists"),
    recentBlock: document.getElementById("recentBlock"),
    recentList: document.getElementById("recentList"),
    clearRecentBtn: document.getElementById("clearRecentBtn"),

    apiKeyNotice: document.getElementById("apiKeyNotice"),
    apiKeyForm: document.getElementById("apiKeyForm"),
    apiKeyInput: document.getElementById("apiKeyInput"),

    loadingState: document.getElementById("loadingState"),
    errorState: document.getElementById("errorState"),
    errorTitle: document.getElementById("errorTitle"),
    errorMessage: document.getElementById("errorMessage"),
    retryBtn: document.getElementById("retryBtn"),
    welcomeState: document.getElementById("welcomeState"),

    weatherDashboard: document.getElementById("weatherDashboard"),
    cityName: document.getElementById("cityName"),
    cityLocalTime: document.getElementById("cityLocalTime"),
    geoNetworkHint: document.getElementById("geoNetworkHint"),
    pinHomeBtn: document.getElementById("pinHomeBtn"),
    pinHomeBtnText: document.querySelector(".pin-home-btn-text"),
    favoriteBtn: document.getElementById("favoriteBtn"),
    favoriteBtnText: document.querySelector(".favorite-btn-text"),
    currentTemp: document.getElementById("currentTemp"),
    weatherCondition: document.getElementById("weatherCondition"),
    weatherDescription: document.getElementById("weatherDescription"),
    heroFeelsLike: document.getElementById("heroFeelsLike"),
    heroTempMinMax: document.getElementById("heroTempMinMax"),
    currentIcon: document.getElementById("currentIcon"),
    weatherTip: document.getElementById("weatherTip"),
    toggleHeroDetailsBtn: document.getElementById("toggleHeroDetailsBtn"),
    heroExtraDetails: document.getElementById("heroExtraDetails"),
    extraClouds: document.getElementById("extraClouds"),
    extraGust: document.getElementById("extraGust"),
    extraCoords: document.getElementById("extraCoords"),

    favoritesSection: document.getElementById("favoritesSection"),
    favoritesEmpty: document.getElementById("favoritesEmpty"),
    favoritesGrid: document.getElementById("favoritesGrid"),

    hourlyPrevBtn: document.getElementById("hourlyPrevBtn"),
    hourlyNextBtn: document.getElementById("hourlyNextBtn"),
    hourlyPlaceholder: document.getElementById("hourlyPlaceholder"),
    hourlyLoading: document.getElementById("hourlyLoading"),
    hourlyError: document.getElementById("hourlyError"),
    hourlyErrorMsg: document.getElementById("hourlyErrorMsg"),
    hourlyContent: document.getElementById("hourlyContent"),
    hourlyGrid: document.getElementById("hourlyGrid"),

    sevenDayRangeBadge: document.getElementById("sevenDayRangeBadge"),
    sevenDayPlaceholder: document.getElementById("sevenDayPlaceholder"),
    sevenDayLoading: document.getElementById("sevenDayLoading"),
    sevenDayError: document.getElementById("sevenDayError"),
    sevenDayErrorMsg: document.getElementById("sevenDayErrorMsg"),
    sevenDayRetryBtn: document.getElementById("sevenDayRetryBtn"),
    sevenDayContent: document.getElementById("sevenDayContent"),
    sevenDayGrid: document.getElementById("sevenDayGrid"),
    sevenDayDetailPanel: document.getElementById("sevenDayDetailPanel"),
    detailIcon: document.getElementById("detailIcon"),
    detailDayTitle: document.getElementById("detailDayTitle"),
    detailTodayBadge: document.getElementById("detailTodayBadge"),
    detailCondition: document.getElementById("detailCondition"),
    detailHighLow: document.getElementById("detailHighLow"),
    detailFeelsLike: document.getElementById("detailFeelsLike"),
    detailRainChance: document.getElementById("detailRainChance"),
    detailRainAmount: document.getElementById("detailRainAmount"),
    detailWindMax: document.getElementById("detailWindMax"),
    detailUvMax: document.getElementById("detailUvMax"),
    detailSunTimes: document.getElementById("detailSunTimes"),

    chartTabs: document.getElementById("chartTabs"),
    analyticsPlaceholder: document.getElementById("analyticsPlaceholder"),
    analyticsCard: document.getElementById("analyticsCard"),
    analyticsSummaryTitle: document.getElementById("analyticsSummaryTitle"),
    analyticsStatNow: document.getElementById("analyticsStatNow"),
    analyticsStatAvg: document.getElementById("analyticsStatAvg"),
    analyticsStatPeak: document.getElementById("analyticsStatPeak"),
    weatherChart: document.getElementById("weatherChart"),
    analyticsUnavailableMsg: document.getElementById("analyticsUnavailableMsg"),

    smartInsights: document.getElementById("smartInsights"),
    smartPlaceholder: document.getElementById("smartPlaceholder"),
    smartGrid: document.getElementById("smartGrid"),
    aqiBadge: document.getElementById("aqiBadge"),
    aqiGaugeCircle: document.getElementById("aqiGaugeCircle"),
    aqiValue: document.getElementById("aqiValue"),
    aqiCategory: document.getElementById("aqiCategory"),
    pm25Value: document.getElementById("pm25Value"),
    pm10Value: document.getElementById("pm10Value"),
    aqiAdvice: document.getElementById("aqiAdvice"),
    daylightDuration: document.getElementById("daylightDuration"),
    sunArcProgress: document.getElementById("sunArcProgress"),
    swiSunIndicator: document.getElementById("swiSunIndicator"),
    sunArcDot: document.getElementById("sunArcDot"),
    swiSkyStopTop: document.getElementById("swiSkyStopTop"),
    swiSkyStopMid: document.getElementById("swiSkyStopMid"),
    swiSkyStopBot: document.getElementById("swiSkyStopBot"),
    swiNightStars: document.getElementById("swiNightStars"),
    sunPathRise: document.getElementById("sunPathRise"),
    swiSunLocalTime: document.getElementById("swiSunLocalTime"),
    sunPathSet: document.getElementById("sunPathSet"),
    sunPhaseLabel: document.getElementById("sunPhaseLabel"),
    swiRiseSummary: document.getElementById("swiRiseSummary"),
    swiDaylightMetric: document.getElementById("swiDaylightMetric"),
    swiSetSummary: document.getElementById("swiSetSummary"),
    yesterdayBadge: document.getElementById("yesterdayBadge"),
    swiCompareChip: document.getElementById("swiCompareChip"),
    yesterdayComparison: document.getElementById("yesterdayComparison"),
    insightTipsList: document.getElementById("insightTipsList"),

    mapLayerTabs: document.getElementById("mapLayerTabs"),
    mapCityLabel: document.getElementById("mapCityLabel"),
    mapZoomOutBtn: document.getElementById("mapZoomOutBtn"),
    mapZoomInBtn: document.getElementById("mapZoomInBtn"),
    mapCenterBtn: document.getElementById("mapCenterBtn"),
    mapTileGrid: document.getElementById("mapTileGrid"),
    mapPin: document.getElementById("mapPin"),
    mapPinLabel: document.getElementById("mapPinLabel"),
    mapEmptyOverlay: document.getElementById("mapEmptyOverlay"),

    toastContainer: document.getElementById("toastContainer"),
    backToTopBtn: document.getElementById("backToTopBtn")
  };

  /* ========================================================================
     Initialization & First-Time Welcome Overlay
     ======================================================================== */
  function init() {
    applyTheme(state.theme);
    initIntroWelcome();
    applyUnitButtons();
    updateOnlineStatus();
    renderRecentList();
    renderFavoritePreviewCards();
    hydrateFavoritePreviews();
    bindEvents();

    const apiKey = getApiKey();
    if (!apiKey) {
      el.apiKeyNotice.classList.remove("hidden");
      showViewState("welcome");
      return;
    }

    try {
      sessionStorage.setItem("weatherwise_active_key", apiKey);
    } catch {
      // Ignore storage errors
    }

    if (state.recent.length > 0) {
      const latest = state.recent[0];
      const hasStaleMicroLabel = /housing society|co-?operative|\bchs\b/i.test(latest.name || "");
      fetchWeatherByCoords(
        latest.lat,
        latest.lon,
        hasStaleMicroLabel
          ? null
          : {
              name: latest.name,
              country: latest.country
            }
      );
    } else if (loadPinnedGeo()) {
      const pinned = loadPinnedGeo();
      fetchWeatherByCoords(pinned.lat, pinned.lon, {
        name: pinned.name,
        country: pinned.country,
        state: pinned.state || ""
      });
    } else if (navigator.permissions && typeof navigator.permissions.query === "function") {
      showViewState("welcome");
      navigator.permissions.query({ name: "geolocation" }).then((status) => {
        if (status && status.state === "granted") {
          handleGeolocation();
        }
      }).catch(() => {});
    } else {
      showViewState("welcome");
    }
  }

  function initIntroWelcome() {
    if (!el.introWelcome || !el.appShell || !el.visitWebsiteBtn) return;

    if (isWelcomeSeen()) {
      el.introWelcome.classList.add("hidden");
      el.appShell.classList.remove("intro-hidden");
      el.body.classList.remove("intro-open");
      return;
    }

    el.body.classList.add("intro-open");
    el.appShell.classList.add("intro-hidden");
    el.introWelcome.classList.remove("hidden");
    el.visitWebsiteBtn.addEventListener("click", dismissIntroWelcome, { once: true });
  }

  function dismissIntroWelcome() {
    markWelcomeSeen();
    el.visitWebsiteBtn.classList.add("is-clicked");

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const revealDelay = prefersReducedMotion ? 10 : 120;
    const hideDelay = prefersReducedMotion ? 20 : 460;

    setTimeout(() => {
      el.introWelcome.classList.add("is-exiting");
      el.body.classList.remove("intro-open");
      el.appShell.classList.remove("intro-hidden");
      el.appShell.classList.add("is-entering");

      setTimeout(() => {
        el.introWelcome.classList.add("hidden");
        el.introWelcome.classList.remove("is-exiting");
        el.visitWebsiteBtn.classList.remove("is-clicked");
      }, hideDelay);
    }, revealDelay);
  }

  function isWelcomeSeen() {
    try {
      return sessionStorage.getItem(STORAGE_KEYS.WELCOME_SESSION) === "1";
    } catch {
      return false;
    }
  }

  function markWelcomeSeen() {
    try {
      sessionStorage.setItem(STORAGE_KEYS.WELCOME_SESSION, "1");
    } catch {
      // Ignore storage restriction errors gracefully
    }
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */
  function bindEvents() {
    el.themeToggle.addEventListener("click", () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      if (state.hourlyForecast.length > 0) {
        renderWeatherChart();
      }
      if (state.currentWeather && state.sevenDayForecast.length > 0) {
        renderSunPathCard(state.currentWeather);
      }
    });

    el.navToggle.addEventListener("click", () => {
      const isExpanded = el.navToggle.getAttribute("aria-expanded") === "true";
      setMobileNav(!isExpanded);
    });

    el.navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        setActiveNavLink(link.getAttribute("data-section"));
        setMobileNav(false);
      });
    });

    if (el.favoritesShortcutBtn) {
      el.favoritesShortcutBtn.addEventListener("click", () => {
        if (state.favorites.length === 0) {
          showToast("No favorite cities saved yet. Search a city and tap Save to pin it here.");
          el.cityInput?.focus();
          return;
        }
        if (el.favoritesSection && typeof el.favoritesSection.scrollIntoView === "function") {
          el.favoritesSection.scrollIntoView({ behavior: "smooth" });
        }
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setMobileNav(false);
        hideSuggestions();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        el.searchSuggestions &&
        !el.searchSuggestions.contains(event.target) &&
        event.target !== el.cityInput
      ) {
        hideSuggestions();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 900) {
        setMobileNav(false);
      }
    });

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);

    if (el.backToTopBtn) {
      el.backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // Search form submission
    el.searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (state.highlightedSuggestion >= 0 && state.suggestions[state.highlightedSuggestion]) {
        selectSuggestion(state.suggestions[state.highlightedSuggestion]);
        return;
      }
      const query = el.cityInput.value.trim();
      hideSuggestions();
      if (!query) {
        showError("Enter a City Name", "Please type a city name (for example: London, Tokyo, or Paris) to search.");
        el.cityInput.focus();
        return;
      }
      fetchWeatherByCity(query);
    });

    // City autocomplete suggestions & keyboard navigation
    el.cityInput.addEventListener("input", () => {
      const value = el.cityInput.value;
      el.clearInputBtn.classList.toggle("hidden", value.length === 0);
      handleSuggestionInput(value.trim());
    });

    el.cityInput.addEventListener("keydown", handleSuggestionKeydown);

    el.clearInputBtn.addEventListener("click", () => {
      el.cityInput.value = "";
      el.clearInputBtn.classList.add("hidden");
      hideSuggestions();
      el.cityInput.focus();
    });

    el.geoBtn.addEventListener("click", handleGeolocation);
    el.unitC.addEventListener("click", () => setUnit("C"));
    el.unitF.addEventListener("click", () => setUnit("F"));
    el.favoriteBtn.addEventListener("click", toggleCurrentFavorite);
    if (el.pinHomeBtn) {
      el.pinHomeBtn.addEventListener("click", togglePinnedGeoLocation);
    }

    if (el.toggleHeroDetailsBtn && el.heroExtraDetails) {
      el.toggleHeroDetailsBtn.addEventListener("click", () => {
        const expanded = el.toggleHeroDetailsBtn.getAttribute("aria-expanded") === "true";
        el.toggleHeroDetailsBtn.setAttribute("aria-expanded", String(!expanded));
        el.heroExtraDetails.classList.toggle("hidden", expanded);
      });
    }

    el.clearRecentBtn.addEventListener("click", () => {
      state.recent = [];
      saveStoredList(STORAGE_KEYS.RECENT, state.recent);
      renderRecentList();
      showToast("Recent search history cleared.");
    });

    if (el.hourlyPrevBtn && el.hourlyContent) {
      el.hourlyPrevBtn.addEventListener("click", () => {
        if (typeof el.hourlyContent.scrollBy === "function") {
          el.hourlyContent.scrollBy({ left: -340, behavior: "smooth" });
        }
      });
    }

    if (el.hourlyNextBtn && el.hourlyContent) {
      el.hourlyNextBtn.addEventListener("click", () => {
        if (typeof el.hourlyContent.scrollBy === "function") {
          el.hourlyContent.scrollBy({ left: 340, behavior: "smooth" });
        }
      });
    }

    if (el.chartTabs) {
      el.chartTabs.addEventListener("click", (event) => {
        const tab = event.target.closest("[data-chart]");
        if (!tab) return;
        activateChartMetric(tab.getAttribute("data-chart"));
      });

      el.chartTabs.addEventListener("keydown", (event) => {
        const tabs = Array.from(el.chartTabs.querySelectorAll(".chart-tab"));
        const idx = tabs.indexOf(event.target);
        if (idx === -1) return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          const nextIdx = event.key === "ArrowRight"
            ? (idx + 1) % tabs.length
            : (idx - 1 + tabs.length) % tabs.length;
          const nextTab = tabs[nextIdx];
          nextTab.focus();
          activateChartMetric(nextTab.getAttribute("data-chart"));
        }
      });
    }

    if (el.mapLayerTabs) {
      el.mapLayerTabs.addEventListener("click", (event) => {
        const tab = event.target.closest("[data-layer]");
        if (!tab) return;
        const layer = tab.getAttribute("data-layer");
        if (!layer || layer === state.mapLayer) return;
        state.mapLayer = layer;
        el.mapLayerTabs.querySelectorAll(".chart-tab").forEach((btn) => {
          const active = btn === tab;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-selected", String(active));
        });
        renderWeatherMap();
      });
    }

    if (el.mapZoomInBtn) {
      el.mapZoomInBtn.addEventListener("click", () => {
        if (!state.resolvedLocation) return;
        state.mapZoom = Math.min(11, state.mapZoom + 1);
        renderWeatherMap();
      });
    }

    if (el.mapZoomOutBtn) {
      el.mapZoomOutBtn.addEventListener("click", () => {
        if (!state.resolvedLocation) return;
        state.mapZoom = Math.max(3, state.mapZoom - 1);
        renderWeatherMap();
      });
    }

    if (el.mapCenterBtn) {
      el.mapCenterBtn.addEventListener("click", () => {
        if (!state.resolvedLocation) return;
        state.mapZoom = 7;
        renderWeatherMap();
        showToast(`Map centered on ${state.resolvedLocation.name}.`);
      });
    }

    el.retryBtn.addEventListener("click", () => {
      if (!state.lastRequest) {
        showViewState("welcome");
        return;
      }
      if (state.lastRequest.type === "city") {
        fetchWeatherByCity(state.lastRequest.city);
      } else if (state.lastRequest.type === "coords") {
        fetchWeatherByCoords(state.lastRequest.lat, state.lastRequest.lon, state.lastRequest.label);
      } else if (state.lastRequest.type === "geo") {
        handleGeolocation();
      }
    });

    if (el.sevenDayRetryBtn) {
      el.sevenDayRetryBtn.addEventListener("click", () => {
        if (state.resolvedLocation) {
          fetchSevenDayForecast(state.resolvedLocation.lat, state.resolvedLocation.lon);
        }
      });
    }

    el.apiKeyForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const enteredKey = el.apiKeyInput.value.trim();
      if (!enteredKey) {
        el.apiKeyInput.focus();
        return;
      }
      localStorage.setItem(STORAGE_KEYS.API_KEY, enteredKey);
      el.apiKeyInput.value = "";
      el.apiKeyNotice.classList.add("hidden");
      showToast("OpenWeatherMap API key saved.");

      if (state.lastRequest && state.lastRequest.type === "city") {
        fetchWeatherByCity(state.lastRequest.city);
      } else if (state.lastRequest && state.lastRequest.type === "coords") {
        fetchWeatherByCoords(state.lastRequest.lat, state.lastRequest.lon, state.lastRequest.label);
      } else if (el.cityInput.value.trim()) {
        fetchWeatherByCity(el.cityInput.value.trim());
      } else {
        fetchWeatherByCity("London");
      }
    });
  }

  function handleScroll() {
    if (el.backToTopBtn) {
      el.backToTopBtn.classList.toggle("hidden", window.scrollY < 380);
    }
    updateActiveNavOnScroll();
  }

  function updateActiveNavOnScroll() {
    const sections = ["home", "sevenDayForecast", "about"];
    let activeId = "home";
    const offset = window.scrollY + 140;

    sections.forEach((id) => {
      const node = document.getElementById(id);
      if (node && typeof node.offsetTop === "number" && node.offsetTop <= offset) {
        activeId = id;
      }
    });

    setActiveNavLink(activeId);
  }

  function setActiveNavLink(sectionId) {
    if (!sectionId) return;
    el.navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("data-section") === sectionId);
    });
  }

  /* ========================================================================
     Autocomplete City Search Suggestions
     ======================================================================== */
  function handleSuggestionInput(query) {
    if (state.suggestTimerId) {
      clearTimeout(state.suggestTimerId);
    }

    if (query.length < 2) {
      hideSuggestions();
      return;
    }

    const apiKey = getApiKey();
    if (!apiKey || !navigator.onLine) {
      hideSuggestions();
      return;
    }

    const token = ++state.suggestToken;
    state.suggestTimerId = setTimeout(async () => {
      try {
        const url = `${API_ENDPOINTS.GEO_DIRECT}?q=${encodeURIComponent(query)}&limit=5&appid=${encodeURIComponent(apiKey)}`;
        let results = await fetchJson(url);
        if (!Array.isArray(results) || results.length === 0) {
          results = await searchPlaceCandidates(query, 5);
        }
        if (token !== state.suggestToken) return;
        renderSuggestions(Array.isArray(results) ? results : []);
      } catch {
        if (token === state.suggestToken) {
          hideSuggestions();
        }
      }
    }, 280);
  }

  async function searchPlaceCandidates(query, limit = 5) {
    try {
      const arcUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=pjson&outFields=Addr_type,PlaceName,District,City,Subregion,Region,Country&maxLocations=${limit}&SingleLine=${encodeURIComponent(
        query
      )}`;
      const data = await fetchJson(arcUrl);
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

  function renderSuggestions(results) {
    if (!el.searchSuggestions) return;
    state.suggestions = results;
    state.highlightedSuggestion = -1;

    if (!results.length) {
      hideSuggestions();
      return;
    }

    el.searchSuggestions.innerHTML = "";

    results.forEach((place, index) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "suggestion-item";

      const main = document.createElement("span");
      main.className = "suggestion-main";
      main.textContent = place.name;

      const meta = document.createElement("span");
      meta.className = "suggestion-meta";
      meta.textContent = [place.state, place.country].filter(Boolean).join(", ");

      btn.append(main, meta);
      btn.addEventListener("click", () => selectSuggestion(place));
      btn.addEventListener("mouseenter", () => {
        state.highlightedSuggestion = index;
        updateSuggestionHighlight();
      });

      li.appendChild(btn);
      el.searchSuggestions.appendChild(li);
    });

    el.searchSuggestions.classList.remove("hidden");
    el.cityInput.setAttribute("aria-expanded", "true");
  }

  function handleSuggestionKeydown(event) {
    if (!state.suggestions.length || el.searchSuggestions.classList.contains("hidden")) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      state.highlightedSuggestion = (state.highlightedSuggestion + 1) % state.suggestions.length;
      updateSuggestionHighlight();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      state.highlightedSuggestion = state.highlightedSuggestion <= 0
        ? state.suggestions.length - 1
        : state.highlightedSuggestion - 1;
      updateSuggestionHighlight();
    } else if (event.key === "Escape") {
      hideSuggestions();
    }
  }

  function updateSuggestionHighlight() {
    const items = el.searchSuggestions.querySelectorAll(".suggestion-item");
    items.forEach((btn, idx) => {
      const active = idx === state.highlightedSuggestion;
      btn.classList.toggle("is-highlighted", active);
      if (btn.parentElement) {
        btn.parentElement.setAttribute("aria-selected", String(active));
      }
    });
  }

  function selectSuggestion(place) {
    if (!place) return;
    const label = place.country ? `${place.name}, ${place.country}` : place.name;
    el.cityInput.value = label;
    el.clearInputBtn.classList.remove("hidden");
    hideSuggestions();
    fetchWeatherByCoords(place.lat, place.lon, {
      name: place.name,
      country: place.country || "",
      state: place.state || ""
    });
  }

  function hideSuggestions() {
    state.suggestions = [];
    state.highlightedSuggestion = -1;
    if (el.searchSuggestions) {
      el.searchSuggestions.classList.add("hidden");
      el.searchSuggestions.innerHTML = "";
    }
    if (el.cityInput) {
      el.cityInput.setAttribute("aria-expanded", "false");
    }
  }

  /* ========================================================================
     API Key & Network Helpers
     ======================================================================== */
  function getApiKey() {
    if (
      OPENWEATHER_API_KEY &&
      OPENWEATHER_API_KEY.trim() !== "" &&
      OPENWEATHER_API_KEY !== "YOUR_OPENWEATHERMAP_API_KEY"
    ) {
      return OPENWEATHER_API_KEY.trim();
    }
    const savedKey = localStorage.getItem(STORAGE_KEYS.API_KEY);
    return savedKey ? savedKey.trim() : "";
  }

  function updateOnlineStatus() {
    const isOffline = !navigator.onLine;
    el.offlineBanner.classList.toggle("hidden", !isOffline);
  }

  async function fetchJson(url) {
    if (!navigator.onLine) {
      throw new Error("OFFLINE");
    }

    let response;
    try {
      response = await fetch(url);
    } catch {
      throw new Error("NETWORK_ERROR");
    }

    if (!response.ok) {
      const error = new Error(`HTTP_${response.status}`);
      error.status = response.status;
      throw error;
    }

    return response.json();
  }

  /* ========================================================================
     Weather Data Fetching (Geocoding + Current + Open-Meteo Forecast & AQI)
     ======================================================================== */
  async function fetchWeatherByCity(cityQuery) {
    state.lastRequest = { type: "city", city: cityQuery };

    const apiKey = getApiKey();
    if (!apiKey) {
      el.apiKeyNotice.classList.remove("hidden");
      showError("API Key Missing", "Please add your OpenWeatherMap API key to fetch live weather data.");
      return;
    }

    showViewState("loading");

    try {
      const geoUrl = `${API_ENDPOINTS.GEO_DIRECT}?q=${encodeURIComponent(cityQuery)}&limit=1&appid=${encodeURIComponent(apiKey)}`;
      let geoResults = await fetchJson(geoUrl);

      if (!Array.isArray(geoResults) || geoResults.length === 0) {
        geoResults = await searchPlaceCandidates(cityQuery, 1);
      }

      if (!Array.isArray(geoResults) || geoResults.length === 0) {
        showError(
          "City Not Found",
          `We couldn't find "${cityQuery}". Check the spelling or choose a city from the suggestions.`
        );
        return;
      }

      const place = geoResults[0];
      await loadWeatherForCoordinates(place.lat, place.lon, {
        name: place.name,
        country: place.country,
        state: place.state || ""
      }, apiKey);
    } catch (err) {
      handleApiError(err);
    }
  }

  async function resolveExactPlaceName(lat, lon, apiKey) {
    const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?f=pjson&location=${encodeURIComponent(
      lon
    )},${encodeURIComponent(lat)}`;
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
    const owmReverseUrl = `${API_ENDPOINTS.GEO_REVERSE}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(
      lon
    )}&limit=1&appid=${encodeURIComponent(apiKey)}`;

    const [arcRes, bdcRes, owmRes] = await Promise.all([
      fetchJson(arcgisUrl).catch(() => null),
      fetchJson(bdcUrl).catch(() => null),
      fetchJson(owmReverseUrl).catch(() => null)
    ]);

    const twoLetterCountry =
      (bdcRes && bdcRes.countryCode ? String(bdcRes.countryCode).toUpperCase() : "") ||
      (Array.isArray(owmRes) && owmRes[0] && owmRes[0].country ? String(owmRes[0].country).toUpperCase() : "");

    const addr = arcRes && arcRes.address ? arcRes.address : null;
    if (addr) {
      const isMicroLabel = (val) => /housing society|co-?operative|\bchs\b|apartment|complex|enclave/i.test(val || "");
      const primary = (addr.District || addr.Neighborhood || addr.City || addr.Subregion || "").trim();
      const cityCandidate = (addr.City && !isMicroLabel(addr.City) ? addr.City : addr.Subregion || "").trim();
      const parentCity = cityCandidate.toLowerCase() !== primary.toLowerCase() ? cityCandidate : (addr.Subregion || "").trim();
      const formattedName = primary && parentCity && primary.toLowerCase() !== parentCity.toLowerCase()
        ? `${primary}, ${parentCity}`
        : primary || parentCity;
      if (formattedName) {
        return {
          name: formattedName,
          country: twoLetterCountry,
          state: (addr.Region || "").trim()
        };
      }
    }

    if (bdcRes && bdcRes.lookupSource === "coordinates") {
      const locality = (bdcRes.locality || "").trim();
      const city = (bdcRes.city || "").trim();
      const primary = locality && city && locality.toLowerCase() !== city.toLowerCase()
        ? `${locality}, ${city}`
        : locality || city || (bdcRes.principalSubdivision || "").trim();
      if (primary) {
        return {
          name: primary,
          country: twoLetterCountry,
          state: bdcRes.principalSubdivision || ""
        };
      }
    }

    if (Array.isArray(owmRes) && owmRes.length > 0 && owmRes[0].name) {
      return {
        name: owmRes[0].name,
        country: owmRes[0].country || "",
        state: owmRes[0].state || ""
      };
    }

    return null;
  }

  async function fetchWeatherByCoords(lat, lon, labelOverride = null) {
    state.lastRequest = { type: "coords", lat, lon, label: labelOverride };

    const apiKey = getApiKey();
    if (!apiKey) {
      el.apiKeyNotice.classList.remove("hidden");
      showError("API Key Missing", "Please add your OpenWeatherMap API key to fetch live weather data.");
      return;
    }

    showViewState("loading");

    try {
      const locationMeta = labelOverride || (await resolveExactPlaceName(lat, lon, apiKey));
      await loadWeatherForCoordinates(lat, lon, locationMeta, apiKey);
    } catch (err) {
      handleApiError(err);
    }
  }

  async function loadWeatherForCoordinates(lat, lon, locationMeta, apiKey) {
    const currentUrl = `${API_ENDPOINTS.CURRENT}?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(apiKey)}`;

    setHourlyView("loading");
    setSevenDayView("loading");

    const forecastPromise = fetchSevenDayData(lat, lon)
      .then((result) => ({ ok: true, ...result }))
      .catch((err) => ({ ok: false, err }));

    const aqiPromise = fetchAirQualityData(lat, lon)
      .then((aqi) => ({ ok: true, aqi }))
      .catch(() => ({ ok: false, aqi: null }));

    const [currentData, forecastResult, aqiResult] = await Promise.all([
      fetchJson(currentUrl),
      forecastPromise,
      aqiPromise
    ]);

    const resolvedName = (locationMeta && locationMeta.name) || currentData.name || "Unknown City";
    const resolvedCountry = (locationMeta && locationMeta.country) || (currentData.sys && currentData.sys.country) || "";

    state.currentWeather = currentData;
    state.resolvedLocation = {
      name: resolvedName,
      country: resolvedCountry,
      lat,
      lon
    };

    state.uvIndexNow = forecastResult.ok ? forecastResult.uvIndexNow : null;
    state.yesterdayWeather = forecastResult.ok ? forecastResult.yesterday : null;
    state.airQuality = aqiResult.ok ? aqiResult.aqi : null;

    // Cache current preview for favorite cards
    const previewKey = getLocationKey(state.resolvedLocation);
    const weatherInfo = (currentData.weather && currentData.weather[0]) || { id: 800, description: "clear sky", icon: "01d" };
    state.favoritePreviews.set(previewKey, {
      tempC: currentData.main.temp,
      condition: weatherInfo.description,
      iconSrc: getWeatherIconAsset(weatherInfo.id, weatherInfo.icon).src
    });

    el.apiKeyNotice.classList.add("hidden");
    el.geoNetworkHint?.classList.add("hidden");
    addToRecentCities(state.resolvedLocation);
    renderWeatherDashboard();
    renderFavoritePreviewCards();
    renderWeatherMap();
    showViewState("dashboard");

    if (forecastResult.ok && forecastResult.hours.length > 0) {
      state.hourlyForecast = forecastResult.hours;
      renderHourlyForecast();
      renderWeatherChart();
    } else {
      state.hourlyForecast = [];
      showHourlyError(forecastResult.err);
      setAnalyticsView(false);
    }

    if (forecastResult.ok && forecastResult.days.length > 0) {
      state.sevenDayForecast = forecastResult.days;
      state.selectedSevenDayIndex = 0;
      renderSevenDayForecast();
      renderSmartInsights();
    } else {
      state.sevenDayForecast = [];
      showSevenDayError(forecastResult.err);
      setSmartView(false);
    }
  }

  async function fetchSevenDayData(lat, lon) {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: "temperature_2m,weather_code,uv_index",
      hourly: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation_probability,is_day",
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "apparent_temperature_max",
        "apparent_temperature_min",
        "precipitation_probability_max",
        "precipitation_sum",
        "wind_speed_10m_max",
        "uv_index_max",
        "sunrise",
        "sunset"
      ].join(","),
      timezone: "auto",
      past_days: "1",
      forecast_days: "7"
    });

    const data = await fetchJson(`${API_ENDPOINTS.SEVEN_DAY}?${params.toString()}`);
    const { days, yesterday } = buildSevenDayForecast(data);
    const hours = buildHourlyForecast(data);
    const uvIndexNow =
      data.current && typeof data.current.uv_index === "number"
        ? data.current.uv_index
        : (days[0] && days[0].uvMax !== null ? days[0].uvMax : null);

    if (!days.length) {
      throw new Error("SEVEN_DAY_EMPTY");
    }
    return { days, hours, yesterday, uvIndexNow };
  }

  async function fetchAirQualityData(lat, lon) {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: "us_aqi,pm10,pm2_5"
    });
    const data = await fetchJson(`${API_ENDPOINTS.AIR_QUALITY}?${params.toString()}`);
    if (!data || !data.current) return null;
    return {
      usAqi: typeof data.current.us_aqi === "number" ? data.current.us_aqi : null,
      pm25: typeof data.current.pm2_5 === "number" ? data.current.pm2_5 : null,
      pm10: typeof data.current.pm10 === "number" ? data.current.pm10 : null
    };
  }

  async function fetchSevenDayForecast(lat, lon) {
    setHourlyView("loading");
    setSevenDayView("loading");
    try {
      const { days, hours, yesterday, uvIndexNow } = await fetchSevenDayData(lat, lon);
      state.hourlyForecast = hours;
      state.sevenDayForecast = days;
      state.yesterdayWeather = yesterday;
      state.uvIndexNow = uvIndexNow;
      state.selectedSevenDayIndex = 0;
      renderWeatherDashboard();
      renderHourlyForecast();
      renderWeatherChart();
      renderSevenDayForecast();
      renderSmartInsights();
    } catch (err) {
      state.hourlyForecast = [];
      state.sevenDayForecast = [];
      showHourlyError(err);
      showSevenDayError(err);
      setAnalyticsView(false);
      setSmartView(false);
    }
  }

  function handleApiError(err) {
    if (err.message === "OFFLINE") {
      updateOnlineStatus();
      showError(
        "No Internet Connection",
        "You appear to be offline. Reconnect to the internet and tap Try Again."
      );
      return;
    }

    if (err.message === "NETWORK_ERROR") {
      showError(
        "Network Error",
        "Could not reach weather servers. Please check your internet connection and try again."
      );
      return;
    }

    if (err.status === 401) {
      el.apiKeyNotice.classList.remove("hidden");
      showError(
        "Invalid API Key",
        "OpenWeatherMap rejected the API key (401 Unauthorized). Verify your key is active—new keys can take a few minutes to activate."
      );
      return;
    }

    if (err.status === 429) {
      showError(
        "Rate Limit Reached",
        "Too many weather requests were sent in a short time. Please wait a minute and try again."
      );
      return;
    }

    if (err.status === 404) {
      showError(
        "City Not Found",
        "No matching location was found. Try searching with a different city spelling."
      );
      return;
    }

    showError(
      "Weather Service Unavailable",
      "An unexpected error occurred while fetching live weather data. Please try again shortly."
    );
  }

  /* ========================================================================
     Exact Browser / Device Geolocation (No Approximate IP Substitution)
     ======================================================================== */
  function getSinglePosition(options) {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
  }

  function refinePositionViaWatch(maxWaitMs = 9000) {
    return new Promise((resolve, reject) => {
      if (typeof navigator.geolocation.watchPosition !== "function") {
        reject(new Error("watchPosition unsupported"));
        return;
      }

      let bestPos = null;
      let settled = false;
      let watchId = null;

      const finish = (isSuccess, payload) => {
        if (settled) return;
        settled = true;
        if (watchId !== null && typeof navigator.geolocation.clearWatch === "function") {
          navigator.geolocation.clearWatch(watchId);
        }
        clearTimeout(timer);
        if (isSuccess) resolve(payload);
        else reject(payload);
      };

      const timer = setTimeout(() => {
        if (bestPos) finish(true, bestPos);
        else finish(false, { code: 3, message: "Exact location timed out." });
      }, maxWaitMs);

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
            bestPos = pos;
          }
          if (pos.coords.accuracy <= 150) {
            finish(true, pos);
          }
        },
        (err) => {
          if (err.code === 1) {
            finish(false, err);
          } else if (bestPos) {
            finish(true, bestPos);
          }
        },
        { enableHighAccuracy: true, timeout: maxWaitMs, maximumAge: 0 }
      );
    });
  }

  async function requestExactBrowserPosition() {
    try {
      const highAcc = await getSinglePosition({
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      });
      // Refine via watchPosition if the initial fix is coarse (>500m)
      if (highAcc.coords && highAcc.coords.accuracy > 500) {
        try {
          return await refinePositionViaWatch(3500);
        } catch {
          return highAcc;
        }
      }
      return highAcc;
    } catch (err) {
      if (err && err.code === 1) {
        throw err;
      }
      // Retry via OS standard Wi-Fi positioning or watchPosition—still true device coords, never ISP IP guessing
      try {
        return await getSinglePosition({
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 30000
        });
      } catch {
        return await refinePositionViaWatch(6000);
      }
    }
  }

  function loadPinnedGeo() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PINNED_GEO);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed.lat === "number" && typeof parsed.lon === "number" && parsed.name) {
        return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return null;
  }

  function updatePinHomeButtonUI() {
    if (!el.pinHomeBtn || !el.pinHomeBtnText || !state.resolvedLocation) return;
    const pinned = loadPinnedGeo();
    const isPinned = Boolean(pinned && isSameLocation(pinned, state.resolvedLocation));
    el.pinHomeBtn.classList.toggle("is-pinned", isPinned);
    el.pinHomeBtn.setAttribute("aria-pressed", String(isPinned));
    el.pinHomeBtnText.textContent = isPinned ? "Pinned Location" : "Set My Location";
    el.pinHomeBtn.title = isPinned
      ? "Pinned for My Location on this device — click to return to live browser GPS"
      : "Set this city as My Location on this device";
  }

  function togglePinnedGeoLocation() {
    if (!state.resolvedLocation) return;
    const pinned = loadPinnedGeo();
    if (pinned && isSameLocation(pinned, state.resolvedLocation)) {
      try {
        localStorage.removeItem(STORAGE_KEYS.PINNED_GEO);
      } catch {
        // Ignore storage error
      }
      updatePinHomeButtonUI();
      showToast("Device pin cleared — My Location will use live browser GPS.");
      return;
    }

    const record = {
      name: state.resolvedLocation.name,
      country: state.resolvedLocation.country || "",
      state: state.resolvedLocation.state || "",
      lat: state.resolvedLocation.lat,
      lon: state.resolvedLocation.lon
    };
    try {
      localStorage.setItem(STORAGE_KEYS.PINNED_GEO, JSON.stringify(record));
    } catch {
      // Ignore storage error
    }
    updatePinHomeButtonUI();
    el.geoNetworkHint?.classList.add("hidden");
    showToast(`Pinned ${record.name} as My Location on this device.`);
  }

  async function handleGeolocation() {
    state.lastRequest = { type: "geo" };

    const pinned = loadPinnedGeo();
    if (pinned) {
      await fetchWeatherByCoords(pinned.lat, pinned.lon, {
        name: pinned.name,
        country: pinned.country || "",
        state: pinned.state || ""
      });
      showToast(`Using pinned My Location: ${pinned.name}. Click "Pinned Location" to switch back to GPS.`);
      return;
    }

    if (!navigator.geolocation) {
      showError(
        "Geolocation Unsupported",
        "Your browser does not support device location detection. Please search for your city or town manually."
      );
      return;
    }

    showViewState("loading");

    try {
      const position = await requestExactBrowserPosition();
      const { latitude, longitude, accuracy } = position.coords;
      await fetchWeatherByCoords(latitude, longitude);
      if (typeof accuracy === "number" && Number.isFinite(accuracy)) {
        if (accuracy > 300) {
          if (el.geoNetworkHint) {
            el.geoNetworkHint.textContent = `Your browser/ISP reported an approximate network location (±${Math.round(
              accuracy
            )}m). If you are in another town or village (e.g., Pimpalgaon Renukai), search it above and click "Set My Location".`;
            el.geoNetworkHint.classList.remove("hidden");
          }
          showToast(`Network location (±${Math.round(accuracy)}m). Search your real town & click "Set My Location" if inaccurate.`);
        } else {
          el.geoNetworkHint?.classList.add("hidden");
          showToast(`Exact location loaded (±${Math.round(accuracy)}m).`);
        }
      }
    } catch (geoError) {
      if (geoError && geoError.code === 1) {
        const fileHint = window.location.protocol === "file:"
          ? " Note: opening via file:// can block exact location—serve via localhost or HTTPS."
          : "";
        showError(
          "Location Permission Denied",
          `Exact location access was denied. Click the lock icon in your address bar to allow Location and enable Windows Location Services.${fileHint}`
        );
        return;
      }

      let message = "Unable to lock onto your exact device location right now. Please enable device Location Services and try again, or search your city manually.";
      if (geoError && geoError.code === 2) {
        message = "Exact location is unavailable. Turn on Windows Settings → Privacy & security → Location (Location Services) and try again.";
      } else if (geoError && geoError.code === 3) {
        message = "Exact location lookup timed out. Ensure Windows Location Services are enabled and try again.";
      }
      showError("Exact Location Unavailable", message);
    }
  }

  /* ========================================================================
     Rendering Main Weather Dashboard (Expanded Overview Hero Card)
     ======================================================================== */
  function renderWeatherDashboard() {
    const data = state.currentWeather;
    const loc = state.resolvedLocation;
    if (!data || !loc) return;

    const weatherInfo = (data.weather && data.weather[0]) || {
      id: 800,
      main: "Clear",
      description: "clear sky",
      icon: "01d"
    };

    const locationLabel = loc.country ? `${loc.name}, ${loc.country}` : loc.name;
    el.cityName.textContent = locationLabel;
    startCityClock(data.timezone || 0);

    // Animate temperature display
    el.currentTemp.classList.remove("is-updating");
    void el.currentTemp.offsetWidth;
    el.currentTemp.textContent = formatTemp(data.main.temp);
    el.currentTemp.classList.add("is-updating");

    el.weatherCondition.textContent = weatherInfo.main;
    el.weatherDescription.textContent = weatherInfo.description;

    if (el.heroFeelsLike) {
      el.heroFeelsLike.textContent = formatTemp(data.main.feels_like);
    }
    if (el.heroTempMinMax) {
      el.heroTempMinMax.textContent = `${formatTemp(data.main.temp_max)} / ${formatTemp(data.main.temp_min)}`;
    }

    const iconAsset = getWeatherIconAsset(weatherInfo.id, weatherInfo.icon);
    el.currentIcon.src = iconAsset.src;
    el.currentIcon.alt = weatherInfo.description;

    applyWeatherBackground(weatherInfo.id, weatherInfo.icon);
    el.weatherTip.textContent = getWeatherTip(weatherInfo.id, data.main.temp, data.wind ? data.wind.speed : 0);

    // Extra expandable hero details
    if (el.extraClouds) {
      el.extraClouds.textContent = data.clouds && typeof data.clouds.all === "number" ? `${data.clouds.all}%` : "N/A";
    }
    if (el.extraGust) {
      el.extraGust.textContent = data.wind && typeof data.wind.gust === "number"
        ? formatWindSpeed(data.wind.gust)
        : "Steady";
    }
    if (el.extraCoords) {
      el.extraCoords.textContent = `${loc.lat.toFixed(2)}, ${loc.lon.toFixed(2)}`;
    }

    updateFavoriteButtonUI();
    updatePinHomeButtonUI();
  }

  /* ========================================================================
     Hourly Forecast (Next 24 Hours via Open-Meteo)
     ======================================================================== */
  function buildHourlyForecast(apiData) {
    if (!apiData || !apiData.hourly || !Array.isArray(apiData.hourly.time)) {
      return [];
    }

    const hourly = apiData.hourly;
    const currentPrefix = apiData.current && apiData.current.time
      ? apiData.current.time.slice(0, 13)
      : "";

    let startIndex = currentPrefix
      ? hourly.time.findIndex((t) => t.startsWith(currentPrefix))
      : 0;
    if (startIndex < 0) startIndex = 0;

    const endIndex = Math.min(startIndex + 24, hourly.time.length);
    const items = [];

    for (let i = startIndex; i < endIndex; i++) {
      const isoTime = hourly.time[i];
      const temp = Number(hourly.temperature_2m && hourly.temperature_2m[i]);
      if (Number.isNaN(temp)) continue;

      const hourPart = isoTime.includes("T") ? parseInt(isoTime.split("T")[1].split(":")[0], 10) : 12;
      const isNight = hourly.is_day && typeof hourly.is_day[i] === "number"
        ? hourly.is_day[i] === 0
        : (hourPart >= 19 || hourPart < 6);
      const code = hourly.weather_code ? hourly.weather_code[i] : 0;
      const mapped = mapWmoWeatherCode(code, isNight);

      items.push({
        isNow: items.length === 0,
        timeLabel: items.length === 0 ? "Now" : formatIsoHourLabel(isoTime),
        temp,
        humidity: typeof (hourly.relative_humidity_2m && hourly.relative_humidity_2m[i]) === "number"
          ? hourly.relative_humidity_2m[i]
          : 0,
        windKmh: typeof (hourly.wind_speed_10m && hourly.wind_speed_10m[i]) === "number"
          ? hourly.wind_speed_10m[i]
          : 0,
        rainChance: typeof (hourly.precipitation_probability && hourly.precipitation_probability[i]) === "number"
          ? hourly.precipitation_probability[i]
          : 0,
        conditionLabel: mapped.label,
        iconSrc: mapped.src
      });
    }

    return items;
  }

  function renderHourlyForecast() {
    const items = state.hourlyForecast;
    if (!items || !items.length) {
      setHourlyView("placeholder");
      return;
    }

    el.hourlyGrid.innerHTML = "";

    items.forEach((slot, index) => {
      const card = document.createElement("article");
      card.className = slot.isNow ? "card hourly-card is-now" : "card hourly-card";
      card.setAttribute("role", "listitem");
      card.style.animationDelay = `${Math.min(index, 10) * 35}ms`;

      const timeEl = document.createElement("span");
      timeEl.className = "hourly-time";
      timeEl.textContent = slot.timeLabel;

      const iconEl = document.createElement("img");
      iconEl.className = "hourly-icon";
      iconEl.src = slot.iconSrc;
      iconEl.alt = slot.conditionLabel;
      iconEl.width = 42;
      iconEl.height = 42;

      const tempEl = document.createElement("span");
      tempEl.className = "hourly-temp";
      tempEl.textContent = formatTemp(slot.temp);

      const rainEl = document.createElement("span");
      rainEl.className = "hourly-rain";
      rainEl.setAttribute("aria-label", `Rain probability ${slot.rainChance}%`);
      rainEl.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
        </svg>
        <span>${slot.rainChance}%</span>
      `;

      card.append(timeEl, iconEl, tempEl, rainEl);
      el.hourlyGrid.appendChild(card);
    });

    setHourlyView("content");
  }

  function setHourlyView(view) {
    el.hourlyPlaceholder.classList.toggle("hidden", view !== "placeholder");
    el.hourlyLoading.classList.toggle("hidden", view !== "loading");
    el.hourlyError.classList.toggle("hidden", view !== "error");
    el.hourlyContent.classList.toggle("hidden", view !== "content");
  }

  function showHourlyError(err) {
    if (err && err.message === "OFFLINE") {
      el.hourlyErrorMsg.textContent = "You appear to be offline. Reconnect to load the hourly forecast.";
    } else {
      el.hourlyErrorMsg.textContent = "Unable to load hourly forecast data right now.";
    }
    setHourlyView("error");
  }

  function formatIsoHourLabel(isoDateTime) {
    if (!isoDateTime || !isoDateTime.includes("T")) return "--";
    const hour24 = parseInt(isoDateTime.split("T")[1].split(":")[0], 10);
    if (Number.isNaN(hour24)) return "--";
    const suffix = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${hour12} ${suffix}`;
  }

  /* ========================================================================
     7-Day Weather Forecast (Open-Meteo + Yesterday Comparison)
     ======================================================================== */
  function buildSevenDayForecast(apiData) {
    if (!apiData || !apiData.daily || !Array.isArray(apiData.daily.time)) {
      return { days: [], yesterday: null };
    }

    const daily = apiData.daily;
    const hasYesterday = daily.time.length >= 8;
    const startOffset = hasYesterday ? 1 : 0;

    let yesterday = null;
    if (hasYesterday) {
      const yMax = Number(daily.temperature_2m_max && daily.temperature_2m_max[0]);
      const yMin = Number(daily.temperature_2m_min && daily.temperature_2m_min[0]);
      if (!Number.isNaN(yMax) && !Number.isNaN(yMin)) {
        yesterday = { tempMax: yMax, tempMin: yMin };
      }
    }

    const days = [];
    const total = Math.min(startOffset + 7, daily.time.length);

    for (let i = startOffset; i < total; i++) {
      const dayIdx = i - startOffset;
      const isoDate = daily.time[i];
      const maxT = Number(daily.temperature_2m_max && daily.temperature_2m_max[i]);
      const minT = Number(daily.temperature_2m_min && daily.temperature_2m_min[i]);
      if (Number.isNaN(maxT) || Number.isNaN(minT)) continue;

      const parsedDate = new Date(`${isoDate}T00:00:00Z`);
      const dayName = dayIdx === 0
        ? "Today"
        : parsedDate.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
      const shortDayName = dayIdx === 0
        ? "Today"
        : parsedDate.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
      const dateLabel = parsedDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC"
      });

      const weatherCode = daily.weather_code ? daily.weather_code[i] : 0;
      const mapped = mapWmoWeatherCode(weatherCode);

      days.push({
        index: dayIdx,
        isoDate,
        dayName,
        shortDayName,
        dateLabel,
        conditionLabel: mapped.label,
        iconSrc: mapped.src,
        tempMax: maxT,
        tempMin: minT,
        feelsMax: Number(daily.apparent_temperature_max && daily.apparent_temperature_max[i]),
        feelsMin: Number(daily.apparent_temperature_min && daily.apparent_temperature_min[i]),
        rainChance: typeof (daily.precipitation_probability_max && daily.precipitation_probability_max[i]) === "number"
          ? daily.precipitation_probability_max[i]
          : 0,
        rainSum: typeof (daily.precipitation_sum && daily.precipitation_sum[i]) === "number"
          ? daily.precipitation_sum[i]
          : 0,
        windMaxKmh: typeof (daily.wind_speed_10m_max && daily.wind_speed_10m_max[i]) === "number"
          ? daily.wind_speed_10m_max[i]
          : 0,
        uvMax: typeof (daily.uv_index_max && daily.uv_index_max[i]) === "number"
          ? daily.uv_index_max[i]
          : null,
        sunrise: formatIsoClock(daily.sunrise && daily.sunrise[i]),
        sunset: formatIsoClock(daily.sunset && daily.sunset[i])
      });
    }

    return { days, yesterday };
  }

  function renderSevenDayForecast() {
    const days = state.sevenDayForecast;
    if (!days || !days.length) {
      setSevenDayView("placeholder");
      return;
    }

    const weekMin = Math.min(...days.map((d) => d.tempMin));
    const weekMax = Math.max(...days.map((d) => d.tempMax));
    const tempSpan = Math.max(weekMax - weekMin, 1);

    el.sevenDayRangeBadge.textContent = `Week Range: ${formatTemp(weekMin)} – ${formatTemp(weekMax)}`;
    el.sevenDayRangeBadge.classList.remove("hidden");

    el.sevenDayGrid.innerHTML = "";

    days.forEach((day, index) => {
      const isToday = index === 0;
      const isSelected = index === state.selectedSevenDayIndex;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "card seven-day-card";
      if (isToday) card.classList.add("is-today");
      if (isSelected) card.classList.add("is-selected");
      card.setAttribute("role", "listitem");
      card.setAttribute("aria-pressed", String(isSelected));
      card.style.animationDelay = `${index * 45}ms`;
      card.addEventListener("click", () => selectSevenDay(index));

      const top = document.createElement("div");
      top.className = "seven-day-top";

      const nameRow = document.createElement("div");
      nameRow.className = "seven-day-name-row";

      const nameEl = document.createElement("span");
      nameEl.className = "seven-day-name";
      nameEl.textContent = day.shortDayName;
      nameRow.appendChild(nameEl);

      if (isToday) {
        const todayPill = document.createElement("span");
        todayPill.className = "today-pill";
        todayPill.textContent = "Today";
        nameRow.appendChild(todayPill);
      }

      const dateEl = document.createElement("span");
      dateEl.className = "seven-day-date";
      dateEl.textContent = day.dateLabel;
      top.append(nameRow, dateEl);

      const iconImg = document.createElement("img");
      iconImg.className = "seven-day-icon";
      iconImg.src = day.iconSrc;
      iconImg.alt = day.conditionLabel;
      iconImg.width = 48;
      iconImg.height = 48;

      const condEl = document.createElement("span");
      condEl.className = "seven-day-cond";
      condEl.textContent = day.conditionLabel;

      const rainEl = document.createElement("span");
      rainEl.className = "seven-day-rain";
      rainEl.setAttribute("aria-label", `Rain probability ${day.rainChance}%`);
      rainEl.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
        </svg>
        <span>${day.rainChance}%</span>
      `;

      const tempBlock = document.createElement("div");
      tempBlock.className = "seven-day-temp-block";

      const track = document.createElement("div");
      track.className = "seven-day-temp-track";
      track.setAttribute("aria-hidden", "true");

      const fill = document.createElement("div");
      fill.className = "seven-day-temp-fill";
      const rawLeft = ((day.tempMin - weekMin) / tempSpan) * 100;
      const rawWidth = ((day.tempMax - day.tempMin) / tempSpan) * 100;
      const clampedWidth = Math.max(rawWidth, 14);
      const clampedLeft = Math.min(rawLeft, 100 - clampedWidth);
      fill.style.left = `${clampedLeft.toFixed(1)}%`;
      fill.style.width = `${clampedWidth.toFixed(1)}%`;
      track.appendChild(fill);

      const tempsRow = document.createElement("div");
      tempsRow.className = "seven-day-temps";

      const minEl = document.createElement("span");
      minEl.className = "seven-day-min";
      minEl.textContent = formatTemp(day.tempMin);

      const maxEl = document.createElement("span");
      maxEl.className = "seven-day-max";
      maxEl.textContent = formatTemp(day.tempMax);

      tempsRow.append(minEl, maxEl);
      tempBlock.append(track, tempsRow);

      card.append(top, iconImg, condEl, rainEl, tempBlock);
      el.sevenDayGrid.appendChild(card);
    });

    setSevenDayView("content");
    renderSelectedSevenDayDetail();
  }

  function selectSevenDay(index) {
    if (!state.sevenDayForecast[index]) return;
    state.selectedSevenDayIndex = index;

    const cards = el.sevenDayGrid.querySelectorAll(".seven-day-card");
    cards.forEach((card, i) => {
      const selected = i === index;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", String(selected));
    });

    renderSelectedSevenDayDetail();
  }

  function renderSelectedSevenDayDetail() {
    const day = state.sevenDayForecast[state.selectedSevenDayIndex];
    if (!day) {
      el.sevenDayDetailPanel.classList.add("hidden");
      return;
    }

    el.sevenDayDetailPanel.classList.remove("hidden");
    el.detailIcon.src = day.iconSrc;
    el.detailIcon.alt = day.conditionLabel;
    el.detailDayTitle.textContent = `${day.dayName} • ${day.dateLabel}`;
    el.detailTodayBadge.classList.toggle("hidden", day.index !== 0);
    el.detailCondition.textContent = `${day.conditionLabel} expected`;
    el.detailHighLow.textContent = `${formatTemp(day.tempMax)} / ${formatTemp(day.tempMin)}`;

    el.detailFeelsLike.textContent = (!Number.isNaN(day.feelsMin) && !Number.isNaN(day.feelsMax))
      ? `${formatTemp(day.feelsMin)} – ${formatTemp(day.feelsMax)}`
      : "N/A";
    el.detailRainChance.textContent = `${day.rainChance}%`;
    el.detailRainAmount.textContent = `${day.rainSum.toFixed(1)} mm`;
    el.detailWindMax.textContent = formatWindSpeedFromKmh(day.windMaxKmh);
    el.detailUvMax.textContent = day.uvMax !== null ? day.uvMax.toFixed(1) : "N/A";
    const riseClean = String(day.sunrise || "N/A").replace(" ", "\u00A0");
    const setClean = String(day.sunset || "N/A").replace(" ", "\u00A0");
    el.detailSunTimes.textContent = `${riseClean} / ${setClean}`;
  }

  function setSevenDayView(view) {
    el.sevenDayPlaceholder.classList.toggle("hidden", view !== "placeholder");
    el.sevenDayLoading.classList.toggle("hidden", view !== "loading");
    el.sevenDayError.classList.toggle("hidden", view !== "error");
    el.sevenDayContent.classList.toggle("hidden", view !== "content");

    if (view !== "content") {
      el.sevenDayRangeBadge.classList.add("hidden");
    }
  }

  function showSevenDayError(err) {
    if (err && err.message === "OFFLINE") {
      el.sevenDayErrorMsg.textContent = "You appear to be offline. Reconnect to load the 7-day forecast.";
    } else {
      el.sevenDayErrorMsg.textContent = "Unable to load the 7-day forecast right now. Tap Retry to try again.";
    }
    setSevenDayView("error");
  }

  /* ========================================================================
     Interactive Weather Analytics (Chart.js)
     ======================================================================== */
  function setAnalyticsView(hasData) {
    if (!el.analyticsPlaceholder || !el.analyticsCard) return;
    el.analyticsPlaceholder.classList.toggle("hidden", hasData);
    el.analyticsCard.classList.toggle("hidden", !hasData);
  }

  function activateChartMetric(metric) {
    if (!metric || metric === state.activeChartMetric) return;
    state.activeChartMetric = metric;
    el.chartTabs?.querySelectorAll(".chart-tab").forEach((btn) => {
      const active = btn.getAttribute("data-chart") === metric;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderWeatherChart();
  }

  function renderWeatherChart() {
    const hours = state.hourlyForecast;
    if (!hours || !hours.length) {
      setAnalyticsView(false);
      return;
    }

    setAnalyticsView(true);

    const slice = hours.slice(0, 16);
    const labels = slice.map((h) => h.timeLabel);
    const isDark = state.theme === "dark";
    const textColor = isDark ? "#DCE6F7" : "#E2ECF8";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(255, 255, 255, 0.16)";

    let label = "";
    let summaryHeading = "";
    let unitSuffix = "";
    let strokeColor = isDark ? "#55D6FF" : "#F5C77E";
    let fillColor = isDark ? "rgba(85, 214, 255, 0.18)" : "rgba(245, 199, 126, 0.24)";
    let values = [];

    if (state.activeChartMetric === "temperature") {
      label = `Temperature (°${state.unit})`;
      summaryHeading = "Hourly Temperature Trend";
      unitSuffix = `°${state.unit}`;
      strokeColor = isDark ? "#55D6FF" : "#F5C77E";
      fillColor = isDark ? "rgba(85, 214, 255, 0.18)" : "rgba(245, 199, 126, 0.24)";
      values = slice.map((h) => Math.round(state.unit === "F" ? (h.temp * 9) / 5 + 32 : h.temp));
    } else if (state.activeChartMetric === "humidity") {
      label = "Humidity (%)";
      summaryHeading = "Hourly Humidity Levels";
      unitSuffix = "%";
      strokeColor = isDark ? "#9275FF" : "#93C5FD";
      fillColor = isDark ? "rgba(146, 117, 255, 0.2)" : "rgba(147, 197, 253, 0.22)";
      values = slice.map((h) => Math.round(h.humidity));
    } else if (state.activeChartMetric === "wind") {
      const windUnit = state.unit === "F" ? "mph" : "km/h";
      label = `Wind Speed (${windUnit})`;
      summaryHeading = "Hourly Wind Speed";
      unitSuffix = ` ${windUnit}`;
      strokeColor = isDark ? "#4F8CFF" : "#FFFFFF";
      fillColor = isDark ? "rgba(79, 140, 255, 0.2)" : "rgba(255, 255, 255, 0.2)";
      values = slice.map((h) => Number((state.unit === "F" ? h.windKmh * 0.621371 : h.windKmh).toFixed(1)));
    } else {
      label = "Rain Probability (%)";
      summaryHeading = "Hourly Rain Probability";
      unitSuffix = "%";
      strokeColor = isDark ? "#55D6FF" : "#7DD3FC";
      fillColor = isDark ? "rgba(79, 140, 255, 0.34)" : "rgba(125, 211, 252, 0.34)";
      values = slice.map((h) => Math.round(h.rainChance));
    }

    // Update live metric summary pills for the active tab (works both with and without Chart.js)
    const nowVal = values[0];
    const avgVal = values.reduce((sum, v) => sum + v, 0) / values.length;
    const peakVal = Math.max(...values);
    const fmt = (val) => (state.activeChartMetric === "wind" ? val.toFixed(1) : Math.round(val));
    if (el.analyticsSummaryTitle) el.analyticsSummaryTitle.textContent = summaryHeading;
    if (el.analyticsStatNow) el.analyticsStatNow.textContent = `${fmt(nowVal)}${unitSuffix}`;
    if (el.analyticsStatAvg) el.analyticsStatAvg.textContent = `${fmt(avgVal)}${unitSuffix}`;
    if (el.analyticsStatPeak) el.analyticsStatPeak.textContent = `${fmt(peakVal)}${unitSuffix}`;

    if (typeof window.Chart !== "function" || !el.weatherChart) {
      if (el.analyticsUnavailableMsg) el.analyticsUnavailableMsg.classList.remove("hidden");
      return;
    }
    if (el.analyticsUnavailableMsg) el.analyticsUnavailableMsg.classList.add("hidden");

    if (state.weatherChartInstance) {
      state.weatherChartInstance.destroy();
    }

    const ctx = el.weatherChart.getContext("2d");
    state.weatherChartInstance = new window.Chart(ctx, {
      type: state.activeChartMetric === "rain" ? "bar" : "line",
      data: {
        labels,
        datasets: [
          {
            label,
            data: values,
            borderColor: strokeColor,
            backgroundColor: fillColor,
            borderWidth: 2.5,
            tension: 0.38,
            fill: true,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            labels: {
              color: "#FFFFFF",
              font: { family: "Manrope, Inter, sans-serif", weight: "700" }
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => `${context.dataset.label}: ${context.parsed.y}${unitSuffix}`
            }
          }
        },
        scales: {
          x: {
            ticks: { color: textColor, maxRotation: 0, autoSkip: true },
            grid: { display: false }
          },
          y: {
            ticks: {
              color: textColor,
              callback: (val) => `${val}${unitSuffix}`
            },
            grid: { color: gridColor }
          }
        }
      }
    });
  }

  /* ========================================================================
     Smart Weather Insights: Air Quality, Sun Path Timeline, Daily Insights
     ======================================================================== */
  function setSmartView(hasData) {
    if (!el.smartPlaceholder || !el.smartGrid) return;
    el.smartPlaceholder.classList.toggle("hidden", hasData);
    el.smartGrid.classList.toggle("hidden", !hasData);
  }

  function triggerSmartInsightsEntrance() {
    if (!el.smartInsights) return;
    if (el.smartInsights.classList.contains("swi-in-view")) return;

    if (typeof IntersectionObserver !== "function") {
      el.smartInsights.classList.add("swi-in-view");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.smartInsights?.classList.add("swi-in-view");
            observer.disconnect();
          }
        });
      },
      { threshold: 0.12 }
    );
    observer.observe(el.smartInsights);

    // Ensure visibility when already scrolled past or when telemetry renders dynamically
    requestAnimationFrame(() => {
      const rect = el.smartInsights?.getBoundingClientRect?.();
      if (!rect || rect.top < window.innerHeight * 1.05) {
        el.smartInsights?.classList.add("swi-in-view");
        observer.disconnect();
      }
    });
  }

  function renderSmartInsights() {
    const data = state.currentWeather;
    const today = state.sevenDayForecast[0];
    if (!data || !today) {
      setSmartView(false);
      return;
    }

    setSmartView(true);
    triggerSmartInsightsEntrance();
    renderAirQualityCard();
    renderSunPathCard(data);
    renderInsightsComparisonCard(today, data);
  }

  function renderAirQualityCard() {
    const aqi = state.airQuality;
    const circumference = 301.59;

    if (!aqi || aqi.usAqi === null) {
      el.aqiValue.textContent = "N/A";
      el.aqiCategory.textContent = "Air quality unavailable";
      el.aqiBadge.textContent = "Unavailable";
      el.aqiBadge.className = "aqi-badge swi-pill";
      el.pm25Value.textContent = "N/A";
      el.pm10Value.textContent = "N/A";
      el.aqiAdvice.textContent = "Live particulate readings are not available for this location right now.";
      if (el.aqiGaugeCircle) {
        el.aqiGaugeCircle.setAttribute("stroke-dashoffset", String(circumference));
        el.aqiGaugeCircle.setAttribute("class", "swi-aqi-ring aqi-na");
      }
      return;
    }

    const score = Math.round(aqi.usAqi);
    const info = getAqiGuidance(score);

    el.aqiValue.textContent = String(score);
    el.aqiCategory.textContent = info.label;
    el.aqiBadge.textContent = info.label;
    el.aqiBadge.className = `aqi-badge swi-pill ${info.className}`;
    el.pm25Value.textContent = aqi.pm25 !== null ? `${aqi.pm25.toFixed(1)} µg/m³` : "N/A";
    el.pm10Value.textContent = aqi.pm10 !== null ? `${aqi.pm10.toFixed(1)} µg/m³` : "N/A";
    el.aqiAdvice.textContent = info.advice;

    if (el.aqiGaugeCircle) {
      const ratio = Math.min(1, Math.max(0.08, score / 300));
      const dashOffset = circumference * (1 - ratio);
      el.aqiGaugeCircle.setAttribute("stroke-dashoffset", dashOffset.toFixed(1));
      el.aqiGaugeCircle.setAttribute("class", `swi-aqi-ring ${info.className}`);
    }
  }

  function getAqiGuidance(score) {
    if (score <= 50) {
      return {
        label: "Good",
        className: "aqi-good",
        advice: "Clean, fresh air—ideal for outdoor runs, cycling, and open windows."
      };
    }
    if (score <= 100) {
      return {
        label: "Moderate",
        className: "aqi-moderate",
        advice: "Acceptable air quality; unusually sensitive individuals should pace intense outdoor exertion."
      };
    }
    if (score <= 150) {
      return {
        label: "Sensitive",
        className: "aqi-sensitive",
        advice: "Sensitive groups should reduce prolonged outdoor activity."
      };
    }
    return {
      label: "Unhealthy",
      className: "aqi-unhealthy",
      advice: "Limit outdoor exertion and consider keeping windows closed."
    };
  }

  function updateSunLandscapeTheme(progress, isDaytime) {
    const isDark = state.theme === "dark";
    let topColor = isDark ? "#0F1E46" : "#A9D2F5";
    let midColor = isDark ? "#23356E" : "#D9EAF2";
    let botColor = isDark ? "#4B4484" : "#EAF1FA";
    let starOpacity = isDark ? "0.45" : "0";

    if (!isDaytime) {
      topColor = isDark ? "#080F24" : "#293B56";
      midColor = isDark ? "#13204A" : "#465880";
      botColor = isDark ? "#382F6B" : "#7B729E";
      starOpacity = isDark ? "0.95" : "0.9";
    } else if (progress < 0.22) {
      topColor = isDark ? "#162652" : "#D9EAF2";
      midColor = isDark ? "#4C3B78" : "#FFD7A8";
      botColor = isDark ? "#F6B66B" : "#F6B66B";
      starOpacity = isDark ? "0.35" : "0";
    } else if (progress > 0.78) {
      topColor = isDark ? "#18234E" : "#CFC5E8";
      midColor = isDark ? "#5E437A" : "#FFD7A8";
      botColor = isDark ? "#EA8C55" : "#F6B66B";
      starOpacity = isDark ? "0.6" : "0.25";
    }

    el.swiSkyStopTop?.setAttribute("stop-color", topColor);
    el.swiSkyStopMid?.setAttribute("stop-color", midColor);
    el.swiSkyStopBot?.setAttribute("stop-color", botColor);
    el.swiNightStars?.setAttribute("opacity", starOpacity);
  }

  function renderSunPathCard(data) {
    const tz = data.timezone || 0;
    const rise = data.sys && data.sys.sunrise ? data.sys.sunrise : null;
    const set = data.sys && data.sys.sunset ? data.sys.sunset : null;

    if (!rise || !set || set <= rise) {
      el.sunPathRise.textContent = "N/A";
      el.sunPathSet.textContent = "N/A";
      el.daylightDuration.textContent = "N/A";
      el.sunPhaseLabel.textContent = "--";
      if (el.swiSunLocalTime) el.swiSunLocalTime.textContent = "--";
      if (el.swiRiseSummary) el.swiRiseSummary.textContent = "N/A";
      if (el.swiDaylightMetric) el.swiDaylightMetric.textContent = "N/A";
      if (el.swiSetSummary) el.swiSetSummary.textContent = "N/A";
      return;
    }

    const riseText = formatCityTimeOnly(rise, tz);
    const setText = formatCityTimeOnly(set, tz);
    const nowUnix = Math.floor(Date.now() / 1000);
    const localTimeText = formatCityTimeOnly(nowUnix, tz);

    el.sunPathRise.textContent = riseText;
    el.sunPathSet.textContent = setText;
    if (el.swiRiseSummary) el.swiRiseSummary.textContent = riseText;
    if (el.swiSetSummary) el.swiSetSummary.textContent = setText;
    if (el.swiSunLocalTime) el.swiSunLocalTime.textContent = localTimeText;

    const daylightSecs = set - rise;
    const hrs = Math.floor(daylightSecs / 3600);
    const mins = Math.round((daylightSecs % 3600) / 60);
    const daylightStr = `${hrs}h ${mins}m`;
    el.daylightDuration.textContent = `${daylightStr} daylight`;
    if (el.swiDaylightMetric) el.swiDaylightMetric.textContent = daylightStr;

    let progress = (nowUnix - rise) / daylightSecs;
    let isDaytime = true;

    if (nowUnix < rise) {
      progress = 0;
      isDaytime = false;
      el.sunPhaseLabel.textContent = "Before Sunrise";
    } else if (nowUnix > set) {
      progress = 1;
      isDaytime = false;
      el.sunPhaseLabel.textContent = "After Sunset";
    } else {
      el.sunPhaseLabel.textContent = `${Math.round(progress * 100)}% Daylight`;
    }

    // Quadratic Bezier curve matching M 34 134 Q 160 8 286 134
    const t = Math.max(0, Math.min(1, progress));
    const oneMinusT = 1 - t;
    const dotX = oneMinusT * oneMinusT * 34 + 2 * oneMinusT * t * 160 + t * t * 286;
    const dotY = oneMinusT * oneMinusT * 134 + 2 * oneMinusT * t * 8 + t * t * 134;

    if (el.swiSunIndicator) {
      el.swiSunIndicator.setAttribute("transform", `translate(${dotX.toFixed(1)}, ${dotY.toFixed(1)})`);
    } else if (el.sunArcDot) {
      el.sunArcDot.setAttribute("cx", dotX.toFixed(1));
      el.sunArcDot.setAttribute("cy", dotY.toFixed(1));
    }

    if (el.sunArcProgress) {
      el.sunArcProgress.setAttribute("stroke-dasharray", `${(t * 100).toFixed(1)} 100`);
    }

    updateSunLandscapeTheme(t, isDaytime);
  }

  function renderInsightsComparisonCard(today, currentData) {
    if (el.swiCompareChip) {
      el.swiCompareChip.className = "swi-compare-icon";
    }

    if (state.yesterdayWeather) {
      const diffC = today.tempMax - state.yesterdayWeather.tempMax;
      const diffDisplay = state.unit === "F" ? Math.round((diffC * 9) / 5) : Math.round(diffC);
      const absVal = Math.abs(diffDisplay);

      if (absVal === 0) {
        el.yesterdayBadge.textContent = "Same as Yesterday";
        el.yesterdayComparison.textContent = `Today's high (${formatTemp(today.tempMax)}) matches yesterday's peak temperature.`;
        el.swiCompareChip?.classList.add("is-neutral");
      } else if (diffDisplay > 0) {
        el.yesterdayBadge.textContent = `+${absVal}°${state.unit} Warmer`;
        el.yesterdayComparison.textContent = `Today's high (${formatTemp(today.tempMax)}) is ${absVal}°${state.unit} warmer than yesterday (${formatTemp(state.yesterdayWeather.tempMax)}).`;
      } else {
        el.yesterdayBadge.textContent = `-${absVal}°${state.unit} Cooler`;
        el.yesterdayComparison.textContent = `Today's high (${formatTemp(today.tempMax)}) is ${absVal}°${state.unit} cooler than yesterday (${formatTemp(state.yesterdayWeather.tempMax)}).`;
        el.swiCompareChip?.classList.add("is-cooler");
      }
    } else {
      el.yesterdayBadge.textContent = "Today's Outlook";
      el.yesterdayComparison.textContent = `Forecasted high of ${formatTemp(today.tempMax)} and low of ${formatTemp(today.tempMin)}.`;
      el.swiCompareChip?.classList.add("is-neutral");
    }

    const insightCards = [];

    if (typeof today.rainChance === "number") {
      if (today.rainChance >= 40 || today.rainSum >= 0.5) {
        insightCards.push({
          title: "Rain Probability",
          text: `${today.rainChance}% chance of rain (${today.rainSum.toFixed(1)} mm expected)—carry an umbrella.`,
          variant: "swi-tip-rain",
          icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"></path></svg>'
        });
      } else {
        insightCards.push({
          title: "Rain Probability",
          text: `Low ${today.rainChance}% precipitation risk today—clear travel conditions ahead.`,
          variant: "swi-tip-rain",
          icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg>'
        });
      }
    }

    const humidity = currentData?.main?.humidity;
    if (today.tempMax >= 27 || (typeof humidity === "number" && humidity <= 35)) {
      insightCards.push({
        title: "Hydration Reminder",
        text: `Warm peaks near ${formatTemp(today.tempMax)}—drink plenty of water and wear breathable layers.`,
        variant: "swi-tip-hydrate",
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg>'
      });
    } else if (today.tempMin <= 6) {
      insightCards.push({
        title: "Layering & Hydration",
        text: `Chilly lows around ${formatTemp(today.tempMin)}—dress in warm layers and stay hydrated.`,
        variant: "swi-tip-chill",
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M4.93 7.5l14.14 9M19.07 7.5L4.93 16.5"></path></svg>'
      });
    } else {
      insightCards.push({
        title: "Comfort & Hydration",
        text: `Balanced ${formatTemp(today.tempMin)}–${formatTemp(today.tempMax)} range—keep water handy for outdoor walks.`,
        variant: "swi-tip-comfort",
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M9 12l2 2 4-4"></path></svg>'
      });
    }

    const uvPeak = today.uvMax !== null ? today.uvMax : state.uvIndexNow;
    if (typeof uvPeak === "number") {
      if (uvPeak >= 6) {
        insightCards.push({
          title: "UV Protection",
          text: `High peak UV (${uvPeak.toFixed(1)})—apply SPF 30+ sunscreen and wear sunglasses midday.`,
          variant: "swi-tip-uv",
          icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"></path></svg>'
        });
      } else if (uvPeak >= 3) {
        insightCards.push({
          title: "UV Protection",
          text: `Moderate peak UV (${uvPeak.toFixed(1)})—sunglasses and shade help during peak noon hours.`,
          variant: "swi-tip-uv",
          icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2"></path></svg>'
        });
      } else {
        insightCards.push({
          title: "UV Protection",
          text: `Low UV exposure today (peak ${uvPeak.toFixed(1)})—minimal sun protection needed.`,
          variant: "swi-tip-uv",
          icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>'
        });
      }
    }

    el.insightTipsList.innerHTML = "";
    insightCards.forEach((item) => {
      const li = document.createElement("li");
      li.className = "swi-tip-card";

      const iconWrap = document.createElement("span");
      iconWrap.className = `swi-tip-icon ${item.variant}`;
      iconWrap.setAttribute("aria-hidden", "true");
      iconWrap.innerHTML = item.icon;

      const copy = document.createElement("div");
      copy.className = "swi-tip-copy";
      const strong = document.createElement("strong");
      strong.textContent = item.title;
      const span = document.createElement("span");
      span.textContent = item.text;
      copy.append(strong, span);

      li.append(iconWrap, copy);
      el.insightTipsList.appendChild(li);
    });
  }

  /* ========================================================================
     Interactive Weather Map (OpenStreetMap + OpenWeatherMap Layer Tiles)
     ======================================================================== */
  function renderWeatherMap() {
    if (!el.mapTileGrid || !el.mapPin || !el.mapEmptyOverlay) return;

    const loc = state.resolvedLocation;
    const apiKey = getApiKey();
    if (!loc || !apiKey) {
      el.mapEmptyOverlay.classList.remove("hidden");
      el.mapPin.classList.add("hidden");
      return;
    }

    el.mapEmptyOverlay.classList.add("hidden");
    el.mapPin.classList.remove("hidden");

    const zoom = state.mapZoom;
    const n = Math.pow(2, zoom);
    const xFloat = ((loc.lon + 180) / 360) * n;
    const latRad = (loc.lat * Math.PI) / 180;
    const yFloat = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;

    const centerTileX = Math.floor(xFloat);
    const centerTileY = Math.floor(yFloat);
    const fracX = xFloat - centerTileX;
    const fracY = yFloat - centerTileY;

    // Position the 768x768 grid so the city's exact lat/lon lands at viewport center
    const offsetX = (0.5 - fracX) * 256;
    const offsetY = (0.5 - fracY) * 256;
    el.mapTileGrid.style.transform = `translate(calc(-50% + ${offsetX.toFixed(1)}px), calc(-50% + ${offsetY.toFixed(1)}px))`;

    el.mapTileGrid.innerHTML = "";
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tileX = ((centerTileX + dx) % n + n) % n;
        const tileY = centerTileY + dy;

        const cell = document.createElement("div");
        cell.className = "map-tile-cell";

        if (tileY >= 0 && tileY < n) {
          const baseImg = document.createElement("img");
          baseImg.className = "map-tile-base";
          baseImg.alt = "";
          baseImg.src = `https://tile.openstreetmap.org/${zoom}/${tileX}/${tileY}.png`;

          const weatherImg = document.createElement("img");
          weatherImg.className = "map-tile-weather";
          weatherImg.alt = "";
          weatherImg.src = `https://tile.openweathermap.org/map/${state.mapLayer}/${zoom}/${tileX}/${tileY}.png?appid=${encodeURIComponent(apiKey)}`;

          cell.append(baseImg, weatherImg);
        }

        el.mapTileGrid.appendChild(cell);
      }
    }

    el.mapPin.style.left = "50%";
    el.mapPin.style.top = "50%";
    el.mapPinLabel.textContent = loc.country ? `${loc.name}, ${loc.country}` : loc.name;
    el.mapCityLabel.textContent = `${loc.name} (${loc.lat.toFixed(2)}°, ${loc.lon.toFixed(2)}°) • Zoom ${zoom}x`;
  }

  /* ========================================================================
     Favorite Cities Preview Cards & Recent Searches (LocalStorage)
     ======================================================================== */
  function getLocationKey(loc) {
    return `${loc.name.toLowerCase()}|${(loc.country || "").toLowerCase()}`;
  }

  function isCurrentCityFavorite() {
    if (!state.resolvedLocation) return false;
    return state.favorites.some((item) => isSameLocation(item, state.resolvedLocation));
  }

  function toggleCurrentFavorite() {
    if (!state.resolvedLocation) return;

    const exists = isCurrentCityFavorite();
    if (exists) {
      state.favorites = state.favorites.filter((item) => !isSameLocation(item, state.resolvedLocation));
      showToast(`Removed ${state.resolvedLocation.name} from favorites.`);
    } else {
      state.favorites = [state.resolvedLocation, ...state.favorites].slice(0, MAX_FAVORITE_CITIES);
      showToast(`Saved ${state.resolvedLocation.name} to favorite cities.`);
    }

    saveStoredList(STORAGE_KEYS.FAVORITES, state.favorites);
    updateFavoriteButtonUI();
    renderFavoritePreviewCards();
  }

  function updateFavoriteButtonUI() {
    const isFav = isCurrentCityFavorite();
    el.favoriteBtn.classList.toggle("is-favorite", isFav);
    el.favoriteBtn.setAttribute("aria-pressed", String(isFav));
    el.favoriteBtn.setAttribute("aria-label", isFav ? "Remove city from favorites" : "Add city to favorites");
    el.favoriteBtnText.textContent = isFav ? "Saved" : "Save";
  }

  function hydrateFavoritePreviews() {
    const apiKey = getApiKey();
    if (!apiKey || !navigator.onLine) return;

    state.favorites.forEach(async (fav) => {
      const key = getLocationKey(fav);
      if (state.favoritePreviews.has(key)) return;
      try {
        const url = `${API_ENDPOINTS.CURRENT}?lat=${fav.lat}&lon=${fav.lon}&units=metric&appid=${encodeURIComponent(apiKey)}`;
        const data = await fetchJson(url);
        const w = (data.weather && data.weather[0]) || { id: 800, description: "clear sky", icon: "01d" };
        state.favoritePreviews.set(key, {
          tempC: data.main.temp,
          condition: w.description,
          iconSrc: getWeatherIconAsset(w.id, w.icon).src
        });
        renderFavoritePreviewCards();
      } catch {
        // Ignore individual favorite preview fetch errors
      }
    });
  }

  function renderFavoritePreviewCards() {
    if (el.favoritesCountBadge) {
      el.favoritesCountBadge.textContent = String(state.favorites.length);
    }

    const hasFavs = state.favorites.length > 0;
    el.favoritesSection?.classList.toggle("hidden", !hasFavs);
    el.favoritesEmpty?.classList.add("hidden");
    el.favoritesGrid.classList.toggle("hidden", !hasFavs);
    if (!hasFavs) {
      el.favoritesGrid.innerHTML = "";
      return;
    }

    el.favoritesGrid.innerHTML = "";
    state.favorites.forEach((loc, idx) => {
      const preview = state.favoritePreviews.get(getLocationKey(loc));
      const isActive = state.resolvedLocation && isSameLocation(loc, state.resolvedLocation);

      const card = document.createElement("article");
      card.className = isActive ? "card fav-preview-card is-active" : "card fav-preview-card";
      card.setAttribute("role", "listitem");
      card.style.animationDelay = `${idx * 40}ms`;

      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "fav-preview-btn";
      loadBtn.addEventListener("click", () => {
        el.cityInput.value = loc.name;
        el.clearInputBtn.classList.remove("hidden");
        fetchWeatherByCoords(loc.lat, loc.lon, { name: loc.name, country: loc.country });
      });

      const left = document.createElement("div");
      const title = document.createElement("h3");
      title.className = "fav-preview-city";
      title.textContent = loc.country ? `${loc.name}, ${loc.country}` : loc.name;

      const cond = document.createElement("p");
      cond.className = "fav-preview-cond";
      cond.textContent = preview ? preview.condition : "Tap to load live weather";
      left.append(title, cond);

      const right = document.createElement("div");
      right.className = "fav-preview-right";
      if (preview) {
        const img = document.createElement("img");
        img.className = "fav-preview-icon";
        img.src = preview.iconSrc;
        img.alt = preview.condition;
        img.width = 38;
        img.height = 38;

        const temp = document.createElement("span");
        temp.className = "fav-preview-temp";
        temp.textContent = formatTemp(preview.tempC);
        right.append(img, temp);
      }

      loadBtn.append(left, right);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "fav-remove-btn";
      removeBtn.setAttribute("aria-label", `Remove ${loc.name} from favorites`);
      removeBtn.title = "Remove favorite";
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        state.favorites = state.favorites.filter((item) => !isSameLocation(item, loc));
        saveStoredList(STORAGE_KEYS.FAVORITES, state.favorites);
        updateFavoriteButtonUI();
        renderFavoritePreviewCards();
        showToast(`Removed ${loc.name} from favorites.`);
      });

      card.append(loadBtn, removeBtn);
      el.favoritesGrid.appendChild(card);
    });
  }

  function addToRecentCities(location) {
    const filtered = state.recent.filter((item) => !isSameLocation(item, location));
    state.recent = [location, ...filtered].slice(0, MAX_RECENT_CITIES);
    saveStoredList(STORAGE_KEYS.RECENT, state.recent);
    renderRecentList();
  }

  function renderRecentList() {
    const hasRecent = state.recent.length > 0;
    el.savedLists.classList.toggle("hidden", !hasRecent);
    el.recentBlock.classList.toggle("hidden", !hasRecent);
    el.recentList.innerHTML = "";

    state.recent.forEach((loc) => {
      const chip = document.createElement("div");
      chip.className = "city-chip";
      chip.setAttribute("role", "listitem");

      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "chip-load";
      loadBtn.textContent = loc.country ? `${loc.name}, ${loc.country}` : loc.name;
      loadBtn.addEventListener("click", () => {
        el.cityInput.value = loc.name;
        el.clearInputBtn.classList.remove("hidden");
        fetchWeatherByCoords(loc.lat, loc.lon, { name: loc.name, country: loc.country });
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "chip-remove";
      removeBtn.setAttribute("aria-label", `Remove ${loc.name}`);
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        state.recent = state.recent.filter((item) => !isSameLocation(item, loc));
        saveStoredList(STORAGE_KEYS.RECENT, state.recent);
        renderRecentList();
      });

      chip.append(loadBtn, removeBtn);
      el.recentList.appendChild(chip);
    });
  }

  function isSameLocation(a, b) {
    if (!a || !b) return false;
    const sameName = a.name.toLowerCase() === b.name.toLowerCase() && (a.country || "") === (b.country || "");
    const closeCoords = Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.05;
    return sameName || closeCoords;
  }

  /* ========================================================================
     Theme, Unit Conversion, Toast, & View State Helpers
     ======================================================================== */
  function applyTheme(theme) {
    state.theme = theme;
    el.html.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);

    const isDark = theme === "dark";
    el.themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    el.themeLabel.textContent = isDark ? "Light" : "Dark";
  }

  function setMobileNav(open) {
    el.navMenu.classList.toggle("open", open);
    el.navToggle.setAttribute("aria-expanded", String(open));
  }

  function setUnit(unit) {
    if (state.unit === unit) return;
    state.unit = unit;
    localStorage.setItem(STORAGE_KEYS.UNIT, unit);
    applyUnitButtons();

    if (state.currentWeather) {
      renderWeatherDashboard();
    }
    if (state.favorites.length > 0) {
      renderFavoritePreviewCards();
    }
    if (state.hourlyForecast.length > 0) {
      renderHourlyForecast();
      renderWeatherChart();
    }
    if (state.sevenDayForecast.length > 0) {
      renderSevenDayForecast();
      renderSmartInsights();
    }
    showToast(`Switched units to °${unit}.`);
  }

  function applyUnitButtons() {
    const isC = state.unit === "C";
    el.unitC.classList.toggle("active", isC);
    el.unitF.classList.toggle("active", !isC);
    el.unitC.setAttribute("aria-pressed", String(isC));
    el.unitF.setAttribute("aria-pressed", String(!isC));
  }

  function showViewState(view) {
    el.loadingState.classList.toggle("hidden", view !== "loading");
    el.errorState.classList.toggle("hidden", view !== "error");
    el.welcomeState.classList.toggle("hidden", view !== "welcome");
    el.weatherDashboard.classList.toggle("hidden", view !== "dashboard");

    if (view !== "dashboard") {
      setHourlyView(view === "loading" ? "loading" : "placeholder");
      setSevenDayView(view === "loading" ? "loading" : "placeholder");
      setAnalyticsView(false);
      setSmartView(false);
    }
  }

  function showError(title, message) {
    el.errorTitle.textContent = title;
    el.errorMessage.textContent = message;
    showViewState("error");
  }

  function showToast(message) {
    if (!el.toastContainer) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 2800);
  }

  /* ========================================================================
     Formatting, Clocks, Icons, Backgrounds, & Smart Suggestions
     ======================================================================== */
  function formatTemp(celsius) {
    const value = state.unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
    return `${Math.round(value)}°${state.unit}`;
  }

  function formatWindSpeed(metersPerSecond) {
    if (state.unit === "F") {
      const mph = metersPerSecond * 2.23694;
      return `${mph.toFixed(1)} mph`;
    }
    const kmh = metersPerSecond * 3.6;
    return `${kmh.toFixed(1)} km/h`;
  }

  function formatWindSpeedFromKmh(kmh) {
    if (state.unit === "F") {
      const mph = kmh * 0.621371;
      return `${mph.toFixed(1)} mph`;
    }
    return `${kmh.toFixed(1)} km/h`;
  }

  function degToCompass(deg) {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  }

  function degToCompassName(deg) {
    const names = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];
    return names[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  }

  function getUvCategory(uv) {
    if (uv < 3) return "Low";
    if (uv < 6) return "Moderate";
    if (uv < 8) return "High";
    if (uv < 11) return "Very High";
    return "Extreme";
  }

  function startCityClock(timezoneOffsetSeconds) {
    if (state.clockTimerId) {
      clearInterval(state.clockTimerId);
    }

    const updateClock = () => {
      const nowUnix = Math.floor(Date.now() / 1000);
      el.cityLocalTime.textContent = formatFullCityDateTime(nowUnix, timezoneOffsetSeconds);
    };

    updateClock();
    state.clockTimerId = setInterval(updateClock, 1000);
  }

  function getShiftedUtcDate(unixSeconds, timezoneOffsetSeconds) {
    return new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
  }

  function formatFullCityDateTime(unixSeconds, timezoneOffsetSeconds) {
    const d = getShiftedUtcDate(unixSeconds, timezoneOffsetSeconds);
    const datePart = d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    });
    const timePart = d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      timeZone: "UTC"
    });
    return `${datePart} • ${timePart}`;
  }

  function formatCityTimeOnly(unixSeconds, timezoneOffsetSeconds) {
    const d = getShiftedUtcDate(unixSeconds, timezoneOffsetSeconds);
    return d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC"
    });
  }

  function formatIsoClock(isoDateTime) {
    if (!isoDateTime || !isoDateTime.includes("T")) return "N/A";
    const timePart = isoDateTime.split("T")[1];
    const [hourStr, minStr] = timePart.split(":");
    const hour24 = parseInt(hourStr, 10);
    if (Number.isNaN(hour24)) return "N/A";
    const suffix = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${String(hour12).padStart(2, "0")}:${minStr} ${suffix}`;
  }

  function mapWmoWeatherCode(code, isNight = false) {
    if (code === 0) {
      return isNight
        ? { label: "Clear Night", src: "assets/images/clear-night.svg" }
        : { label: "Sunny", src: "assets/images/sunny.svg" };
    }
    if (code === 1 || code === 2) {
      return isNight
        ? { label: "Partly Cloudy", src: "assets/images/clear-night.svg" }
        : { label: "Partly Cloudy", src: "assets/images/partly-cloudy.svg" };
    }
    if (code === 3) return { label: "Cloudy", src: "assets/images/cloudy.svg" };
    if (code === 45 || code === 48) return { label: "Misty", src: "assets/images/mist.svg" };
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
      return { label: "Rainy", src: "assets/images/rainy.svg" };
    }
    if ([71, 73, 75, 77, 85, 86].includes(code)) {
      return { label: "Snowy", src: "assets/images/snowy.svg" };
    }
    if ([95, 96, 99].includes(code)) {
      return { label: "Stormy", src: "assets/images/stormy.svg" };
    }
    return { label: "Cloudy", src: "assets/images/cloudy.svg" };
  }

  function getWeatherIconAsset(conditionId, iconCode = "01d") {
    const isNight = iconCode.endsWith("n");

    if (conditionId >= 200 && conditionId < 300) {
      return { src: "assets/images/stormy.svg", theme: "stormy" };
    }
    if (conditionId >= 300 && conditionId < 600) {
      return { src: "assets/images/rainy.svg", theme: "rainy" };
    }
    if (conditionId >= 600 && conditionId < 700) {
      return { src: "assets/images/snowy.svg", theme: "snowy" };
    }
    if (conditionId >= 700 && conditionId < 800) {
      return { src: "assets/images/mist.svg", theme: "mist" };
    }
    if (conditionId === 800) {
      return isNight
        ? { src: "assets/images/clear-night.svg", theme: "clear-night" }
        : { src: "assets/images/sunny.svg", theme: "sunny" };
    }
    if (conditionId === 801 || conditionId === 802) {
      return isNight
        ? { src: "assets/images/clear-night.svg", theme: "clear-night" }
        : { src: "assets/images/partly-cloudy.svg", theme: "sunny" };
    }
    return { src: "assets/images/cloudy.svg", theme: "cloudy" };
  }

  function applyWeatherBackground(conditionId, iconCode) {
    const { theme } = getWeatherIconAsset(conditionId, iconCode);
    const bgClasses = [
      "weather-bg-default",
      "weather-bg-sunny",
      "weather-bg-clear-night",
      "weather-bg-cloudy",
      "weather-bg-rainy",
      "weather-bg-snowy",
      "weather-bg-stormy",
      "weather-bg-mist"
    ];
    el.body.classList.remove(...bgClasses);
    el.body.classList.add(`weather-bg-${theme}`);
  }

  function getWeatherTip(conditionId, tempCelsius, windSpeedMs) {
    if (conditionId >= 200 && conditionId < 300) {
      return "Thunderstorms ahead—stay indoors if possible, unplug sensitive electronics, and stay safe.";
    }
    if (conditionId >= 300 && conditionId < 600) {
      return "Rainy skies outside! Grab an umbrella and a waterproof jacket before heading out.";
    }
    if (conditionId >= 600 && conditionId < 700) {
      return "Snowy conditions—bundle up in warm layers, wear grippy footwear, and allow extra travel time.";
    }
    if (conditionId >= 700 && conditionId < 800) {
      return "Reduced visibility from mist or haze. Drive cautiously and keep headlights on low beam.";
    }
    if (tempCelsius >= 32) {
      return "High heat today—stay hydrated, wear breathable clothing, and seek shade during peak afternoon hours.";
    }
    if (tempCelsius <= 5) {
      return "Chilly air outside! Layer up with a warm coat, scarf, and gloves to stay comfortable.";
    }
    if (windSpeedMs >= 10) {
      return "Breezy conditions today—hold onto hats and consider a light windbreaker.";
    }
    if (conditionId === 800) {
      return "Clear, bright skies! A great day for an outdoor walk, fresh air, and soaking in some daylight.";
    }
    return "Mild and balanced skies ahead—make the most of your day whether indoors or outside!";
  }

  /* ========================================================================
     LocalStorage JSON Helpers
     ======================================================================== */
  function loadStoredList(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveStoredList(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
