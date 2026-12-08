import { useEffect, useMemo } from "react";
import { Circle, MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const locationIcon = L.divIcon({
  className: "map-marker-wrap",
  html: '<span class="map-marker"><i></i></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

export default function WeatherMap({ location }) {
  const center = useMemo(
    () => [location.latitude, location.longitude],
    [location.latitude, location.longitude],
  );

  return (
    <div className="map-frame">
      <MapContainer center={center} zoom={8} scrollWheelZoom className="weather-map">
        <RecenterMap center={center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Circle
          center={center}
          radius={16000}
          pathOptions={{ color: "#69c7e7", fillColor: "#69c7e7", fillOpacity: 0.1 }}
        />
        <Marker position={center} icon={locationIcon}>
          <Tooltip direction="top" offset={[0, -13]} permanent>
            {location.name}
          </Tooltip>
        </Marker>
      </MapContainer>
    </div>
  );
}
