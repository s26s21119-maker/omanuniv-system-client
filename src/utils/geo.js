// Location helpers for the browser (the server repeats the same distance check, so the browser is never trusted alone).
const EARTH_RADIUS_METERS = 6371000;
const toRadians = degrees => (degrees * Math.PI) / 180;

// Haversine formula: distance in meters between two GPS points
export function distanceMeters(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

// Readable distance: "450 m" or "3.2 km"
export function formatMeters(meters) {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

// Asks the browser for the current position (the user must allow it).
// Resolves with { latitude, longitude, accuracy } or rejects with an Error that has a readable message.
export function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Location is not supported by this browser.")); return; }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      err => reject(new Error(err.code === 1
        ? "Location permission was denied. Allow location access in the browser and try again."
        : "Your location could not be determined. Check your connection and try again.")),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

// Link that opens a point on OpenStreetMap
export const mapLink = (latitude, longitude) => `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
