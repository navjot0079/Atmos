const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

export const DEFAULT_LOCATION = {
  id: "ambala-india",
  name: "Ambala",
  admin1: "Haryana",
  country: "India",
  latitude: 30.3782,
  longitude: 76.7767,
};

async function requestJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather service returned ${response.status}. Please try again.`);
  }
  return response.json();
}

export async function searchLocations(query) {
  const params = new URLSearchParams({
    name: query,
    count: "7",
    language: "en",
    format: "json",
  });
  const data = await requestJson(`${GEOCODING_URL}?${params}`);
  return data.results || [];
}

export async function fetchWeather(location) {
  const shared = {
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    timezone: "auto",
  };
  const forecastParams = new URLSearchParams({
    ...shared,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,visibility,dew_point_2m",
    hourly:
      "temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,is_day,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,uv_index,pressure_msl",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max",
    forecast_days: "7",
  });
  const airParams = new URLSearchParams({
    ...shared,
    current:
      "us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,sulphur_dioxide",
  });

  const [forecast, airQuality] = await Promise.all([
    requestJson(`${FORECAST_URL}?${forecastParams}`),
    requestJson(`${AIR_QUALITY_URL}?${airParams}`).catch(() => null),
  ]);
  return { forecast, airQuality };
}

export function getWeatherDescription(code) {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rain";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Weather conditions";
}

export function getWeatherKind(code, isDay = true) {
  if (!isDay && code === 0) return "night";
  if ([0, 1].includes(code)) return "sunny";
  if ([2, 3].includes(code)) return "cloudy";
  if ([45, 48].includes(code)) return "fog";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rainy";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snowy";
  if ([95, 96, 99].includes(code)) return "stormy";
  return "cloudy";
}
