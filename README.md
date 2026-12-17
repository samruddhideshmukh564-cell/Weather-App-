# WeatherWise – Smart Weather Forecast

A modern, responsive weather dashboard built with **HTML5**, **CSS3**, and **Vanilla JavaScript**, powered by live meteorological data from the **OpenWeatherMap API**.

## Features

- **Worldwide City Search**: Search any city globally with Enter key or Search button support via the OpenWeatherMap Geocoding API.
- **Current Weather Dashboard**: Highlighted current temperature, condition icon, feels-like temperature, min/max temperature, humidity, wind speed, atmospheric pressure, visibility, and city-local sunrise/sunset times.
- **5-Day Weather Forecast**: Daily high/low temperatures and representative daytime weather conditions aggregated from 3-hour forecast intervals.
- **Current Location (GPS)**: One-click browser geolocation lookup.
- **Celsius / Fahrenheit Toggle**: Instant unit conversion (`°C` ↔ `°F`) persisted in `localStorage`.
- **Light & Dark Mode + Weather-Reactive Backgrounds**: Adaptive themes and dynamic sky gradients.
- **Favorites & Recent Searches**: Saved locally in your browser using `localStorage`.
- **City Local Date & Live Clock**: Real-time date and ticking clock adjusted to the searched city's timezone.
- **Offline & Error Handling**: Clear loading states, offline detection banner, and actionable error messages.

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
2. Go to **API Keys** in your account dashboard and generate or copy an active key (note: new keys can take 5–15 minutes to activate).
3. Open `js/script.js` and replace `YOUR_OPENWEATHERMAP_API_KEY` on line 14:
   ```js
   const OPENWEATHER_API_KEY = "YOUR_ACTUAL_API_KEY_HERE";
   ```
4. Alternatively, you can open the app in your browser and enter your API key in the setup prompt (saved in browser `localStorage` for quick local testing).

## Run Locally

1. Clone or download the `weatherwise` folder.
2. Open `weatherwise/index.html` directly in a browser, or serve it with a local static server (recommended so geolocation works smoothly on `localhost`):
   - **VS Code Live Server**: Right-click `index.html` → **Open with Live Server**.
   - **Python**:
     ```bash
     cd weatherwise
     python -m http.server 5500
     ```
     Then open `http://localhost:5500`.

## Upload to GitHub

```bash
cd weatherwise
git init
git add .
git commit -m "Initial commit: WeatherWise Smart Weather Forecast"
git branch -M main
git remote add origin https://github.com/<your-username>/weatherwise.git
git push -u origin main
```

## Deploy with GitHub Pages

1. Push the repository to GitHub (make sure `index.html` is at the repository root).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes and open the published URL (`https://<your-username>.github.io/weatherwise/`).
