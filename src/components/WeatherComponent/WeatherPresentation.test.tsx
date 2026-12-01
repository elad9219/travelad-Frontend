import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import WeatherComponent from './WeatherComponent';

jest.mock('axios', () => ({
  get: jest.fn(),
}));

const get = axios.get as jest.Mock;

const readings = {
  city: 'Paris',
  country: 'France',
  temperatureC: 6.7,
  condition: 'Partly cloudy',
  conditionIcon: '',
  windSpeedKph: 18.3,
  humidity: 75,
  lastUpdated: '2026-11-29 10:15',
};

beforeEach(() => {
  localStorage.clear();

  get.mockReset().mockResolvedValue({
    data: readings,
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
});

test('defaults to rounded Celsius and changes to Fahrenheit without fetching again', async () => {
  render(<WeatherComponent city="Paris" />);

  expect(
    await screen.findByText('7°C')
  ).toBeInTheDocument();

  const celsius = screen.getByRole('button', {
    name: 'Celsius',
  });

  const fahrenheit = screen.getByRole('button', {
    name: 'Fahrenheit',
  });

  expect(celsius).toHaveAttribute('aria-pressed', 'true');

  fireEvent.click(fahrenheit);

  expect(screen.getByText('44°F')).toBeInTheDocument();

  expect(fahrenheit).toHaveAttribute('aria-pressed', 'true');
  expect(celsius).toHaveAttribute('aria-pressed', 'false');

  expect(
    screen.getByText('Wind Speed: 18.3 km/h')
  ).toBeInTheDocument();

  expect(
    screen.getByText('Humidity: 75%')
  ).toBeInTheDocument();

  expect(
    screen.getByText('Partly cloudy')
  ).toBeInTheDocument();

  fireEvent.click(celsius);

  expect(screen.getByText('7°C')).toBeInTheDocument();

  expect(get).toHaveBeenCalledTimes(1);
});

test('remembers the selected temperature unit after the card remounts', async () => {
  const view = render(
    <WeatherComponent city="Paris" />
  );

  await screen.findByText('7°C');

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Fahrenheit',
    })
  );

  view.unmount();

  get.mockResolvedValue({
    data: {
      ...readings,
      city: 'Tokyo',
      country: 'Japan',
      temperatureC: -5.6,
    },
  });

  render(<WeatherComponent city="Tokyo" />);

  expect(
    await screen.findByText('22°F')
  ).toBeInTheDocument();

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Celsius',
    })
  );

  expect(screen.getByText('-6°C')).toBeInTheDocument();

  expect(get).toHaveBeenCalledTimes(2);
});

test('storage failures do not prevent changing the temperature unit', async () => {
  jest.spyOn(Storage.prototype, 'getItem')
    .mockImplementation(() => {
      throw new Error('Unavailable');
    });

  jest.spyOn(Storage.prototype, 'setItem')
    .mockImplementation(() => {
      throw new Error('Unavailable');
    });

  render(<WeatherComponent city="Paris" />);

  expect(
    await screen.findByText('7°C')
  ).toBeInTheDocument();

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Fahrenheit',
    })
  );

  expect(screen.getByText('44°F')).toBeInTheDocument();

  expect(get).toHaveBeenCalledTimes(1);
});