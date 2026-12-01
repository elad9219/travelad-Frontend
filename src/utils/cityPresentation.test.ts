import { cityLabel, destinationLabel } from './cityPresentation';

test.each([
  ['New York, NY, USA', 'New York, New York, USA'],
  ['New York City, New York, United States', 'New York City, New York, USA'],
  ['Los Angeles, CA, USA', 'Los Angeles, California, USA'],
  ['Paris, Texas, United States', 'Paris, Texas, USA'],
  ['Washington, DC, United States of America', 'Washington, District of Columbia, USA'],
  ['Miami, United States', 'Miami, USA'],
  ['Rome, Lazio, Italy', 'Rome, Italy'],
  ['Paris, Ile-de-France, France', 'Paris, France'],
  ['London', 'London'],
])('formats %s as %s', (value, expected) => {
  expect(cityLabel(value)).toBe(expected);
});

test('preserves regions for ambiguous non-US cities', () => {
  const alternatives = ['Cambridge, England, United Kingdom', 'Cambridge, Scotland, United Kingdom'];
  expect(cityLabel(alternatives[0], alternatives)).toBe(alternatives[0]);
});

test('uses the resolved state for shortcuts and country-only US routes', () => {
  const place = { name: 'New York', address: 'New York, NY, USA', country: 'USA' };
  expect(destinationLabel('New York', place)).toBe('New York, New York, USA');
  expect(destinationLabel('New York, USA', place)).toBe('New York, New York, USA');
});

test('does not infer a state or override the selected state', () => {
  expect(destinationLabel('Miami, USA', { address: 'Miami, France' })).toBe('Miami, USA');
  expect(destinationLabel('Portland, Maine, United States', { address: 'Portland, OR, USA' })).toBe('Portland, Maine, USA');
});