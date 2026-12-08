import { useContext } from "react";
import WeatherContext from "./weather-context";

export default function useWeather() {
  const context = useContext(WeatherContext);
  if (!context) throw new Error("useWeather must be used within WeatherProvider.");
  return context;
}
