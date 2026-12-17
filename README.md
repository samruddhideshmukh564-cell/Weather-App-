<div align="center">
  <img src="assets/images/logo.svg" alt="WeatherWise Logo" width="84" height="84" />
  <h1>WeatherWise – Smart Weather Forecast</h1>
  <p>
    <strong>A modern, responsive, framework-free weather dashboard built with HTML5, CSS3, and Vanilla JavaScript.</strong>
  </p>

  <p>
    <a href="https://samruddhideshmukh564-cell.github.io/Weather-App-/">
      <img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2563eb?style=for-the-badge&logo=githubpages&logoColor=white" alt="Live Demo" />
    </a>
    <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
    <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
    <img src="https://img.shields.io/badge/Vanilla%20JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000000" alt="Vanilla JavaScript" />
    <img src="https://img.shields.io/badge/API-OpenWeatherMap-eb6e4b?style=for-the-badge" alt="OpenWeatherMap API" />
  </p>

  <p>
    <a href="https://samruddhideshmukh564-cell.github.io/Weather-App-/">View Live Website</a> •
    <a href="#-features">Features</a> •
    <a href="#-run-locally">Run Locally</a> •
    <a href="#-api-integration">API Setup</a> •
    <a href="#-deploy-with-github-pages">Deployment</a>
  </p>
</div>

---

## 🌤️ Custom Weather Visuals

<div align="center">
  <table>
    <tr>
      <td align="center"><img src="assets/images/sunny.svg" width="48" alt="Sunny" /><br /><sub>Sunny</sub></td>
      <td align="center"><img src="assets/images/partly-cloudy.svg" width="48" alt="Partly Cloudy" /><br /><sub>Partly Cloudy</sub></td>
      <td align="center"><img src="assets/images/cloudy.svg" width="48" alt="Cloudy" /><br /><sub>Cloudy</sub></td>
      <td align="center"><img src="assets/images/rainy.svg" width="48" alt="Rainy" /><br /><sub>Rainy</sub></td>
      <td align="center"><img src="assets/images/snowy.svg" width="48" alt="Snowy" /><br /><sub>Snowy</sub></td>
      <td align="center"><img src="assets/images/stormy.svg" width="48" alt="Stormy" /><br /><sub>Stormy</sub></td>
      <td align="center"><img src="assets/images/mist.svg" width="48" alt="Mist" /><br /><sub>Mist / Fog</sub></td>
      <td align="center"><img src="assets/images/clear-night.svg" width="48" alt="Clear Night" /><br /><sub>Clear Night</sub></td>
    </tr>
  </table>
</div>

---

## ✨ Features

| Category | What WeatherWise Delivers |
| :--- | :--- |
| **🌍 Global City Search** | Search any city worldwide using Enter or the Search button, powered by the OpenWeatherMap Geocoding API. |
| **🌡️ Current Weather Highlight** | Large hero temperature display with condition badge, weather icon, feels-like, min/max, humidity, wind speed, pressure, visibility, and city-local sunrise/sunset times. |
| **📅 7-Day Interactive Forecast** | Next 7 days with Today highlighted, rain probability percentage, visual weekly temperature bar, and clickable day-detail view (feels-like, wind, UV index, sunrise/sunset). |
| **📍 Smart Location Lookup** | One-click browser GPS detection with automatic IP-based geolocation fallback (`ipwho.is` / `get.geojs.io`) if GPS times out on desktop/laptop devices. |
| **🔄 Instant Unit Toggle** | Switch seamlessly between **Celsius (`°C` / `km/h`)** and **Fahrenheit (`°F` / `mph`)** with zero extra API calls. |
| **🎨 Light, Dark & Weather Themes** | Light/Dark mode toggle paired with dynamic sky gradients that adapt to sunny, clear-night, cloudy, rainy, snowy, stormy, and misty conditions. |
| **🕒 Live City Clock & Tips** | Real-time ticking local date/time adjusted to the searched city's timezone, plus condition-based weather tips. |
| **💾 LocalStorage Persistence** | Saves favorite cities, recent searches, preferred temperature unit, and Light/Dark theme directly in your browser. |
| **📱 Mobile-First & Resilient** | Responsive Flexbox/Grid layout with a collapsible mobile navbar, offline connection banner, loading spinner, and retryable error states. |

