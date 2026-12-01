export function cityNameOnly(value: string): string {
  return value.split(',')[0].trim();
}

const usStates: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas',
  CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii',
  ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas',
  KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi',
  MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia',
  WI: 'Wisconsin', WY: 'Wyoming',
};

export function isUnitedStates(country: string): boolean {
  return ['us', 'usa', 'united states', 'united states of america'].includes(
    country.toLowerCase().replace(/\./g, '').trim()
  );
}

export function usState(value: string): string | undefined {
  return usStates[value.toUpperCase()] || Object.values(usStates).find(
    state => state.toLowerCase() === value.toLowerCase()
  );
}

export function destinationLabel(
  requestedCity: string,
  place?: { name?: string; address?: string; country?: string } | null
): string {
  const parts = requestedCity.split(',').map(part => part.trim());
  const address = place?.address || '';

  if (parts.length === 2 && isUnitedStates(parts[1])) {
    const resolved = address.split(',').map(part => part.trim());
    const country = resolved[resolved.length - 1];
    const state = resolved.length >= 3 && isUnitedStates(country)
      ? usState(resolved[resolved.length - 2])
      : undefined;

    return [parts[0], state, 'USA'].filter(Boolean).join(', ');
  }

  return cityLabel(requestedCity.includes(',')
    ? requestedCity
    : address.includes(',')
      ? address
      : [place?.name || requestedCity, place?.country].filter(Boolean).join(', ')
  );
}

export function cityLabel(
  value: string,
  alternatives: string[] = []
): string {
  const parts = value.split(',').map(part => part.trim());

  const country = parts[parts.length - 1];

  if (parts.length >= 2 && isUnitedStates(country)) {
    const state = parts.length >= 3 ? usState(parts[parts.length - 2]) : undefined;

    return [parts[0], state, 'USA'].filter(Boolean).join(', ');
  }

  if (parts.length < 3) return value;

  const name = parts[0];

  const duplicate = alternatives.some(other => {
    if (other === value) return false;

    const fields = other.split(',').map(part => part.trim());

    return (
      fields[0] === name &&
      fields[fields.length - 1] === country
    );
  });

  return duplicate ? value : `${name}, ${country}`;
}
