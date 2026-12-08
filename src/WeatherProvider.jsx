import { useCallback, useEffect, useState } from "react";
import { DEFAULT_LOCATION, fetchWeather } from "./weatherService";
import WeatherContext from "./weather-context";

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialTheme() {
  const savedTheme = localStorage.getItem("atmos-theme");
  if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function WeatherProvider({ children }) {
  const [initialLocation] = useState(
    () => readStorage("atmos-location", DEFAULT_LOCATION),
  );
  const [location, setLocation] = useState(initialLocation);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(getInitialTheme);
  const [unit, setUnit] = useState(
    () => localStorage.getItem("atmos-unit") || "celsius",
  );
  const [windUnit, setWindUnit] = useState(
    () => localStorage.getItem("atmos-wind-unit") || "kmh",
  );
  const [timeFormat, setTimeFormat] = useState(
    () => localStorage.getItem("atmos-time-format") || "24h",
  );
  const [favorites, setFavorites] = useState(
    () => readStorage("atmos-favorites", []),
  );

  const loadLocation = useCallback(async (nextLocation) => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchWeather(nextLocation);
      setLocation(nextLocation);
      setWeather(result);
      localStorage.setItem("atmos-location", JSON.stringify(nextLocation));
      return true;
    } catch (loadError) {
      setError(loadError.message || "Weather could not be loaded. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocation(initialLocation);
  }, [loadLocation, initialLocation]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("atmos-theme", theme);
  }, [theme]);

  const toggleFavorite = (place) => {
    const id = place.id || `${place.latitude},${place.longitude}`;
    setFavorites((previous) => {
      const exists = previous.some((item) => item.id === id);
      const next = exists
        ? previous.filter((item) => item.id !== id)
        : [...previous, { ...place, id }];
      localStorage.setItem("atmos-favorites", JSON.stringify(next));
      return next;
    });
  };

  const updateUnit = (value) => {
    setUnit(value);
    localStorage.setItem("atmos-unit", value);
  };
  const updateWindUnit = (value) => {
    setWindUnit(value);
    localStorage.setItem("atmos-wind-unit", value);
  };
  const updateTimeFormat = (value) => {
    setTimeFormat(value);
    localStorage.setItem("atmos-time-format", value);
  };

  return (
    <WeatherContext.Provider
      value={{
        location,
        weather,
        loading,
        error,
        theme,
        unit,
        windUnit,
        timeFormat,
        favorites,
        loadLocation,
        setTheme,
        updateUnit,
        updateWindUnit,
        updateTimeFormat,
        toggleFavorite,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
}

