import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import {
  AirVent,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Compass,
  Droplets,
  Gauge,
  Globe2,
  Heart,
  LocateFixed,
  Map,
  MapPin,
  Moon,
  MoonStar,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Timer,
  Umbrella,
  Wind,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { WeatherProvider } from "./WeatherProvider";
import useWeather from "./useWeather";
import { getWeatherDescription, getWeatherKind, searchLocations } from "./weatherService";

const MotionDiv = motion.div;
const WeatherMap = lazy(() => import("./components/WeatherMap"));

const navItems = [
  { to: "/", label: "Overview", icon: CloudSun, end: true },
  { to: "/forecast", label: "Forecast", icon: Thermometer },
  { to: "/maps", label: "Weather map", icon: Map },
  { to: "/air-quality", label: "Air quality", icon: AirVent },
  { to: "/saved", label: "Saved places", icon: Bookmark },
];

const temperature = (value, unit) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  const converted = unit === "fahrenheit" ? (Number(value) * 9) / 5 + 32 : Number(value);
  return Math.round(converted);
};

const temperatureUnit = (unit) => (unit === "fahrenheit" ? "°F" : "°C");

function formatClock(value, format = "24h") {
  if (!value) return "—";
  const time = String(value).split("T")[1] || String(value).split(" ")[1] || "";
  const [hoursValue, minutes] = time.split(":");
  if (hoursValue === undefined) return "—";
  const hours = Number(hoursValue);
  if (format === "12h") return `${hours % 12 || 12}:${minutes || "00"} ${hours >= 12 ? "PM" : "AM"}`;
  return `${String(hours).padStart(2, "0")}:${minutes || "00"}`;
}

function formatDay(value, options = { weekday: "long" }) {
  return new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" })
    .format(new Date(`${value}T12:00:00Z`));
}

function windValue(value, unit) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return Math.round(unit === "ms" ? Number(value) / 3.6 : Number(value));
}

function windUnitLabel(unit) {
  return unit === "ms" ? "m/s" : "km/h";
}

function compassDirection(degrees) {
  if (!Number.isFinite(Number(degrees))) return "—";
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
    Math.round(Number(degrees) / 45) % 8
  ];
}

function WeatherGlyph({ kind, size = 42, className = "" }) {
  const props = { size, strokeWidth: 1.65, className: `weather-glyph ${className}` };
  if (kind === "sunny") return <Sun {...props} />;
  if (kind === "night") return <MoonStar {...props} />;
  if (kind === "rainy") return <CloudRain {...props} />;
  if (kind === "snowy") return <CloudSnow {...props} />;
  if (kind === "stormy") return <CloudLightning {...props} />;
  if (kind === "fog") return <CloudFog {...props} />;
  if (kind === "cloudy") return <Cloud {...props} />;
  return <CloudSun {...props} />;
}

function weatherLabel(code, isDay) {
  return getWeatherDescription(code) || (isDay ? "Cloudy" : "Clear night");
}

function getAqiInfo(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return { label: "Unavailable", tone: "neutral", advice: "Air quality readings are not available right now." };
  const aqi = Number(value);
  if (aqi <= 50) return { label: "Good", tone: "good", advice: "Air quality is satisfactory. Enjoy the outdoors." };
  if (aqi <= 100) return { label: "Moderate", tone: "moderate", advice: "Sensitive groups may want to limit prolonged outdoor activity." };
  if (aqi <= 150) return { label: "Unhealthy for sensitive groups", tone: "sensitive", advice: "People with sensitivities should reduce extended outdoor exertion." };
  if (aqi <= 200) return { label: "Unhealthy", tone: "unhealthy", advice: "Consider limiting prolonged outdoor activity." };
  if (aqi <= 300) return { label: "Very unhealthy", tone: "very-unhealthy", advice: "Reduce outdoor activity and keep windows closed." };
  return { label: "Hazardous", tone: "hazardous", advice: "Avoid outdoor exertion and follow local health guidance." };
}

function getUvInfo(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return { label: "Unavailable", tone: "neutral" };
  const uv = Number(value);
  if (uv < 3) return { label: "Low", tone: "good" };
  if (uv < 6) return { label: "Moderate", tone: "moderate" };
  if (uv < 8) return { label: "High", tone: "sensitive" };
  if (uv < 11) return { label: "Very high", tone: "unhealthy" };
  return { label: "Extreme", tone: "hazardous" };
}

function StatCard({ icon: Icon, label, value, unit, caption, progress, tone = "blue" }) {
  const hasValue = value !== null && value !== undefined && value !== "—";
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span className={`stat-icon ${tone}`}><Icon size={18} /></span>
        <span className="stat-label">{label}</span>
        {progress !== undefined && (
          <div className={`mini-meter ${tone}`} aria-label={`${label} level`}>
            <span style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        )}
      </div>
      <div className="stat-value">{hasValue ? value : "—"}{hasValue && unit && <span>{unit}</span>}</div>
      <p className="stat-caption">{caption}</p>
    </article>
  );
}

