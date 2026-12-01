import { City } from '../models/City';

export function readCity(value: unknown): City | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (typeof data.placeId !== 'string' || !data.placeId.trim() ||
      data.placeId.startsWith('unknown_') ||
      typeof data.name !== 'string' || !data.name.trim()) return null;

  const optionalText = (field: unknown) =>
    field == null || typeof field === 'string';
  if (![data.address, data.country, data.icon].every(optionalText)) return null;

  const validCoordinate = (field: unknown, limit: number) =>
    field == null || (typeof field === 'number' && Number.isFinite(field) &&
      Math.abs(field) <= limit);
  if (!validCoordinate(data.latitude, 90) || !validCoordinate(data.longitude, 180)) {
    return null;
  }
  if (data.photoAttributions != null &&
      (!Array.isArray(data.photoAttributions) ||
        !data.photoAttributions.every(item => typeof item === 'string'))) return null;

  return {
    id: typeof data.id === 'number' && Number.isFinite(data.id) ? data.id : undefined,
    placeId: data.placeId,
    name: data.name,
    address: typeof data.address === 'string' && data.address.trim()
      ? data.address : data.name,
    country: typeof data.country === 'string' ? data.country : undefined,
    icon: typeof data.icon === 'string' ? data.icon : undefined,
    latitude: typeof data.latitude === 'number' ? data.latitude : undefined,
    longitude: typeof data.longitude === 'number' ? data.longitude : undefined,
    photoAttributions: Array.isArray(data.photoAttributions) ? data.photoAttributions : undefined,
  };
}
