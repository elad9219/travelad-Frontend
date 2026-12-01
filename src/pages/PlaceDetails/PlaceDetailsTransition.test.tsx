import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  MemoryRouter,
  Route,
  Routes,
} from 'react-router-dom';
import axios from 'axios';
import PlaceDetails from './PlaceDetails';

const mockWeather = jest.fn();
const mockHotels = jest.fn();

const barcelona = 'Barcelona, Catalonia, Spain';

jest.mock('axios', () => ({
  get: jest.fn(),
}));

jest.mock('../../utils/backendReadiness', () => ({
  warmBackend: () => Promise.resolve(),
  waitForBackend: () => Promise.resolve(),
}));

jest.mock(
  '../../components/SearchBar/SearchBar',
  () => ({ onSearch }: any) => (
    <button onClick={() => onSearch('Barcelona, Catalonia, Spain')}>
      Barcelona
    </button>
  )
);

jest.mock(
  '../../components/WeatherComponent/WeatherComponent',
  () => ({ city, displayName }: any) => {
    mockWeather(city, displayName);

    return <div data-testid="weather">{city}</div>;
  }
);

jest.mock(
  '../../components/HotelComponent/HotelComponent',
  () => ({ cityName, countryName }: any) => {
    mockHotels(cityName, countryName);

    return null;
  }
);

jest.mock(
  '../../components/FlightComponent/FlightComponent',
  () => () => null
);

jest.mock(
  '../../components/AttractionComponent/AttractionComponent',
  () => () => null
);

jest.mock(
  '../../components/MapComponent/MapComponent',
  () => () => null
);

jest.mock(
  '../../components/Loader/Loader',
  () => () => null
);

test('never renders a new city with coordinates or country from the previous city', async () => {
  const get = axios.get as jest.Mock;

  get.mockResolvedValueOnce({
    data: {
      name: 'Paris',
      placeId: 'paris-id',
      country: 'France',
      latitude: 48.85,
      longitude: 2.35,
    },
  }).mockResolvedValueOnce({
    data: {
      name: 'Barcelona',
      placeId: 'barcelona-id',
      country: 'Spain',
      latitude: 41.38,
      longitude: 2.16,
    },
  });

  render(
    <MemoryRouter initialEntries={['/Paris']}>
      <Routes>
        <Route path="/:cityName" element={<PlaceDetails />} />
      </Routes>
    </MemoryRouter>
  );

  await screen.findByTestId('weather');

  expect(mockWeather).toHaveBeenCalledWith(
    '48.85,2.35',
    'Paris, France'
  );

  expect(
    screen.getByText('Paris, France')
  ).toBeInTheDocument();

  fireEvent.click(
    screen.getByRole('button', { name: 'Barcelona' })
  );

  await waitFor(() =>
    expect(screen.getByTestId('weather'))
      .toHaveTextContent('41.38,2.16')
  );

  expect(mockWeather).not.toHaveBeenCalledWith(
    '48.85,2.35',
    'Barcelona, Spain'
  );

  expect(mockHotels).not.toHaveBeenCalledWith(
    barcelona,
    'France'
  );

  expect(mockHotels).toHaveBeenCalledWith(
    barcelona,
    'Spain'
  );

  expect(mockWeather).toHaveBeenCalledWith(
    '41.38,2.16',
    'Barcelona, Spain'
  );

  expect(
    screen.getByText('Barcelona, Spain')
  ).toBeInTheDocument();

  expect(get).toHaveBeenCalledTimes(2);
});
