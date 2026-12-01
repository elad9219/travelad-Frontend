import { validCity } from './cityInput';

test.each([
  'São Paulo', "St. John's", 'Baden-Baden', '東京',
  'Washington, D.C.', 'A+B%20C', 'Gdańsk', '  London  ', 'B2',
])('accepts city names: %s', value => {
  expect(validCity(value)).toBe(true);
});

test.each([
  '', '   ', '*^#', '123', '😀', '\u200b', 'Paris\u0001',
  'Paris\u202e', '90.1,0', '0,-181', '1e999,0', '0,0',
  '1e-7, 0', 'a'.repeat(121), null, {},
])('rejects invalid city input: %j', value => {
  expect(validCity(value)).toBe(false);
});
