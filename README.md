# Atmos — Weather for the way you live

Atmos is a responsive weather dashboard built with React. It brings current conditions, forecasts, air quality, and weather insights together in a polished interface designed for desktop and mobile.

Weather and air-quality data are fetched directly from [Open-Meteo](https://open-meteo.com/); city search uses its geocoding service. The map uses [OpenStreetMap](https://www.openstreetmap.org/). **No backend, account, or API key is required.**

## Features

- **Live conditions:** Temperature, feels-like temperature, daily high and low, sunrise, sunset, and local city time.
- **City search:** Search geocoded locations by city name, with region and country; use keyboard navigation or your device location.
- **Forecasts:** Scrollable 24-hour forecast, expandable 7-day forecast, and interactive temperature, precipitation, wind, and weekly temperature charts.
- **Weather details:** Humidity, wind direction and speed, UV index, visibility, pressure, dew point, and cloud cover.
- **Air quality:** AQI and available PM2.5, PM10, ozone, nitrogen dioxide, and carbon monoxide readings, with health guidance.
- **Weather map:** Interactive OpenStreetMap view with a selected-location marker, zoom controls, and attribution. Live weather overlays are not included because they require a separate map-layer API.
- **Saved locations:** Save, remove, and quickly switch between favorite cities.
- **Personal settings:** Light and dark themes, Celsius/Fahrenheit, wind-speed units, and 12/24-hour time.
- **Weather insights:** Rule-based summaries drawn from the available forecast data.
- **Responsive and accessible UI:** Compact mobile navigation, loading and error states, keyboard-friendly search, and reduced-motion support.

> Open-Meteo does not provide official severe-weather alert bulletins in this app. Atmos indicates this limitation rather than presenting unverified alerts.

## Preview

The app opens on the dashboard for Ambala, India. Forecasts are live data, not sample weather. Search for another city or use **Current location** to explore a different place.

## Getting started

### Requirements

- Node.js 18 or later
- npm

### Install and run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

### Other commands

```bash
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build locally
npm run lint     # Run ESLint
```

## Data sources and privacy

- Forecasts are requested from the Open-Meteo Forecast API.
- City search uses the Open-Meteo Geocoding API.
- Air-quality readings use the Open-Meteo Air Quality API. If a reading is unavailable, Atmos displays it as unavailable instead of estimating it.
- Map tiles are provided by OpenStreetMap contributors.
- Saved locations, theme, units, and time-format preferences are stored in the browser's `localStorage`.
- Weather requests are made from the frontend. The project does not include a server or send data to a project-owned backend.
- Using **Current location** asks the browser for location permission. Location access is optional; city search works without it.

Availability of weather, air-quality, and map data depends on the external providers and an internet connection.

## Built with

- React 19 and Vite
- JavaScript (ES modules)
- Tailwind CSS 4 and custom CSS
- React Router
- Recharts
- Leaflet and React Leaflet
- Lucide React
- Framer Motion
- Open-Meteo and OpenStreetMap

## Project structure

```text
src/
├── components/
│   └── WeatherMap.jsx       # Interactive OpenStreetMap
├── App.jsx                  # Routes, pages, and dashboard UI
├── WeatherProvider.jsx      # Weather, preferences, and saved-location state
├── weatherService.js        # Open-Meteo requests and weather-code helpers
├── useWeather.js            # Weather context hook
├── weather-context.js       # Shared React context
├── index.css                # Tailwind import and responsive app styling
└── main.jsx                 # React entry point
```

## Contributing

Contributions and suggestions are welcome. For changes, please run `npm run lint` and `npm run build` before opening a pull request.
