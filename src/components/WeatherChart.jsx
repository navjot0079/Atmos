import {
  LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer
} from "recharts";

const WeatherChart = ({ data }) => {
  // Format time labels to HH:MM
  const formattedData = data.map(item => ({
    time: item.time.split(" ")[1].substring(0, 5),
    temp: item.temp_c,
    humidity: item.humidity,
    wind: item.wind_kph
  }));

  return (
        
    <div className="weather-chart">
      <h2 className="chart-title">24-Hour Weather Trends</h2>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={formattedData}>
          <XAxis dataKey="time" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="temp" stroke="#FF5733" name="Temperature (°C)" />
          <Line type="monotone" dataKey="humidity" stroke="#3498db" name="Humidity (%)" />
          <Line type="monotone" dataKey="wind" stroke="#2ecc71" name="Wind (kph)" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default WeatherChart;
