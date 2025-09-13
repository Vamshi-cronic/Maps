export type Coordinates = {
  lat: number;
  lng: number;
};

/**
 * Calculates the distance between two coordinates in meters using the Haversine formula.
 * @param coords1 - The first coordinate.
 * @param coords2 - The second coordinate.
 * @returns The distance in meters.
 */
export function haversineDistance(
  coords1: Coordinates,
  coords2: Coordinates,
): number {
  const R = 6371e3; // Earth's radius in meters
  const lat1Rad = (coords1.lat * Math.PI) / 180;
  const lat2Rad = (coords2.lat * Math.PI) / 180;
  const deltaLatRad = ((coords2.lat - coords1.lat) * Math.PI) / 180;
  const deltaLngRad = ((coords2.lng - coords1.lng) * Math.PI) / 180;

  const a =
    Math.sin(deltaLatRad / 2) * Math.sin(deltaLatRad / 2) +
    Math.cos(lat1Rad) *
      Math.cos(lat2Rad) *
      Math.sin(deltaLngRad / 2) *
      Math.sin(deltaLngRad / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}
