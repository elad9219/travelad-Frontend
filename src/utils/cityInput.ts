export const MAX_CITY_LENGTH = 120;
export const CITY_INPUT_MESSAGE = 'Enter a city name of up to 120 characters.';

const letter = new RegExp('\\p{L}', 'u');
const invalidCharacter = new RegExp('[\\p{Cc}\\p{Cf}\\p{Cs}]', 'u');
const number = '[+-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:[eE][+-]?[0-9]+)?';
const coordinates = new RegExp('^' + number + '\\s*,\\s*' + number + '$');

export function validCity(value: unknown): value is string {
  return typeof value === 'string' &&
    value.length <= MAX_CITY_LENGTH &&
    letter.test(value) &&
    !invalidCharacter.test(value.replace(/[\u200c\u200d]/g, '')) &&
    !coordinates.test(value.trim());
}