---

## 🔌 APIs & Tech Stack

- **Frontend**: Pure **HTML5**, **CSS3** (Flexbox, Grid, CSS Custom Properties, Media Queries), and **Vanilla JavaScript** (ES6+ `fetch`, `Promise.all`, `localStorage`, Geolocation API).
- **Weather APIs**:
  - OpenWeatherMap **Geocoding API** (`/geo/1.0/direct` & `/geo/1.0/reverse`)
  - OpenWeatherMap **Current Weather API** (`/data/2.5/weather`)
  - Open-Meteo **7-Day Daily Forecast API** (`https://api.open-meteo.com/v1/forecast`)
- **Geolocation Fallback**: `ipwho.is` and `get.geojs.io` (used only when browser geolocation times out or is unavailable).

---

## 📁 Project Structure

```text
weatherwise/
├── index.html                  # Semantic HTML5 layout & responsive navbar
├── css/
│   └── style.css               # Mobile-first CSS3, Light/Dark & weather themes
├── js/
│   └── script.js               # API fetching, forecast aggregation, UI & LocalStorage
├── assets/
│   └── images/                 # Brand logo & custom SVG weather icons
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

---

## 🔑 API Integration

1. Create a free account at [OpenWeatherMap](https://openweathermap.org/).
2. Copy an active key from **My API Keys** (new keys can take 5–15 minutes to activate).
3. Open `js/script.js` and update `OPENWEATHER_API_KEY` on line 16:
   ```js
   const OPENWEATHER_API_KEY = "YOUR_ACTUAL_API_KEY_HERE";
   ```
4. Alternatively, leave the placeholder in `js/script.js` and paste your key directly into the app's built-in browser prompt (saved to `localStorage`).

> **Security Tip:** Because GitHub Pages serves static client-side files, any key placed directly in `js/script.js` is visible to visitors and triggers GitHub Secret Scanning unless explicitly allowed. For production projects, store the key in a serverless proxy (e.g., Cloudflare Workers) instead.

---

## 🚀 Run Locally

WeatherWise requires **no build tools, frameworks, or `package.json`** (`npm run dev` is not needed).

```powershell
cd weatherwise
npx -y serve -l 5500
```

Then open **`http://localhost:5500`** in your browser.

<details>
<summary>Other ways to run locally</summary>

- **Open directly in your default browser:**
  ```powershell
  cd weatherwise
  start index.html
  ```
- **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**.
- **Python:**
  ```bash
  cd weatherwise
  python -m http.server 5500
  ```

</details>

---

## 🌐 Upload to GitHub & Deploy with GitHub Pages

<details>
<summary>Git upload commands</summary>

```powershell
cd weatherwise
git init
git add .
git commit -m "Initial commit: WeatherWise Smart Weather Forecast"
git branch -M main
git remote add origin https://github.com/samruddhideshmukh564-cell/Weather-App-.git
git push -u origin main
```

</details>

1. Ensure the contents of `weatherwise/` (with `index.html` at the root) are pushed to the `main` branch.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Choose branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Open the live site: **https://samruddhideshmukh564-cell.github.io/Weather-App-/**
6. When updating `css/style.css` or `js/script.js`, increment the cache-busting query string (`?v=2`, `?v=3`, etc.) in `index.html` so browsers load fresh assets immediately.

---

<div align="center">
  <sub>Built with ❤️ using HTML5, CSS3, and Vanilla JavaScript • Weather data by <a href="https://openweathermap.org/">OpenWeatherMap</a></sub>
</div>