function CardHeading({ eyebrow, title, action }) {
  return (
    <div className="card-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

function chartTooltipStyle(theme) {
  return {
    background: theme === "dark" ? "#18243b" : "#ffffff",
    border: theme === "dark" ? "1px solid #293852" : "1px solid #e8edf4",
    borderRadius: 12,
    color: theme === "dark" ? "#f5f8fc" : "#18243b",
    boxShadow: "0 10px 24px rgba(20, 38, 67, .12)",
  };
}

function AppSidebar({ onOpenSearch }) {
  const { location, favorites, loadLocation, theme, setTheme } = useWeather();
  return (
    <aside className="sidebar">
      <Link to="/" className="brand-lockup" aria-label="Atmos home">
        <span className="brand-mark"><Sun size={21} /></span>
        <span className="brand-name">atmos<span>.</span></span>
      </Link>
      <div className="sidebar-section-label">Workspace</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-favorites">
        <div className="sidebar-section-label sidebar-section-row">
          <span>Saved places</span>
          <button className="icon-button subtle-icon" onClick={onOpenSearch} aria-label="Add a saved place"><Plus size={15} /></button>
        </div>
        {favorites.length ? favorites.slice(0, 4).map((place) => (
          <button
            className={`favorite-link${place.id === location.id ? " selected" : ""}`}
            key={place.id}
            onClick={() => loadLocation(place)}
            title={`${place.name}, ${place.country}`}
          >
            <MapPin size={14} /><span>{place.name}</span>
          </button>
        )) : (
          <button className="favorite-empty" onClick={onOpenSearch}>Add your favorite cities</button>
        )}
      </div>
      <div className="sidebar-bottom">
        <button className="nav-link theme-switch" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === "dark" ? "Light appearance" : "Dark appearance"}</span>
        </button>
        <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
          <Settings size={18} strokeWidth={1.8} /><span>Settings</span>
        </NavLink>
        <div className="sidebar-credit">
          <span className="credit-avatar"><Sun size={15} /></span>
          <span><strong>Made for your day</strong><small>Weather, with a little clarity.</small></span>
        </div>
      </div>
    </aside>
  );
}

function MobileNavigation() {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navItems.filter((item) => item.to !== "/saved").slice(0, 4).map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-link${isActive ? " active" : ""}`}>
          <Icon size={19} /><span>{label === "Overview" ? "Home" : label === "Weather map" ? "Map" : label}</span>
        </NavLink>
      ))}
      <NavLink to="/saved" className={({ isActive }) => `mobile-nav-link${isActive ? " active" : ""}`}>
        <Bookmark size={19} /><span>Saved</span>
      </NavLink>
      <NavLink to="/settings" className={({ isActive }) => `mobile-nav-link${isActive ? " active" : ""}`}>
        <Settings size={19} /><span>Settings</span>
      </NavLink>
    </nav>
  );
}

function SearchModal({ open, onClose, onToast }) {
  const { favorites, loadLocation, location } = useWeather();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const chooseLocation = useCallback(async (place) => {
    const loaded = await loadLocation(place);
    if (loaded) {
      onClose();
      onToast(`Weather updated for ${place.name}`);
    }
  }, [loadLocation, onClose, onToast]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      setSearchError("");
      return undefined;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError("");
      try {
        const found = await searchLocations(query.trim());
        if (active) {
          setResults(found);
          setActiveIndex(0);
        }
      } catch (error) {
        if (active) setSearchError(error.message);
      } finally {
        if (active) setSearching(false);
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowDown" && results.length) {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % results.length);
      }
      if (event.key === "ArrowUp" && results.length) {
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + results.length) % results.length);
      }
      if (event.key === "Enter" && results[activeIndex]) {
        event.preventDefault();
        chooseLocation(results[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIndex, onClose, chooseLocation]);

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="search-modal" role="dialog" aria-modal="true" aria-labelledby="search-title">
        <div className="search-modal-top">
          <div className="search-input-wrap">
            <Search size={19} />
            <input
              autoFocus
              type="search"
              placeholder="Search a city or place..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search a city or place"
            />
            <button className="key-hint" onClick={onClose} aria-label="Close search"><X size={15} /></button>
          </div>
        </div>
        <div className="search-results">
          <h2 id="search-title" className="sr-only">Search locations</h2>
          {query.trim().length < 2 && (
            <>
              <p className="search-group-label">CURRENT LOCATION</p>
              <button className="search-result current-place" onClick={() => chooseLocation(location)}>
                <span className="result-icon"><LocateFixed size={17} /></span>
                <span><strong>{location.name}</strong><small>{location.admin1 ? `${location.admin1}, ` : ""}{location.country}</small></span>
                <span className="result-current">Current</span>
              </button>
              {favorites.length > 0 && <p className="search-group-label search-group-spaced">SAVED PLACES</p>}
              {favorites.slice(0, 5).map((place) => (
                <button className="search-result" key={place.id} onClick={() => chooseLocation(place)}>
                  <span className="result-icon"><MapPin size={17} /></span>
                  <span><strong>{place.name}</strong><small>{place.admin1 ? `${place.admin1}, ` : ""}{place.country}</small></span>
                  <ChevronRight size={16} className="result-arrow" />
                </button>
              ))}
              <div className="search-footnote"><span>↑</span><span>↓</span> to navigate <kbd>esc</kbd> to close</div>
            </>
          )}
          {query.trim().length >= 2 && (
            <>
              <p className="search-group-label">MATCHING LOCATIONS</p>
              {searching && <p className="search-message">Searching around the world…</p>}
              {!searching && searchError && <p className="search-message error-text">{searchError}</p>}
              {!searching && !searchError && results.length === 0 && <p className="search-message">No places found. Try a different spelling.</p>}
              {results.map((place, index) => (
                <button
                  className={`search-result${index === activeIndex ? " highlighted" : ""}`}
                  key={place.id}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => chooseLocation(place)}
                >
                  <span className="result-icon"><MapPin size={17} /></span>
                  <span><strong>{place.name}</strong><small>{place.admin1 ? `${place.admin1}, ` : ""}{place.country}</small></span>
                  {index === activeIndex ? <ArrowUpRight size={16} className="result-arrow" /> : <ChevronRight size={16} className="result-arrow" />}
                </button>
              ))}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function Header({ pageTitle, onOpenSearch, onToast }) {
  const { location, loadLocation, loading, weather, timeFormat } = useWeather();
  const [locating, setLocating] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const currentDateTime = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: timeFormat === "12h",
    ...(weather?.forecast?.timezone ? { timeZone: weather.forecast.timezone } : {}),
  }).format(now);

  const locateMe = () => {
    if (!navigator.geolocation) {
      onToast("Location is not supported by this browser");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const place = {
          id: `location-${coords.latitude.toFixed(3)}-${coords.longitude.toFixed(3)}`,
          name: "My location",
          admin1: "Current position",
          country: "",
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        const loaded = await loadLocation(place);
        onToast(loaded ? "Weather updated for your location" : "Could not load weather for your location");
        setLocating(false);
      },
      () => {
        setLocating(false);
        onToast("Location access was not available");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  return (
    <header className="topbar">
      <div className="topbar-heading">
        <div className="breadcrumb"><span>Atmos</span><ChevronRight size={14} /><span>{pageTitle}</span></div>
        <div className="topbar-subtitle">{currentDateTime}<span className="current-place-divider">·</span><MapPin size={13} />{location.name}{location.country ? `, ${location.country}` : ""}</div>
      </div>
      <div className="topbar-actions">
        <button className="search-trigger" onClick={onOpenSearch} aria-label="Search city">
          <Search size={16} /><span>Search city...</span><kbd>⌘ K</kbd>
        </button>
        <button className="icon-button topbar-icon" onClick={locateMe} disabled={locating} aria-label="Use current location" title="Use current location">
          <LocateFixed size={18} className={locating ? "spin" : ""} />
        </button>
        <button
          className="icon-button topbar-icon refresh-button"
          onClick={() => loadLocation(location).then((ok) => onToast(ok ? "Weather refreshed" : "Unable to refresh weather"))}
          disabled={loading}
          aria-label="Refresh weather"
          title="Refresh weather"
        >
          <RefreshCw size={17} className={loading ? "spin" : ""} />
        </button>
      </div>
    </header>
  );
}

function CurrentWeatherCard({ onToast }) {
  const { location, weather, loading, unit, timeFormat, favorites, toggleFavorite } = useWeather();
  const current = weather?.forecast?.current;
  const daily = weather?.forecast?.daily;
  const isFavorite = favorites.some((place) => place.id === location.id);

  if (loading && !current) {
    return <div className="weather-hero hero-loading"><div className="skeleton skel-kicker" /><div className="skeleton skel-temp" /><div className="skeleton skel-copy" /></div>;
  }
  if (!current) return null;
  const kind = getWeatherKind(current.weather_code, current.is_day === 1);
  const todayMax = daily?.temperature_2m_max?.[0];
  const todayMin = daily?.temperature_2m_min?.[0];
  const sunrise = daily?.sunrise?.[0];
  const sunset = daily?.sunset?.[0];

  const savePlace = () => {
    toggleFavorite(location);
    onToast(isFavorite ? "Removed from saved places" : "Added to saved places");
  };

  return (
    <section className={`weather-hero hero-${kind}`}>
      <div className="hero-glow hero-glow-one" />
      <div className="hero-glow hero-glow-two" />
      <div className="hero-weather-art"><WeatherGlyph kind={kind} size={178} /></div>
      <div className="hero-meta">
        <span className="hero-kicker"><span className="live-dot" /> LIVE WEATHER</span>
        <button className={`hero-save${isFavorite ? " is-saved" : ""}`} onClick={savePlace} aria-label={isFavorite ? "Remove saved place" : "Save this place"}>
          <Heart size={17} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="hero-location">{location.name}<span>{location.admin1 ? `${location.admin1}, ` : ""}{location.country || "Current location"}</span></div>
      <div className="hero-temperature">{temperature(current.temperature_2m, unit)}<sup>{temperatureUnit(unit)}</sup></div>
      <div className="hero-condition">{weatherLabel(current.weather_code, current.is_day === 1)}</div>
      <div className="hero-feels">Feels like {temperature(current.apparent_temperature, unit)}{temperatureUnit(unit)}</div>
      <div className="hero-bottom">
        <div className="hero-high-low"><span><ArrowUp size={14} /> {temperature(todayMax, unit)}°</span><span><ArrowDown size={14} /> {temperature(todayMin, unit)}°</span><i /></div>
        <span className="hero-sun-time"><Sunrise size={15} /> {formatClock(sunrise, timeFormat)} <span className="sun-separator">/</span> <Sunset size={15} /> {formatClock(sunset, timeFormat)}</span>
      </div>
    </section>
  );
}

function StatsGrid() {
  const { weather, unit, windUnit } = useWeather();
  const current = weather?.forecast?.current;
  const air = weather?.airQuality?.current;
  if (!current) return null;
  const uv = getUvInfo(current.uv_index);
  const aqi = getAqiInfo(air?.us_aqi);
  const visibility = Number.isFinite(current.visibility) ? (current.visibility / 1000).toFixed(1) : "—";
  const stats = [
    { label: "Humidity", icon: Droplets, value: current.relative_humidity_2m ?? "—", unit: "%", caption: current.relative_humidity_2m == null ? "Reading unavailable" : Number(current.relative_humidity_2m) > 70 ? "A little muggy" : "Comfortable air", progress: Number.isFinite(current.relative_humidity_2m) ? current.relative_humidity_2m : undefined, tone: "cyan" },
    { label: "Wind", icon: Wind, value: windValue(current.wind_speed_10m, windUnit), unit: windUnitLabel(windUnit), caption: `${compassDirection(current.wind_direction_10m)} · ${Number.isFinite(current.wind_direction_10m) ? `${Math.round(current.wind_direction_10m)}°` : "direction unavailable"}`, progress: Number.isFinite(current.wind_speed_10m) ? Number(current.wind_speed_10m) * 2 : undefined, tone: "blue" },
    { label: "UV index", icon: Sun, value: current.uv_index ?? "—", unit: "", caption: uv.label, progress: Number.isFinite(current.uv_index) ? Number(current.uv_index) * 9 : undefined, tone: uv.tone },
    { label: "Visibility", icon: Compass, value: visibility, unit: "km", caption: !Number.isFinite(current.visibility) ? "Reading unavailable" : Number(visibility) > 8 ? "Clear view" : "Reduced visibility", progress: Number.isFinite(current.visibility) ? Number(visibility) * 10 : undefined, tone: "violet" },
    { label: "Pressure", icon: Gauge, value: Number.isFinite(current.pressure_msl) ? Math.round(current.pressure_msl) : "—", unit: "hPa", caption: "Sea-level pressure", tone: "blue" },
    { label: "Dew point", icon: Thermometer, value: temperature(current.dew_point_2m, unit), unit: temperatureUnit(unit), caption: "Comfort indicator", tone: "cyan" },
    { label: "Cloud cover", icon: Cloud, value: current.cloud_cover ?? "—", unit: "%", caption: current.cloud_cover == null ? "Reading unavailable" : current.cloud_cover > 60 ? "Mostly cloudy" : "Partly clear", progress: Number.isFinite(current.cloud_cover) ? current.cloud_cover : undefined, tone: "violet" },
    { label: "Air quality", icon: AirVent, value: air?.us_aqi ?? "—", unit: "", caption: aqi.label, progress: air?.us_aqi ? Number(air.us_aqi) / 3 : undefined, tone: aqi.tone },
  ];
  return <div className="stats-grid">{stats.map((stat) => <StatCard key={stat.label} {...stat} />)}</div>;
}

function HourlyForecast({ compact = false }) {
  const { weather, unit, timeFormat } = useWeather();
  const hourly = weather?.forecast?.hourly;
  const current = weather?.forecast?.current;
  if (!hourly || !current) return null;
  const start = Math.max(0, hourly.time.findIndex((time) => time >= current.time));
  const hours = hourly.time.slice(start, start + 24);
  return (
    <section className="panel hourly-panel">
      <CardHeading
        eyebrow="UP NEXT"
        title="Hourly forecast"
        action={<span className="subtle-meta">{hours.length} hours <ChevronRight size={14} /></span>}
      />
      <div className={`hourly-scroll${compact ? " compact" : ""}`}>
        {hours.map((time, index) => {
          const itemIndex = start + index;
          const isNow = itemIndex === start;
          const probability = hourly.precipitation_probability?.[itemIndex];
          return (
            <div className={`hourly-item${isNow ? " is-now" : ""}`} key={time}>
              <span className="hourly-time">{isNow ? "Now" : formatClock(time, timeFormat)}</span>
              <WeatherGlyph kind={getWeatherKind(hourly.weather_code[itemIndex], hourly.is_day?.[itemIndex] === 1)} size={24} />
              <strong>{temperature(hourly.temperature_2m[itemIndex], unit)}°</strong>
              <span className="hourly-rain"><Droplets size={11} />{probability ?? 0}%</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function TemperatureChart({ data, title = "Temperature through the day", compact = false }) {
  const { theme, unit, timeFormat } = useWeather();
  const reduceMotion = useReducedMotion();
  if (!data?.forecast?.hourly) return null;
  const hourly = data.forecast.hourly;
  const current = data.forecast.current;
  const start = Math.max(0, hourly.time.findIndex((time) => time >= current.time));
  const chartData = hourly.time.slice(start, start + (compact ? 12 : 24)).map((time, index) => ({
    time: formatClock(time, timeFormat),
    temperature: temperature(hourly.temperature_2m[start + index], unit),
    feelsLike: temperature(hourly.apparent_temperature?.[start + index], unit),
  }));
  return (
    <section className="panel chart-panel">
      <CardHeading eyebrow="THE NEXT HOURS" title={title} />
      <div className="chart-legend"><span><i className="legend-dot temp-dot" />Temperature</span><span><i className="legend-dot feels-dot" />Feels like</span></div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={compact ? 194 : 270}>
          <AreaChart data={chartData} margin={{ top: 10, right: 2, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5979e8" stopOpacity={theme === "dark" ? 0.3 : 0.2} />
                <stop offset="95%" stopColor="#5979e8" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="time" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} interval={compact ? 2 : 3} />
            <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} unit="°" />
            <Tooltip contentStyle={chartTooltipStyle(theme)} formatter={(value, name) => [`${value}${temperatureUnit(unit)}`, name]} />
            <Area type="monotone" dataKey="temperature" name="Temperature" stroke="#647fe7" strokeWidth={2.5} fill="url(#temperatureFill)" activeDot={{ r: 5, strokeWidth: 0 }} isAnimationActive={!reduceMotion} />
            <Line type="monotone" dataKey="feelsLike" name="Feels like" stroke="#59bad6" strokeWidth={2} strokeDasharray="4 5" dot={false} activeDot={{ r: 4 }} isAnimationActive={!reduceMotion} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function SunriseCard() {
  const { weather, timeFormat } = useWeather();
  const daily = weather?.forecast?.daily;
  const current = weather?.forecast?.current;
  if (!daily || !current) return null;
  const sunrise = daily.sunrise[0];
  const sunset = daily.sunset[0];
  const daylightMinutes = sunrise && sunset ? Math.max(0, (new Date(sunset) - new Date(sunrise)) / 60000) : 0;
  const daylight = sunrise && sunset ? `${Math.floor(daylightMinutes / 60)}h ${Math.round(daylightMinutes % 60)}m` : "—";
  const currentTime = current.time?.split("T")[1] || "12:00";
  const nowMinutes = Number(currentTime.slice(0, 2)) * 60 + Number(currentTime.slice(3, 5));
  const sunriseMinutes = Number(sunrise.split("T")[1].slice(0, 2)) * 60 + Number(sunrise.split("T")[1].slice(3, 5));
  const sunsetMinutes = Number(sunset.split("T")[1].slice(0, 2)) * 60 + Number(sunset.split("T")[1].slice(3, 5));
  const position = Number.isFinite(sunriseMinutes + sunsetMinutes) && sunsetMinutes > sunriseMinutes
    ? Math.min(98, Math.max(2, ((nowMinutes - sunriseMinutes) / (sunsetMinutes - sunriseMinutes)) * 100))
    : 50;
  const arcHeight = Math.sin((position / 100) * Math.PI) * 70;
  const isDay = current.is_day === 1;
  return (
    <section className="panel sun-card">
      <CardHeading eyebrow="DAYLIGHT" title="The sun's journey" />
      <div className={`sun-arc${isDay ? " daytime" : ""}`}>
        <div className="sun-arc-line" />
        <span className="sun-marker" style={{ left: `${position}%`, bottom: `${4 + arcHeight}px` }}><Sun size={17} fill="currentColor" /></span>
        <span className="sun-horizon left" /><span className="sun-horizon right" />
      </div>
      <div className="sun-times">
        <div><Sunrise size={17} /><span><small>Sunrise</small><strong>{formatClock(sunrise, timeFormat)}</strong></span></div>
        <div className="daylight-duration"><Timer size={16} /><span><small>Daylight</small><strong>{daylight}</strong></span></div>
        <div className="sunset-time"><Sunset size={17} /><span><small>Sunset</small><strong>{formatClock(sunset, timeFormat)}</strong></span></div>
      </div>
    </section>
  );
}

function buildInsights(weather, unit) {
  if (!weather?.forecast?.current) return [];
  const current = weather.forecast.current;
  const daily = weather.forecast.daily;
  const hourly = weather.forecast.hourly;
  const nowIndex = Math.max(0, hourly.time.findIndex((time) => time >= current.time));
  const nearRain = hourly.precipitation_probability?.slice(nowIndex, nowIndex + 3).some((chance) => chance >= 45);
  const nextMax = daily.temperature_2m_max?.[0];
  const windLater = hourly.wind_speed_10m?.slice(nowIndex, nowIndex + 6).some((speed) => speed > current.wind_speed_10m * 1.5 && speed > 25);
  const insights = [];
  if (nearRain) insights.push({ icon: Umbrella, tone: "blue", title: "Keep an umbrella close", text: "Rain chances are elevated within the next few hours." });
  if (Number.isFinite(nextMax) && nextMax - current.temperature_2m >= 7) insights.push({ icon: ArrowUpRight, tone: "orange", title: "Warmer later today", text: `Temperatures could reach ${temperature(nextMax, unit)}${temperatureUnit(unit)} this afternoon.` });
  if (Number(current.uv_index) >= 6) insights.push({ icon: Sun, tone: "gold", title: "Take care in the sun", text: "UV levels are high. Shade and sunscreen are a good idea." });
  if (windLater) insights.push({ icon: Wind, tone: "violet", title: "Breezier conditions ahead", text: "Wind speeds may pick up later today." });
  if (!insights.length) insights.push({ icon: Check, tone: "green", title: "A comfortable stretch ahead", text: "No notable weather changes are expected in the next few hours." });
  return insights.slice(0, 3);
}

function InsightsPanel() {
  const { weather, unit } = useWeather();
  const insights = buildInsights(weather, unit);
  return (
    <section className="panel insights-panel">
      <CardHeading eyebrow="A LITTLE FORECAST INTUITION" title="Weather insights" />
      <div className="insights-list">
        {insights.map(({ icon: Icon, tone, title, text }) => (
          <div className="insight-row" key={title}>
            <span className={`insight-icon ${tone}`}><Icon size={16} /></span>
            <span><strong>{title}</strong><small>{text}</small></span>
          </div>
        ))}
      </div>
    </section>
  );
}

function AirQualitySummary() {
  const { weather } = useWeather();
  const air = weather?.airQuality?.current;
  const info = getAqiInfo(air?.us_aqi);
  return (
    <section className="panel aqi-summary">
      <CardHeading
        eyebrow="BREATHING ROOM"
        title="Air quality"
        action={<Link className="text-link" to="/air-quality">Details <ArrowUpRight size={14} /></Link>}
      />
      <div className="aqi-overview">
        <div className={`aqi-number ${info.tone}`}>{air?.us_aqi ?? "—"}<span>AQI</span></div>
        <div className="aqi-copy"><strong>{info.label}</strong><p>{info.advice}</p></div>
      </div>
      <div className="aqi-spectrum"><span className="aqi-spectrum-marker" style={{ left: `${Math.min(98, Math.max(2, Number(air?.us_aqi || 0) / 3))}%` }} /></div>
      <div className="aqi-scale-labels"><span>Good</span><span>Moderate</span><span>Poor</span></div>
    </section>
  );
}

function AlertSourceNote() {
  return (
    <div className="alert-source-note">
      <span className="alert-note-icon"><ShieldAlert size={17} /></span>
      <span><strong>Official alerts</strong><small>This weather source does not include government-issued alert bulletins. Check local authorities for active warnings.</small></span>
      <span className="not-provided-pill">Not provided</span>
    </div>
  );
}

function DashboardPage({ onToast }) {
  const { error, loading, loadLocation, location, weather } = useWeather();
  return (
    <div className="page-content dashboard-page">
      {error && (
        <div className="error-banner" role="alert">
          <div><strong>Couldn’t update the forecast</strong><span>{error}</span></div>
          <button className="button button-outline" onClick={() => loadLocation(location)}>Try again</button>
        </div>
      )}
      <div className="dashboard-top-grid">
        <CurrentWeatherCard onToast={onToast} />
        <section className="panel stats-panel">
          <CardHeading eyebrow="RIGHT NOW" title="Weather at a glance" action={<span className="updated-label"><span />{loading ? "Updating" : "Live"}</span>} />
          <StatsGrid />
        </section>
      </div>
      <HourlyForecast />
      <div className="dashboard-lower-grid">
        <TemperatureChart data={weather} compact />
        <SunriseCard />
      </div>
      <div className="dashboard-lower-grid">
        <InsightsPanel />
        <AirQualitySummary />
      </div>
      <AlertSourceNote />
    </div>
  );
}

function WeeklyForecast() {
  const { weather, unit, timeFormat, windUnit } = useWeather();
  const [expanded, setExpanded] = useState(0);
  const daily = weather?.forecast?.daily;
  const hourly = weather?.forecast?.hourly;
  if (!daily) return null;
  const lows = daily.temperature_2m_min;
  const highs = daily.temperature_2m_max;
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const spread = Math.max(max - min, 1);
  return (
    <section className="panel weekly-panel">
      <CardHeading eyebrow="PLAN THE WEEK" title="7-day forecast" action={<span className="subtle-meta">Tap a day for details <ChevronDown size={14} /></span>} />
      <div className="week-list">
        {daily.time.map((day, index) => {
          const kind = getWeatherKind(daily.weather_code[index], true);
          const code = daily.weather_code[index];
          const active = expanded === index;
          const left = ((lows[index] - min) / spread) * 100;
          const width = Math.max(7, ((highs[index] - lows[index]) / spread) * 100);
          const hoursForDay = hourly?.time?.map((time, hourIndex) => ({ time, hourIndex })).filter(({ time }) => time.slice(0, 10) === day) || [];
          const details = hoursForDay.filter(({ hourIndex }) => hourIndex % 6 === 0);
          return (
            <div className={`week-day${active ? " expanded" : ""}`} key={day}>
              <button className="week-row" onClick={() => setExpanded(active ? -1 : index)} aria-expanded={active}>
                <span className="week-day-name">{index === 0 ? "Today" : formatDay(day, { weekday: "short" })}<small>{formatDay(day, { month: "short", day: "numeric" })}</small></span>
                <span className="week-condition"><WeatherGlyph kind={kind} size={22} />{weatherLabel(code, true)}</span>
                <span className="week-rain"><Droplets size={13} />{daily.precipitation_probability_max?.[index] ?? "—"}%</span>
                <span className="week-low">{temperature(lows[index], unit)}°</span>
                <span className="week-range" aria-label={`Range ${temperature(lows[index], unit)} to ${temperature(highs[index], unit)} degrees`}>
                  <i style={{ left: `${left}%`, width: `${width}%` }} />
                </span>
                <strong className="week-high">{temperature(highs[index], unit)}°</strong>
                <ChevronDown size={16} className={`week-chevron${active ? " open" : ""}`} />
              </button>
              {active && (
                <div className="week-details">
                  <span><Sun size={14} /> UV peak: {daily.uv_index_max?.[index] ?? "—"}</span>
                  <span><Wind size={14} /> Max wind: {windValue(daily.wind_speed_10m_max?.[index], windUnit)} {windUnitLabel(windUnit)}</span>
                  <span><Sunrise size={14} /> {formatClock(daily.sunrise[index], timeFormat)}</span>
                  <span><Sunset size={14} /> {formatClock(daily.sunset[index], timeFormat)}</span>
                  {details.slice(0, 4).map(({ time, hourIndex }) => (
                    <span key={time}><WeatherGlyph kind={getWeatherKind(hourly.weather_code[hourIndex], true)} size={15} />{formatClock(time, timeFormat)} · {temperature(hourly.temperature_2m[hourIndex], unit)}°</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PrecipitationChart() {
  const { weather, theme, timeFormat } = useWeather();
  const reduceMotion = useReducedMotion();
  const hourly = weather?.forecast?.hourly;
  const current = weather?.forecast?.current;
  if (!hourly || !current) return null;
  const start = Math.max(0, hourly.time.findIndex((time) => time >= current.time));
  const data = hourly.time.slice(start, start + 24).map((time, index) => ({
    time: formatClock(time, timeFormat),
    chance: hourly.precipitation_probability?.[start + index] ?? 0,
    amount: hourly.precipitation?.[start + index] ?? 0,
  }));
  return (
    <section className="panel chart-panel">
      <CardHeading eyebrow="RAIN CHANCE" title="Precipitation outlook" />
      <div className="chart-legend"><span><i className="legend-dot precip-dot" />Chance of precipitation</span><span><i className="legend-dot rain-dot" />Rainfall (mm)</span></div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={data} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}>
            <defs><linearGradient id="rainFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#31a9cb" stopOpacity={0.24} /><stop offset="95%" stopColor="#31a9cb" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="time" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} interval={3} />
            <YAxis yAxisId="chance" domain={[0, 100]} unit="%" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="amount" orientation="right" unit="mm" hide />
            <Tooltip contentStyle={chartTooltipStyle(theme)} />
            <Area yAxisId="chance" type="monotone" dataKey="chance" name="Precipitation chance" stroke="#34a9c5" strokeWidth={2.3} fill="url(#rainFill)" isAnimationActive={!reduceMotion} />
            <Line yAxisId="amount" type="monotone" dataKey="amount" name="Rainfall (mm)" stroke="#9675df" strokeWidth={2} dot={false} isAnimationActive={!reduceMotion} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function WindChart() {
  const { weather, theme, windUnit, timeFormat } = useWeather();
  const reduceMotion = useReducedMotion();
  const hourly = weather?.forecast?.hourly;
  const current = weather?.forecast?.current;
  if (!hourly || !current) return null;
  const start = Math.max(0, hourly.time.findIndex((time) => time >= current.time));
  const data = hourly.time.slice(start, start + 24).map((time, index) => ({
    time: formatClock(time, timeFormat),
    speed: windValue(hourly.wind_speed_10m[start + index], windUnit),
    direction: compassDirection(hourly.wind_direction_10m?.[start + index]),
    degrees: hourly.wind_direction_10m?.[start + index],
  }));
  return (
    <section className="panel chart-panel">
      <CardHeading eyebrow="WIND CONDITIONS" title="Wind speed & direction" />
      <div className="chart-legend"><span><i className="legend-dot wind-dot" />Speed ({windUnitLabel(windUnit)})</span><span className="direction-legend"><Navigation size={13} />Direction shown below</span></div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={data} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="time" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} interval={3} />
            <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} unit={` ${windUnitLabel(windUnit)}`} />
            <Tooltip contentStyle={chartTooltipStyle(theme)} formatter={(value, name, item) => [name === "Speed" ? `${value} ${windUnitLabel(windUnit)} · ${item.payload.direction}` : value, name]} />
            <Line type="monotone" dataKey="speed" name="Speed" stroke="#9374db" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} isAnimationActive={!reduceMotion} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="wind-direction-strip" aria-label="Wind direction by hour">
        {data.filter((_, index) => index % 4 === 0).map(({ time, direction, degrees }) => (
          <span key={time}>{Number.isFinite(degrees) && <Navigation size={12} style={{ transform: `rotate(${degrees}deg)` }} />}{direction}<small>{time}</small></span>
        ))}
      </div>
    </section>
  );
}

function WeeklyTemperatureChart() {
  const { weather, theme, unit } = useWeather();
  const reduceMotion = useReducedMotion();
  const daily = weather?.forecast?.daily;
  if (!daily) return null;
  const data = daily.time.map((day, index) => ({
    day: index === 0 ? "Today" : formatDay(day, { weekday: "short" }),
    high: temperature(daily.temperature_2m_max[index], unit),
    low: temperature(daily.temperature_2m_min[index], unit),
  }));
  return (
    <section className="panel chart-panel">
      <CardHeading eyebrow="THE WEEK AHEAD" title="7-day temperature trend" />
      <div className="chart-legend"><span><i className="legend-dot temp-dot" />Daily high</span><span><i className="legend-dot feels-dot" />Daily low</span></div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={data} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="day" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} unit="°" />
            <Tooltip contentStyle={chartTooltipStyle(theme)} formatter={(value, name) => [`${value}${temperatureUnit(unit)}`, name === "high" ? "Daily high" : "Daily low"]} />
            <Line type="monotone" dataKey="high" name="Daily high" stroke="#e9a953" strokeWidth={2.5} activeDot={{ r: 5 }} isAnimationActive={!reduceMotion} />
            <Line type="monotone" dataKey="low" name="Daily low" stroke="#648cdb" strokeWidth={2.5} activeDot={{ r: 5 }} isAnimationActive={!reduceMotion} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function ForecastPage() {
  const { weather, unit } = useWeather();
  const daily = weather?.forecast?.daily;
  const average = daily?.temperature_2m_max?.reduce((sum, value) => sum + value, 0) / (daily?.time?.length || 1);
  return (
    <div className="page-content">
      <div className="page-intro-row"><div><span className="eyebrow">YOUR WEEK, AT A GLANCE</span><h1>Forecast</h1><p>Know what’s coming, and make the most of it.</p></div><div className="forecast-summary"><span><Thermometer size={17} />Avg. high</span><strong>{temperature(average, unit)}{temperatureUnit(unit)}</strong></div></div>
      <WeeklyForecast />
      <div className="chart-grid">
        <TemperatureChart data={weather} title="Temperature through the day" />
        <PrecipitationChart />
        <WindChart />
        <WeeklyTemperatureChart />
      </div>
      <AlertSourceNote />
    </div>
  );
}

function MapPage() {
  const { location, weather, unit } = useWeather();
  const current = weather?.forecast?.current;
  return (
    <div className="page-content">
      <div className="page-intro-row"><div><span className="eyebrow">YOUR WEATHER, ON THE MAP</span><h1>Weather map</h1><p>Explore your selected location and the surrounding area.</p></div></div>
      <section className="panel map-panel">
        <div className="map-panel-heading"><div><span className="eyebrow">OPENSTREETMAP</span><h2>{location.name} & nearby</h2></div><div className="map-current-weather"><WeatherGlyph kind={getWeatherKind(current?.weather_code, current?.is_day === 1)} size={22} /><span>{temperature(current?.temperature_2m, unit)}°</span><small>{weatherLabel(current?.weather_code, current?.is_day === 1)}</small></div></div>
        <Suspense fallback={<div className="map-frame map-loading">Loading map…</div>}>
          <WeatherMap location={location} />
        </Suspense>
        <div className="map-layer-note"><MapPin size={15} /><span>Map tiles by OpenStreetMap contributors</span><span className="map-layer-unavailable">Live weather overlays require a separate weather-map API.</span></div>
      </section>
    </div>
  );
}

function AirQualityPage() {
  const { weather } = useWeather();
  const air = weather?.airQuality?.current;
  const info = getAqiInfo(air?.us_aqi);
  const pollutants = [
    { key: "pm2_5", label: "PM2.5", unit: "μg/m³", icon: CloudFog, text: "Fine particles" },
    { key: "pm10", label: "PM10", unit: "μg/m³", icon: Cloud, text: "Coarse particles" },
    { key: "ozone", label: "Ozone", unit: "μg/m³", icon: Sun, text: "Ground-level ozone" },
    { key: "nitrogen_dioxide", label: "Nitrogen dioxide", unit: "μg/m³", icon: Wind, text: "Combustion pollutant" },
    { key: "carbon_monoxide", label: "Carbon monoxide", unit: "μg/m³", icon: AirVent, text: "Combustion pollutant" },
  ];
  return (
    <div className="page-content">
      <div className="page-intro-row"><div><span className="eyebrow">WHAT’S IN THE AIR</span><h1>Air quality</h1><p>Understand the air around {useWeather().location.name}.</p></div></div>
      <section className={`panel air-quality-hero tone-${info.tone}`}>
        <div className="air-hero-copy"><span className="eyebrow">US AIR QUALITY INDEX</span><div className="air-aqi-number">{air?.us_aqi ?? "—"}<span>AQI</span></div><h2>{info.label}</h2><p>{info.advice}</p></div>
        <div className="air-gauge"><div className="air-gauge-ring"><AirVent size={35} /><strong>{air?.us_aqi ?? "—"}</strong><small>US AQI</small></div></div>
        <div className="aqi-scale"><span>Good</span><span>Moderate</span><span>Sensitive</span><span>Unhealthy</span><span>Hazardous</span><i style={{ left: `${Math.min(98, Math.max(1, Number(air?.us_aqi || 0) / 3))}%` }} /></div>
      </section>
      <section className="panel pollutants-panel">
        <CardHeading eyebrow="POLLUTANT BREAKDOWN" title="What's in your air" />
        <div className="pollutant-grid">
          {pollutants.map(({ key, label, unit: pollutantUnit, icon: Icon, text }) => (
            <article className="pollutant-card" key={key}>
              <span className="pollutant-icon"><Icon size={18} /></span><span className="pollutant-label">{label}</span>
              <strong>{air?.[key] === undefined || air?.[key] === null ? "Unavailable" : `${Number(air[key]).toFixed(1)} ${pollutantUnit}`}</strong>
              <small>{text}</small>
            </article>
          ))}
        </div>
      </section>
      <section className="health-note"><span className={`health-note-icon ${info.tone}`}><Heart size={18} /></span><span><strong>Take care of yourself</strong><small>{info.advice} These readings are informational and not a substitute for official public-health guidance.</small></span></section>
    </div>
  );
}

function SavedPage({ onOpenSearch, onToast }) {
  const { favorites, location, loadLocation, toggleFavorite, weather, unit } = useWeather();
  const daily = weather?.forecast?.daily;
  return (
    <div className="page-content">
      <div className="page-intro-row"><div><span className="eyebrow">YOUR PLACES</span><h1>Saved locations</h1><p>Keep the places you care about close at hand.</p></div><button className="button button-primary" onClick={onOpenSearch}><Plus size={16} /> Add a place</button></div>
      {favorites.length === 0 ? (
        <section className="empty-state panel"><span className="empty-state-icon"><Bookmark size={26} /></span><h2>Your saved places live here</h2><p>Save a city to keep its weather one click away.</p><button className="button button-primary" onClick={onOpenSearch}><Search size={16} /> Find a city</button></section>
      ) : (
        <div className="saved-grid">
          {favorites.map((place) => {
            const active = place.id === location.id;
            return (
              <article className={`saved-card panel${active ? " is-current" : ""}`} key={place.id}>
                <div className="saved-card-top"><span className="saved-pin"><MapPin size={16} /></span><button className="icon-button" onClick={() => { toggleFavorite(place); onToast(`${place.name} removed from saved places`); }} aria-label={`Remove ${place.name}`}><X size={16} /></button></div>
                <button className="saved-card-main" onClick={() => loadLocation(place)}>
                  <span className="saved-city">{place.name}</span><span className="saved-region">{place.admin1 ? `${place.admin1}, ` : ""}{place.country}</span>
                  {active && daily ? (
                    <span className="saved-weather"><WeatherGlyph kind={getWeatherKind(weather.forecast.current.weather_code, weather.forecast.current.is_day === 1)} size={29} /><strong>{temperature(weather.forecast.current.temperature_2m, unit)}°</strong><small>{weatherLabel(weather.forecast.current.weather_code, true)}</small></span>
                  ) : <span className="saved-current-label">{active ? "Selected location" : "Tap to view weather"}<ArrowUpRight size={14} /></span>}
                </button>
                {active && <span className="current-place-tag"><Check size={12} />CURRENT</span>}
              </article>
            );
          })}
          <button className="add-saved-card" onClick={onOpenSearch}><Plus size={20} /><span>Add another place</span></button>
        </div>
      )}
    </div>
  );
}

function SettingsPage({ onToast }) {
  const { theme, setTheme, unit, updateUnit, windUnit, updateWindUnit, timeFormat, updateTimeFormat } = useWeather();
  const selectSetting = (callback, value, label) => {
    callback(value);
    onToast(`${label} preference updated`);
  };
  return (
    <div className="page-content">
      <div className="page-intro-row"><div><span className="eyebrow">MAKE IT YOURS</span><h1>Settings</h1><p>A few small choices to make Atmos feel like yours.</p></div></div>
      <div className="settings-layout">
        <section className="panel settings-panel">
          <CardHeading eyebrow="DISPLAY" title="Appearance" />
          <div className="setting-row"><div className="setting-symbol"><Sun size={18} /></div><div className="setting-copy"><strong>Color theme</strong><small>Choose the look that feels right</small></div><div className="segmented-control"><button className={theme === "light" ? "selected" : ""} onClick={() => selectSetting(setTheme, "light", "Theme")}>Light</button><button className={theme === "dark" ? "selected" : ""} onClick={() => selectSetting(setTheme, "dark", "Theme")}>Dark</button></div></div>
          <div className="setting-row"><div className="setting-symbol"><Thermometer size={18} /></div><div className="setting-copy"><strong>Temperature</strong><small>Choose your preferred temperature unit</small></div><div className="segmented-control"><button className={unit === "celsius" ? "selected" : ""} onClick={() => selectSetting(updateUnit, "celsius", "Temperature")}>°C</button><button className={unit === "fahrenheit" ? "selected" : ""} onClick={() => selectSetting(updateUnit, "fahrenheit", "Temperature")}>°F</button></div></div>
          <div className="setting-row"><div className="setting-symbol"><Wind size={18} /></div><div className="setting-copy"><strong>Wind speed</strong><small>Choose how wind speed is displayed</small></div><div className="segmented-control"><button className={windUnit === "kmh" ? "selected" : ""} onClick={() => selectSetting(updateWindUnit, "kmh", "Wind speed")}>km/h</button><button className={windUnit === "ms" ? "selected" : ""} onClick={() => selectSetting(updateWindUnit, "ms", "Wind speed")}>m/s</button></div></div>
          <div className="setting-row"><div className="setting-symbol"><Timer size={18} /></div><div className="setting-copy"><strong>Time format</strong><small>Pick a clock style for forecasts</small></div><div className="segmented-control"><button className={timeFormat === "12h" ? "selected" : ""} onClick={() => selectSetting(updateTimeFormat, "12h", "Time format")}>12 hour</button><button className={timeFormat === "24h" ? "selected" : ""} onClick={() => selectSetting(updateTimeFormat, "24h", "Time format")}>24 hour</button></div></div>
        </section>
        <aside className="settings-aside">
          <section className="panel settings-note"><span className="settings-note-icon"><Globe2 size={19} /></span><h3>Weather without the clutter</h3><p>Atmos is powered by Open-Meteo and OpenStreetMap. Forecasts are fetched directly from your browser—no account or API key needed.</p><span className="data-source-note">Your preferences stay on this device.</span></section>
          <AlertSourceNote />
        </aside>
      </div>
    </div>
  );
}

function PageShell() {
  const locationPath = useLocation();
  const { theme } = useWeather();
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState("");
  const pageTitle = navItems.find((item) => item.to === locationPath.pathname)?.label
    || (locationPath.pathname === "/settings" ? "Settings" : "Overview");
  const reduceMotion = useReducedMotion();

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => setToast(""), 2700);
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className={`app-shell theme-${theme}`}>
      <AppSidebar onOpenSearch={() => setSearchOpen(true)} />
      <main className="main-shell">
        <Header pageTitle={pageTitle} onOpenSearch={() => setSearchOpen(true)} onToast={showToast} />
        <div className="main-scroll-area">
          <AnimatePresence mode="wait" initial={false}>
            <MotionDiv
              key={locationPath.pathname}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
            >
              <Routes location={locationPath}>
                <Route path="/" element={<DashboardPage onToast={showToast} />} />
                <Route path="/forecast" element={<ForecastPage />} />
                <Route path="/maps" element={<MapPage />} />
                <Route path="/air-quality" element={<AirQualityPage />} />
                <Route path="/saved" element={<SavedPage onOpenSearch={() => setSearchOpen(true)} onToast={showToast} />} />
                <Route path="/settings" element={<SettingsPage onToast={showToast} />} />
                <Route path="*" element={<DashboardPage onToast={showToast} />} />
              </Routes>
            </MotionDiv>
          </AnimatePresence>
          <footer className="app-footer"><span>Atmos <span>·</span> Weather for the way you live.</span><span>Forecasts by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></span></footer>
        </div>
      </main>
      <MobileNavigation />
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onToast={showToast} />
      <AnimatePresence>
        {toast && (
          <motion.div className="toast-message" role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <span><Check size={15} /></span>{toast}
          </motion.div>
        )}
      </AnimatePresence>
      <button className="floating-search" onClick={() => setSearchOpen(true)} aria-label="Search locations"><Search size={20} /></button>
    </div>
  );
}

export default function App() {
  return (
    <WeatherProvider>
      <BrowserRouter>
        <PageShell />
      </BrowserRouter>
    </WeatherProvider>
  );
}
