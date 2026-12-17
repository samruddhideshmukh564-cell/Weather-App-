/* ==========================================================================
   WeatherWise – Smart Weather Forecast
   Vanilla JavaScript Application Logic & OpenWeatherMap API Integration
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
    SEVEN_DAY: "https://api.open-meteo.com/v1/forecast"
  };

  const STORAGE_KEYS = {
    THEME: "weatherwise_theme",
    UNIT: "weatherwise_unit",
    FAVORITES: "weatherwise_favorites",
    RECENT: "weatherwise_recent",
    API_KEY: "weatherwise_api_key",
    WELCOME_SESSION: "weatherwise_welcomed"
  };

  const MAX_RECENT_CITIES = 6;
  const MAX_FAVORITE_CITIES = 10;

  // Application State
  const state = {
    unit: localStorage.getItem(STORAGE_KEYS.UNIT) === "F" ? "F" : "C",
    theme: localStorage.getItem(STORAGE_KEYS.THEME) === "dark" ? "dark" : "light",
    favorites: loadStoredList(STORAGE_KEYS.FAVORITES),
    recent: loadStoredList(STORAGE_KEYS.RECENT),
    currentWeather: null,
    hourlyForecast: [],
    sevenDayForecast: [],
    selectedSevenDayIndex: 0,
    resolvedLocation: null,
    lastRequest: null,
    clockTimerId: null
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
    offlineBanner: document.getElementById("offlineBanner"),

    searchForm: document.getElementById("searchForm"),
    cityInput: document.getElementById("cityInput"),
    clearInputBtn: document.getElementById("clearInputBtn"),
    searchBtn: document.getElementById("searchBtn"),
    geoBtn: document.getElementById("geoBtn"),
    unitC: document.getElementById("unitC"),
    unitF: document.getElementById("unitF"),

    savedLists: document.getElementById("savedLists"),
    favoritesBlock: document.getElementById("favoritesBlock"),
    favoritesList: document.getElementById("favoritesList"),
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
    favoriteBtn: document.getElementById("favoriteBtn"),
    favoriteBtnText: document.querySelector(".favorite-btn-text"),
    currentTemp: document.getElementById("currentTemp"),
    weatherCondition: document.getElementById("weatherCondition"),
    weatherDescription: document.getElementById("weatherDescription"),
    currentIcon: document.getElementById("currentIcon"),
    weatherTip: document.getElementById("weatherTip"),

    feelsLike: document.getElementById("feelsLike"),
    tempMinMax: document.getElementById("tempMinMax"),
    humidity: document.getElementById("humidity"),
    windSpeed: document.getElementById("windSpeed"),
    pressure: document.getElementById("pressure"),
    visibility: document.getElementById("visibility"),
    sunrise: document.getElementById("sunrise"),
    sunset: document.getElementById("sunset"),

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
    detailSunTimes: document.getElementById("detailSunTimes")
  };

  /* ========================================================================
     Initialization
     ======================================================================== */
  function init() {
    applyTheme(state.theme);
    initIntroWelcome();
    applyUnitButtons();
    updateOnlineStatus();
    renderSavedLists();
    bindEvents();

    const apiKey = getApiKey();
    if (!apiKey) {
      el.apiKeyNotice.classList.remove("hidden");
      showViewState("welcome");
      return;
    }

    // Load most recent city automatically if available; otherwise show welcome prompt
    if (state.recent.length > 0) {
      const latest = state.recent[0];
      fetchWeatherByCoords(latest.lat, latest.lon, {
        name: latest.name,
        country: latest.country
      });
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

  function bindEvents() {
    // Theme toggle
    el.themeToggle.addEventListener("click", () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
    });

    // Mobile navigation toggle
    el.navToggle.addEventListener("click", () => {
      const isExpanded = el.navToggle.getAttribute("aria-expanded") === "true";
      setMobileNav(!isExpanded);
    });

    el.navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        el.navLinks.forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
        setMobileNav(false);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setMobileNav(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 768) {
        setMobileNav(false);
      }
    });

    // Online / Offline listeners
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);

    // Search form submission (supports Enter key and Search button)
    el.searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = el.cityInput.value.trim();
      if (!query) {
        showError("Enter a City Name", "Please type a city name (for example: London, Tokyo, or Paris) to search.");
        el.cityInput.focus();
        return;
      }
      fetchWeatherByCity(query);
    });

    // Clear search input button visibility
    el.cityInput.addEventListener("input", () => {
      el.clearInputBtn.classList.toggle("hidden", el.cityInput.value.length === 0);
    });

    el.clearInputBtn.addEventListener("click", () => {
      el.cityInput.value = "";
      el.clearInputBtn.classList.add("hidden");
      el.cityInput.focus();
    });

    // Geolocation button
    el.geoBtn.addEventListener("click", handleGeolocation);

    // Temperature unit switch
    el.unitC.addEventListener("click", () => setUnit("C"));
    el.unitF.addEventListener("click", () => setUnit("F"));

    // Favorite toggle button
    el.favoriteBtn.addEventListener("click", toggleCurrentFavorite);

    // Clear recent searches
    el.clearRecentBtn.addEventListener("click", () => {
      state.recent = [];
      saveStoredList(STORAGE_KEYS.RECENT, state.recent);
      renderSavedLists();
    });

    // Retry failed request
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

    // Retry 7-day forecast independently if it failed
    if (el.sevenDayRetryBtn) {
      el.sevenDayRetryBtn.addEventListener("click", () => {
        if (state.resolvedLocation) {
          fetchSevenDayForecast(state.resolvedLocation.lat, state.resolvedLocation.lon);
        }
      });
    }

    // Optional UI API key form for quick local testing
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
     Weather Data Fetching (Geocoding + Current + 5-Day Forecast)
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
      const geoResults = await fetchJson(geoUrl);

      if (!Array.isArray(geoResults) || geoResults.length === 0) {
        showError(
          "City Not Found",
          `We couldn't find "${cityQuery}". Check the spelling or include a country code (e.g., "Paris, FR").`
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
      let locationMeta = labelOverride;

      if (!locationMeta) {
        try {
          const reverseUrl = `${API_ENDPOINTS.GEO_REVERSE}?lat=${lat}&lon=${lon}&limit=1&appid=${encodeURIComponent(apiKey)}`;
          const reverseResults = await fetchJson(reverseUrl);
          if (Array.isArray(reverseResults) && reverseResults.length > 0) {
            locationMeta = {
              name: reverseResults[0].name,
              country: reverseResults[0].country,
              state: reverseResults[0].state || ""
            };
          }
        } catch {
          // Reverse geocoding is optional; Current Weather API also returns name & country
        }
      }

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
      .then((result) => ({ ok: true, days: result.days, hours: result.hours }))
      .catch((err) => ({ ok: false, err }));

    const [currentData, forecastResult] = await Promise.all([
      fetchJson(currentUrl),
      forecastPromise
    ]);

    const resolvedName = (locationMeta && locationMeta.name) || currentData.name || "Unknown City";
    const resolvedCountry = (locationMeta && locationMeta.country) || (currentData.sys && currentData.sys.country) || "";

    state.currentWeather = currentData;
    state.resolvedLocation = {
      name: resolvedName,
      country: resolvedCountry,
      lat: currentData.coord ? currentData.coord.lat : lat,
      lon: currentData.coord ? currentData.coord.lon : lon
    };

    el.apiKeyNotice.classList.add("hidden");
    addToRecentCities(state.resolvedLocation);
    renderWeatherDashboard();
    showViewState("dashboard");

    if (forecastResult.ok && forecastResult.hours.length > 0) {
      state.hourlyForecast = forecastResult.hours;
      renderHourlyForecast();
    } else {
      state.hourlyForecast = [];
      showHourlyError(forecastResult.err);
    }

    if (forecastResult.ok && forecastResult.days.length > 0) {
      state.sevenDayForecast = forecastResult.days;
      state.selectedSevenDayIndex = 0;
      renderSevenDayForecast();
    } else {
      state.sevenDayForecast = [];
      showSevenDayError(forecastResult.err);
    }
  }

  async function fetchSevenDayData(lat, lon) {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: "temperature_2m,weather_code",
      hourly: "temperature_2m,weather_code,precipitation_probability,is_day",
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
      forecast_days: "7"
    });

    const data = await fetchJson(`${API_ENDPOINTS.SEVEN_DAY}?${params.toString()}`);
    const days = buildSevenDayForecast(data);
    const hours = buildHourlyForecast(data);
    if (!days.length) {
      throw new Error("SEVEN_DAY_EMPTY");
    }
    return { days, hours };
  }

  async function fetchSevenDayForecast(lat, lon) {
    setHourlyView("loading");
    setSevenDayView("loading");
    try {
      const { days, hours } = await fetchSevenDayData(lat, lon);
      state.hourlyForecast = hours;
      state.sevenDayForecast = days;
      state.selectedSevenDayIndex = 0;
      renderHourlyForecast();
      renderSevenDayForecast();
    } catch (err) {
      state.hourlyForecast = [];
      state.sevenDayForecast = [];
      showHourlyError(err);
      showSevenDayError(err);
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
        "Could not reach OpenWeatherMap servers. Please check your internet connection and try again."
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
     Browser Geolocation (with IP Geolocation Fallback on Timeout/Unavailable)
     ======================================================================== */
  async function fetchApproximateIpLocation() {
    const providers = [
      {
        url: "https://ipwho.is/",
        parse: (d) => (d && d.success !== false && typeof d.latitude === "number" && typeof d.longitude === "number")
          ? { lat: d.latitude, lon: d.longitude, name: d.city, country: d.country_code }
          : null
      },
      {
        url: "https://get.geojs.io/v1/ip/geo.json",
        parse: (d) => {
          const lat = parseFloat(d && d.latitude);
          const lon = parseFloat(d && d.longitude);
          return (!Number.isNaN(lat) && !Number.isNaN(lon))
            ? { lat, lon, name: d.city, country: d.country_code }
            : null;
        }
      }
    ];

    for (const provider of providers) {
      try {
        const data = await fetchJson(provider.url);
        const parsed = provider.parse(data);
        if (parsed) return parsed;
      } catch {
        // Try next fallback provider
      }
    }
    return null;
  }

  function handleGeolocation() {
    state.lastRequest = { type: "geo" };

    if (!navigator.geolocation) {
      showError(
        "Geolocation Unsupported",
        "Your browser does not support location detection. Please search for a city manually."
      );
      return;
    }

    showViewState("loading");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        fetchWeatherByCoords(latitude, longitude);
      },
      async (geoError) => {
        if (geoError.code === geoError.PERMISSION_DENIED) {
          const fileHint = window.location.protocol === "file:"
            ? " Note: opening via file:// can block location access—serve via localhost or allow location in browser settings."
            : "";
          showError(
            "Location Permission Denied",
            `Location access was denied. Enable location permissions in your browser/Windows settings or search by city name.${fileHint}`
          );
          return;
        }

        // On desktop/Windows laptops, GPS often times out or is unavailable; try IP-based fallback
        const ipLoc = await fetchApproximateIpLocation();
        if (ipLoc) {
          const label = ipLoc.name ? { name: ipLoc.name, country: ipLoc.country || "" } : null;
          fetchWeatherByCoords(ipLoc.lat, ipLoc.lon, label);
          return;
        }

        let message = "Unable to access your current location. Please search for a city manually.";
        if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          message = "Location information is unavailable right now. Please turn on Windows Location Services or search by city name.";
        } else if (geoError.code === geoError.TIMEOUT) {
          message = "Location lookup timed out. Please enable Windows Location Services, try again, or search by city name.";
        }
        showError("Location Unavailable", message);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }
    );
  }

  /* ========================================================================
     Rendering Current Weather Dashboard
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

    // Live local time for the searched city
    startCityClock(data.timezone || 0);

    // Current temperature & condition
    el.currentTemp.textContent = formatTemp(data.main.temp);
    el.weatherCondition.textContent = weatherInfo.main;
    el.weatherDescription.textContent = weatherInfo.description;

    const iconAsset = getWeatherIconAsset(weatherInfo.id, weatherInfo.icon);
    el.currentIcon.src = iconAsset.src;
    el.currentIcon.alt = weatherInfo.description;

    // Dynamic weather-reactive background
    applyWeatherBackground(weatherInfo.id, weatherInfo.icon);

    // Weather-based motivational suggestion
    el.weatherTip.textContent = getWeatherTip(weatherInfo.id, data.main.temp, data.wind ? data.wind.speed : 0);

    // Detailed metrics
    el.feelsLike.textContent = formatTemp(data.main.feels_like);
    el.tempMinMax.textContent = `${formatTemp(data.main.temp_min)} / ${formatTemp(data.main.temp_max)}`;
    el.humidity.textContent = `${data.main.humidity}%`;
    el.windSpeed.textContent = formatWindSpeed(data.wind ? data.wind.speed : 0);
    el.pressure.textContent = `${data.main.pressure} hPa`;
    el.visibility.textContent = typeof data.visibility === "number"
      ? `${(data.visibility / 1000).toFixed(1)} km`
      : "N/A";

    const tz = data.timezone || 0;
    el.sunrise.textContent = data.sys && data.sys.sunrise ? formatCityTimeOnly(data.sys.sunrise, tz) : "N/A";
    el.sunset.textContent = data.sys && data.sys.sunset ? formatCityTimeOnly(data.sys.sunset, tz) : "N/A";

    updateFavoriteButtonUI();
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
     7-Day Weather Forecast (Open-Meteo Daily API + Interactive Selection)
     ======================================================================== */
  function buildSevenDayForecast(apiData) {
    if (!apiData || !apiData.daily || !Array.isArray(apiData.daily.time)) {
      return [];
    }

    const daily = apiData.daily;
    const count = Math.min(7, daily.time.length);
    const days = [];

    for (let i = 0; i < count; i++) {
      const isoDate = daily.time[i];
      const maxT = Number(daily.temperature_2m_max && daily.temperature_2m_max[i]);
      const minT = Number(daily.temperature_2m_min && daily.temperature_2m_min[i]);
      if (Number.isNaN(maxT) || Number.isNaN(minT)) continue;

      const parsedDate = new Date(`${isoDate}T00:00:00Z`);
      const dayName = i === 0
        ? "Today"
        : parsedDate.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
      const shortDayName = i === 0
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
        index: i,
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

    return days;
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

      // Day & Date Header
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

      // Weather Icon & Condition
      const iconImg = document.createElement("img");
      iconImg.className = "seven-day-icon";
      iconImg.src = day.iconSrc;
      iconImg.alt = day.conditionLabel;
      iconImg.width = 48;
      iconImg.height = 48;

      const condEl = document.createElement("span");
      condEl.className = "seven-day-cond";
      condEl.textContent = day.conditionLabel;

      // Rain Probability Pill
      const rainEl = document.createElement("span");
      rainEl.className = "seven-day-rain";
      rainEl.setAttribute("aria-label", `Rain probability ${day.rainChance}%`);
      rainEl.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
        </svg>
        <span>${day.rainChance}%</span>
      `;

      // Visual Temperature Range Bar + Min/Max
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
    el.detailSunTimes.textContent = `${day.sunrise} / ${day.sunset}`;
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

  /* ========================================================================
     Favorites & Recent Cities (LocalStorage)
     ======================================================================== */
  function isCurrentCityFavorite() {
    if (!state.resolvedLocation) return false;
    return state.favorites.some((item) => isSameLocation(item, state.resolvedLocation));
  }

  function toggleCurrentFavorite() {
    if (!state.resolvedLocation) return;

    const exists = isCurrentCityFavorite();
    if (exists) {
      state.favorites = state.favorites.filter((item) => !isSameLocation(item, state.resolvedLocation));
    } else {
      state.favorites = [state.resolvedLocation, ...state.favorites].slice(0, MAX_FAVORITE_CITIES);
    }

    saveStoredList(STORAGE_KEYS.FAVORITES, state.favorites);
    updateFavoriteButtonUI();
    renderSavedLists();
  }

  function updateFavoriteButtonUI() {
    const isFav = isCurrentCityFavorite();
    el.favoriteBtn.classList.toggle("is-favorite", isFav);
    el.favoriteBtn.setAttribute("aria-pressed", String(isFav));
    el.favoriteBtn.setAttribute("aria-label", isFav ? "Remove city from favorites" : "Add city to favorites");
    el.favoriteBtnText.textContent = isFav ? "Saved" : "Save";
  }

  function addToRecentCities(location) {
    const filtered = state.recent.filter((item) => !isSameLocation(item, location));
    state.recent = [location, ...filtered].slice(0, MAX_RECENT_CITIES);
    saveStoredList(STORAGE_KEYS.RECENT, state.recent);
    renderSavedLists();
  }

  function renderSavedLists() {
    const hasFavs = state.favorites.length > 0;
    const hasRecent = state.recent.length > 0;

    el.savedLists.classList.toggle("hidden", !hasFavs && !hasRecent);
    el.favoritesBlock.classList.toggle("hidden", !hasFavs);
    el.recentBlock.classList.toggle("hidden", !hasRecent);

    renderChipList(el.favoritesList, state.favorites, (loc) => {
      state.favorites = state.favorites.filter((item) => !isSameLocation(item, loc));
      saveStoredList(STORAGE_KEYS.FAVORITES, state.favorites);
      updateFavoriteButtonUI();
      renderSavedLists();
    });

    renderChipList(el.recentList, state.recent, (loc) => {
      state.recent = state.recent.filter((item) => !isSameLocation(item, loc));
      saveStoredList(STORAGE_KEYS.RECENT, state.recent);
      renderSavedLists();
    });
  }

  function renderChipList(container, items, onRemove) {
    container.innerHTML = "";
    items.forEach((loc) => {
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
        onRemove(loc);
      });

      chip.append(loadBtn, removeBtn);
      container.appendChild(chip);
    });
  }

  function isSameLocation(a, b) {
    if (!a || !b) return false;
    const sameName = a.name.toLowerCase() === b.name.toLowerCase() && (a.country || "") === (b.country || "");
    const closeCoords = Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.05;
    return sameName || closeCoords;
  }

  /* ========================================================================
     Theme, Unit Conversion, & View State Helpers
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
    if (state.hourlyForecast.length > 0) {
      renderHourlyForecast();
    }
    if (state.sevenDayForecast.length > 0) {
      renderSevenDayForecast();
    }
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
    }
  }

  function showError(title, message) {
    el.errorTitle.textContent = title;
    el.errorMessage.textContent = message;
    showViewState("error");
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
      return { src: "assets/images/partly-cloudy.svg", theme: isNight ? "clear-night" : "sunny" };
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

  // Start WeatherWise
  document.addEventListener("DOMContentLoaded", init);
})();
