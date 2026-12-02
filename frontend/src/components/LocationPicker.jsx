import { lazy, Suspense, useState } from "react";

const LeafletMapPicker = lazy(() => import("./LeafletMapPicker"));

export function formatCoordinates(latitude, longitude) {
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

export function LocationPicker({ latitude, longitude, onChange }) {
  const [mapOpen, setMapOpen] = useState(false);
  const hasSelection = Number.isFinite(latitude) && Number.isFinite(longitude);
  const selectedLocation = hasSelection ? { latitude, longitude } : null;

  function confirmLocation(location) {
    onChange(location);
    setMapOpen(false);
  }

  function clearLocation() {
    onChange(null);
    setMapOpen(false);
  }

  return (
    <section className="map-picker-field" aria-labelledby="map-picker-label">
      <div className="map-picker-heading">
        <div>
          <h2 id="map-picker-label">
            Location on Map <span className="optional">(Optional)</span>
          </h2>
          <p>
            Choose an approximate point in Kenya. The map selection area is a
            rectangular guide, not the exact national boundary.
          </p>
        </div>
        {selectedLocation && (
          <button
            className="text-button map-clear-button"
            onClick={clearLocation}
            type="button"
          >
            Remove location
          </button>
        )}
      </div>

      {selectedLocation ? (
        <p className="map-selection-confirmation" role="status">
          <span aria-hidden="true">✓</span>
          Location selected: {formatCoordinates(latitude, longitude)}
        </p>
      ) : (
        <button
          className="button button-outline map-open-button"
          onClick={() => setMapOpen(true)}
          type="button"
        >
          Select location on map
        </button>
      )}

      {mapOpen && (
        <Suspense fallback={<p className="map-loading">Loading map…</p>}>
          <LeafletMapPicker
            initialPosition={selectedLocation}
            onCancel={() => setMapOpen(false)}
            onConfirm={confirmLocation}
          />
        </Suspense>
      )}
    </section>
  );
}

export default LocationPicker;