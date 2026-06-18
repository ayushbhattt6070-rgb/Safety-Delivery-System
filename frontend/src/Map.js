import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import "./Map.css";

// Fix marker issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const Map = () => {
  const mapRef = useRef(null);
  const routingRef = useRef(null);

  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [dangerZones, setDangerZones] = useState([]);

  // 🟢 INIT MAP
  useEffect(() => {
    mapRef.current = L.map("map").setView([30.3165, 78.0322], 10);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
    }).addTo(mapRef.current);
  }, []);

  // 🔥 FETCH DANGER ZONES FROM BACKEND
  useEffect(() => {
    fetch("http://localhost:5000/danger-zones")
      .then((res) => res.json())
      .then((data) => {
        setDangerZones(data);

        // draw circles
        data.forEach((zone) => {
          L.circle([zone.lat, zone.lng], {
            color: "red",
            fillColor: "#f03",
            fillOpacity: 0.4,
            radius: zone.radius,
          }).addTo(mapRef.current);
        });
      })
      .catch((err) => console.error("Backend error:", err));
  }, []);

  // 📏 Distance (Haversine)
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // 🚀 ROUTE LOGIC
  const handleRoute = async () => {
    try {
      const src = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${source}`
      ).then((res) => res.json());

      const dest = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${destination}`
      ).then((res) => res.json());

      if (!src[0] || !dest[0]) {
        alert("Location not found");
        return;
      }

      const A = L.latLng(src[0].lat, src[0].lon);
      const B = L.latLng(dest[0].lat, dest[0].lon);

      // remove old route safely
      if (routingRef.current) {
        try {
          routingRef.current.getPlan().setWaypoints([]);
          mapRef.current.removeControl(routingRef.current);
        } catch {}
        routingRef.current = null;
      }

      const control = L.Routing.control({
        waypoints: [A, B],
        routeWhileDragging: false,
        addWaypoints: false,
      }).addTo(mapRef.current);

      routingRef.current = control;

      control.on("routesfound", function (e) {
        const route = e.routes[0].coordinates;

        let unsafe = false;

        // 🔍 check against backend zones
        route.forEach((point) => {
          dangerZones.forEach((zone) => {
            const dist = getDistance(
              point.lat,
              point.lng,
              zone.lat,
              zone.lng
            );

            if (dist < zone.radius + 200) {
              unsafe = true;
            }
          });
        });

        if (unsafe) {
          alert("⚠️ Unsafe route detected. Rerouting...");

          setTimeout(() => {
            try {
              mapRef.current.removeControl(control);

              const zone = dangerZones[0];

              const dx = B.lng - A.lng;
              const dy = B.lat - A.lat;

              const offset = 0.08;

              const safePoint = L.latLng(
                zone.lat + offset * dy,
                zone.lng - offset * dx
              );

              routingRef.current = L.Routing.control({
                waypoints: [A, safePoint, B],
                routeWhileDragging: false,
              }).addTo(mapRef.current);

            } catch (err) {
              console.warn("Reroute error", err);
            }
          }, 100);
        }
      });

    } catch (err) {
      console.error(err);
      alert("Error generating route");
    }
  };

  return (
    <div className="app-container">

      <div className="header">
        <h1>Safety Delivery System</h1>
        <p>Backend-powered circular danger zones</p>
      </div>

      <div className="search-box">
        <input
          type="text"
          placeholder="Enter Source"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />

        <input
          type="text"
          placeholder="Enter Destination"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
        />

        <button onClick={handleRoute}>Find Route</button>
      </div>

      <div id="map" className="map-container"></div>
    </div>
  );
};

export default Map;