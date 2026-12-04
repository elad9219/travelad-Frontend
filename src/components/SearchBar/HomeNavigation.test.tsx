import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  MemoryRouter,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import axios from 'axios';
import SearchBar from './SearchBar';
import { selectHeroPhoto } from './HomeNavigation';
import { findCityPhoto } from '../../pages/PlaceDetails/CityPhoto';

jest.mock('axios', () => ({
  get: jest.fn(),
  delete: jest.fn(),
}));

jest.mock('../../utils/backendReadiness', () => ({
  waitForBackend: () => Promise.resolve(),
}));

jest.mock('../../utils/userIdentity', () => ({
  getUserId: () => 'browser-id',
}));

jest.mock('./citySuggestions', () => ({
  normalizeCitySearch: (value: string) =>
    value.trim().toLowerCase(),
  getCitySuggestions: () => Promise.resolve([]),
}));

function Harness() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <>
      <SearchBar
        onSearch={city =>
          navigate(`/${encodeURIComponent(city)}`)
        }
      />

      <output data-testid="path">{pathname}</output>

      <button onClick={() => navigate(-1)}>
        Back
      </button>
    </>
  );
}

beforeEach(() => {
  (axios.get as jest.Mock).mockResolvedValue({
    data: ['London', 'Paris'],
  });
});

test('home link resets the search while preserving history and the browser identity', async () => {
  render(
    <MemoryRouter>
      <Harness />
    </MemoryRouter>
  );

  await waitFor(() =>
    expect(axios.get).toHaveBeenCalledTimes(1)
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Explore Paris' })
  );

  expect(screen.getByTestId('path')).toHaveTextContent(
    '/Paris%2C%20Ile-de-France%2C%20France'
  );

  const input = screen.getByRole('textbox', { name: 'City name' });

  expect(input).toHaveValue('Paris, France');

  fireEvent.click(
    screen.getByRole('link', { name: 'Travelad home' })
  );

  expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/);
  expect(input).toHaveValue('');

  fireEvent.focus(input);

  expect(
    await screen.findByRole('button', { name: 'London' })
  ).toBeInTheDocument();

  expect(axios.delete).not.toHaveBeenCalled();
  expect(axios.get).toHaveBeenCalledTimes(1);
});

test('browser back to the home route also resets the search', async () => {
  render(
    <MemoryRouter>
      <Harness />
    </MemoryRouter>
  );

  await waitFor(() =>
    expect(axios.get).toHaveBeenCalledTimes(1)
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Explore Paris' })
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Back' })
  );

  expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/);

  expect(
    screen.getByRole('textbox', { name: 'City name' })
  ).toHaveValue('');
});

test('home backgrounds vary and destination backgrounds never repeat the main local photo', () => {
  expect(
    selectHeroPhoto(null, 0)?.key
  ).not.toBe(
    selectHeroPhoto(null, .99)?.key
  );

  const paris = {
    name: 'Paris',
    country: 'France',
  };

  expect(
    selectHeroPhoto(paris, 0)
  ).toMatchObject({
    key: 'paris',
    folder: 'hero-images',
  });

  expect(
    selectHeroPhoto(paris, 0)?.sourceUrl
  ).not.toBe(
    findCityPhoto(paris)?.sourceUrl
  );

  const budapest = {
    name: 'Budapest',
    country: 'Hungary',
  };

  expect(
    selectHeroPhoto(budapest, 0)?.key
  ).not.toBe('budapest');

  expect(
    selectHeroPhoto(
      { name: 'Paris', country: 'USA' },
      0
    )?.folder
  ).toBe('city-images');
});

test('suggestions are anchored to the form and typing does not rotate the background', async () => {
  const { container } = render(
    <MemoryRouter>
      <SearchBar onSearch={jest.fn()} />
    </MemoryRouter>
  );

  const input = screen.getByRole('textbox', {
    name: 'City name',
  });

  const src = container
    .querySelector('.travelad-hero-art img')
    ?.getAttribute('src');

  fireEvent.focus(input);

  await screen.findByRole('button', {
    name: 'London',
  });

  expect(
    container.querySelector('.search-form-anchor .recent-cities')
  ).toBeInTheDocument();

  fireEvent.change(input, {
    target: { value: 'Par' },
  });

  expect(
    container.querySelector('.travelad-hero-art img')
      ?.getAttribute('src')
  ).toBe(src);
});
