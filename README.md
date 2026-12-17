# WeatherWise – Smart Weather Forecast

A modern, responsive weather dashboard built with **HTML5**, **CSS3**, and **Vanilla JavaScript**, powered by live meteorological data from the **OpenWeatherMap API**.

**Live Demo:** https://samruddhideshmukh564-cell.github.io/Weather-App-/

## Features

- **Worldwide City Search**: Search any city globally with Enter key or Search button support via the OpenWeatherMap Geocoding API.
- **Current Weather Dashboard**: Highlighted current temperature, condition icon, feels-like temperature, min/max temperature, humidity, wind speed, atmospheric pressure, visibility, and city-local sunrise/sunset times.
- **5-Day Weather Forecast**: Daily high/low temperatures and representative daytime weather conditions aggregated from 3-hour forecast intervals.
- **Current Location (GPS + Fallback)**: Browser geolocation lookup with automatic IP-based location fallback (`ipwho.is` / `get.geojs.io`) if GPS times out on desktop/laptop devices.
- **Celsius / Fahrenheit Toggle**: Instant unit conversion (`°C` ↔ `°F`) persisted in `localStorage`.
- **Light & Dark Mode + Weather-Reactive Backgrounds**: Adaptive themes and dynamic sky gradients.
- **Smart Weather Tips**: Context-aware suggestions based on current temperature, wind, and weather conditions.
- **Favorites & Recent Searches**: Saved locally in your browser using `localStorage`.
- **City Local Date & Live Clock**: Real-time date and ticking clock adjusted to the searched city's timezone.
- **Responsive Navigation & Offline Handling**: Collapsible mobile menu, loading states, offline detection banner, and actionable error messages with retry support.

## Folder Structure

```text
weatherwise/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
├── assets/
│   └── images/
│       ├── logo.svg
│       ├── sunny.svg
│       ├── clear-night.svg
│       ├── partly-cloudy.svg
│       ├── cloudy.svg
│       ├── rainy.svg
│       ├── snowy.svg
│       ├── stormy.svg
│       └── mist.svg
└── README.md
```

## API Integration Instructions

1. Create a free account at [OpenWeatherMap](https://openweathermap.org/).
2. Go to **API Keys** in your account dashboard and generate or copy an active key (new keys can take 5–15 minutes to activate).
3. Open `js/script.js` and set `OPENWEATHER_API_KEY` on line 16:
   ```js
   const OPENWEATHER_API_KEY = "YOUR_ACTUAL_API_KEY_HERE";
   ```
4. Alternatively, leave the placeholder in `js/script.js` and enter your API key in the built-in setup prompt in the browser (stored locally in `localStorage`).
5. **Security Note**: If hosting publicly on GitHub Pages, avoid committing private keys directly without understanding that client-side keys are visible in the browser. For production apps, route requests through a serverless proxy (such as a Cloudflare Worker) that keeps the key in server-side environment secrets.

## Run Locally

WeatherWise is a pure static HTML/CSS/JS project (no `package.json` or `npm run dev` build step is required).

1. Navigate into `weatherwise/`:
   ```powershell
   cd weatherwise
   ```
2. Start it using any of the options below:
   - **Node.js (`npx serve`, recommended for browser geolocation):**
     ```powershell
     npx -y serve -l 5500
     ```
     Then open `http://localhost:5500`.
   - **Open directly in browser:**
     ```powershell
     start index.html
     ```
   - **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**.
   - **Python:**
     ```bash
     python -m http.server 5500
     ```

## Upload to GitHub

```powershell
cd weatherwise
git init
git add .
git commit -m "Initial commit: WeatherWise Smart Weather Forecast"
git branch -M main
git remote add origin https://github.com/samruddhideshmukh564-cell/Weather-App-.git
git push -u origin main
```

## Deploy with GitHub Pages

1. Push the contents of `weatherwise/` to GitHub so `index.html` is at the repository root on `main`.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes and open: https://samruddhideshmukh564-cell.github.io/Weather-App-/
6. If you update `css/style.css` or `js/script.js`, bump the query version (`?v=2`, `?v=3`, etc.) in `index.html` or hard-refresh (`Ctrl + Shift + R`) to bypass browser caching.
