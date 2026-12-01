import { City } from '../models/City';
import { isUnitedStates, usState } from './cityPresentation';
import { validCity } from './cityInput';

export function countryKey(value: string): string {
  const name = value.normalize('NFD').replace(new RegExp('\\p{M}', 'gu'), '')
    .trim().toLowerCase();
  if (isUnitedStates(name)) return 'united states';
  switch (name) {
    case 'uk': case 'u.k.': case 'great britain': return 'united kingdom';
    case 'uae': case 'u.a.e.': return 'united arab emirates';
    case 'czech republic': return 'czechia';
    case 'republic of korea': return 'south korea';
    case 'turkiye': return 'turkey';
    case 'the netherlands': return 'netherlands';
    default: return name;
  }
}

export function normalizedAddress(value: string): string {
  const parts = value.split(',').map(part => part.trim()).filter(Boolean);
  const last = parts.length - 1;
  if (last < 1) return value.trim();
  const country = countryKey(parts[last]);
  if (country === 'united states') {
    parts[last] = 'United States';
    if (last > 1) parts[last - 1] = usState(parts[last - 1]) || parts[last - 1];
  } else if (country === 'united kingdom') {
    parts[last] = 'United Kingdom';
  }
  return parts.join(', ');
}

export function destinationQuery(requested: string, place: City): string {
  const address = normalizedAddress(place.address || '');
  const resolved = address.includes(',')
    ? address
    : normalizedAddress([place.name || requested, place.country].filter(Boolean).join(', '));
  // A full selected label contains the administrative region used by the local index.
  // Retain it unless the index can identify a more precise matching record.
  if (requested.split(',').length >= 3) return normalizedAddress(requested);
  if (!resolved.includes(',') && requested.includes(',')) return normalizedAddress(requested);
  return validCity(resolved) ? resolved : normalizedAddress(requested);
}

export function matchesSelectedState(requested: string, place: City): boolean {
  const selected = normalizedAddress(requested).split(',').map(part => part.trim());
  const resolved = normalizedAddress(place.address || '').split(',').map(part => part.trim());
  if (selected.length < 3 || resolved.length < 3 ||
      !isUnitedStates(selected[selected.length - 1]) ||
      !isUnitedStates(resolved[resolved.length - 1])) return true;
  const expected = usState(selected[selected.length - 2]);
  const actual = usState(resolved[resolved.length - 2]);
  return !expected || !actual || expected === actual;
}

export function placeCoordinates(place: City): [number, number] | undefined {
  const { latitude, longitude } = place;
  return typeof latitude === 'number' && Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    typeof longitude === 'number' && Number.isFinite(longitude) && Math.abs(longitude) <= 180
    ? [latitude, longitude] : undefined;
}
