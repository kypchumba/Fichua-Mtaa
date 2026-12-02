import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  clampToKenyaBounds,
  isWithinKenyaBounds,
  KENYA_BOUNDS,
} from "../map/kenyaBounds";

const KENYA_CENTER = [-0.0236, 37.9062];
const selectionBounds = L.latLngBounds(KENYA_BOUNDS);
const markerIcon = L.divIcon({
  className: "kenya-location-marker",
  html: "<span></span>",
  iconSize: [24, 32],
  iconAnchor: [12, 30],
});


function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      const { lat, lng } = event.latlng;
      if (isWithinKenyaBounds(lat, lng)) {
        onSelect({ latitude: lat, longitude: lng });
      }
    },
  });
  return null;
}

function MapReference({ mapRef }) {
  const map = useMap();

  useEffect(() => {
    mapRef.current = map;
    map.invalidateSize();
    return () => {
      mapRef.current = null;
    };
  }, [map, mapRef]);

  return null;
}

export function LocationMapView({ latitude, longitude }) {
  return (
    <div className="location-map-frame location-map-view">
      <MapContainer
        center={[latitude, longitude]}
        zoom={13}
        minZoom={5}
        maxZoom={18}
        maxBounds={KENYA_BOUNDS}
        maxBoundsViscosity={1}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]} icon={markerIcon} />
      </MapContainer>
    </div>
  );
}

export default function LeafletMapPicker({
  initialPosition,
  onCancel,
  onConfirm,
}) {
  const [position, setPosition] = useState(
    initialPosition
      ? [initialPosition.latitude, initialPosition.longitude]
      : null,
  );
  const [locationError, setLocationError] = useState("");
  const [locating, setLocating] = useState(false);
  const mapRef = useRef(null);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError("Location services are not available in this browser.");
      return;
    }

    setLocationError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        if (!isWithinKenyaBounds(coords.latitude, coords.longitude)) {
          setLocationError(
            "Your current location is outside this map’s approximate Kenya selection area. Choose a point on the map instead.",
          );
          return;
        }
        const next = [coords.latitude, coords.longitude];
        setPosition(next);
        mapRef.current?.setView(next, Math.max(mapRef.current.getZoom(), 12));
      },
      () => {
        setLocating(false);
        setLocationError(
          "Could not access your location. You can still select a point on the map.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  function finishSelection() {
    if (!position) return;
    onConfirm({ latitude: position[0], longitude: position[1] });
  }

  return (
    <div className="location-map-picker">
      <div className="location-map-frame">
        <MapContainer
          center={position || KENYA_CENTER}
          zoom={position ? 12 : 5}
          minZoom={5}
          maxZoom={18}
          maxBounds={KENYA_BOUNDS}
          maxBoundsViscosity={1}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onSelect={(next) => setPosition([next.latitude, next.longitude])} />
          <MapReference mapRef={mapRef} />
          {position && (
            <Marker
              position={position}
              icon={markerIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const point = event.target.getLatLng();
                  const bounded = clampToKenyaBounds(point.lat, point.lng);
                  setPosition([bounded.latitude, bounded.longitude]);
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      <p className="map-guidance">
        Click the map to place a marker, or drag the marker to adjust it. The
        approximate selection bounds cover Kenya and are not its exact border.
      </p>
      {position && (
        <output className="map-coordinate-readout" aria-live="polite">
          Latitude {position[0].toFixed(5)} · Longitude {position[1].toFixed(5)}
        </output>
      )}
      {locationError && (
        <p className="map-location-error" role="alert">
          {locationError}
        </p>
      )}
      <div className="location-map-actions">
        <button
          className="button button-outline"
          disabled={locating}
          onClick={useCurrentLocation}
          type="button"
        >
          {locating ? "Finding location…" : "Use my current location"}
        </button>
        <div>
          <button className="button button-outline" onClick={onCancel} type="button">
            Cancel
          </button>
          <button
            className="button button-primary"
            disabled={!position}
            onClick={finishSelection}
            type="button"
          >
            Confirm location
          </button>
        </div>
      </div>
    </div>
  );
}