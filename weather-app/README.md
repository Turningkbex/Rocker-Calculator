# Atmos Weather

A responsive weather dashboard built with vanilla HTML, CSS and JavaScript. It uses the free [Open-Meteo](https://open-meteo.com/) geocoding and forecast APIs; no API key, backend, build step or package installation is required.

## Features

- Current conditions, apparent temperature, humidity, wind direction and speed, and UV index
- 24-hour hourly forecast and seven-day outlook
- City search with location suggestions
- Optional browser geolocation
- Celsius/Fahrenheit switching
- Responsive layout for desktop and mobile
- Automatic local timezone handling

## Run locally

Open `index.html` in a modern browser. For geolocation support, serve the folder over localhost (browser geolocation generally requires HTTPS or localhost).

For example, with Python installed:

```bash
cd weather-app
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/ (root)** if deploying this folder as the repository root, or use the repository's root-level Pages setup and move these files to the root.
4. Save and wait for the Pages deployment.

Because this app currently lives in `/weather-app` inside the existing Rocker-Calculator repository, it can be viewed at the repository's Pages URL followed by `/weather-app/` when Pages is enabled for that repository.

## Data and privacy

Weather data and city search are requested directly from Open-Meteo in the browser. The app does not have an account system and does not send data to a custom server. Browser location is only requested after the user selects the location button.

Weather data: [Open-Meteo](https://open-meteo.com/).
