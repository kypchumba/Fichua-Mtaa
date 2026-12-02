// Approximate rectangular selection bounds; these are not Kenya's exact border.
export const KENYA_BOUNDS = [
  [-4.7, 33.8],
  [5.2, 42.0],
];

export function isWithinKenyaBounds(latitude, longitude) {
  return (
    latitude >= KENYA_BOUNDS[0][0] &&
    latitude <= KENYA_BOUNDS[1][0] &&
    longitude >= KENYA_BOUNDS[0][1] &&
    longitude <= KENYA_BOUNDS[1][1]
  );
}

export function clampToKenyaBounds(latitude, longitude) {
  return {
    latitude: Math.min(
      KENYA_BOUNDS[1][0],
      Math.max(KENYA_BOUNDS[0][0], latitude),
    ),
    longitude: Math.min(
      KENYA_BOUNDS[1][1],
      Math.max(KENYA_BOUNDS[0][1], longitude),
    ),
  };
}