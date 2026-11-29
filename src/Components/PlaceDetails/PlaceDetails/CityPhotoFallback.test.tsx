import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import CityPhoto from './CityPhoto';

const wiki = {
  provider: 'wikimedia',
  url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/City.jpg',
  author: 'Wiki author',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:City.jpg',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
};

const google = {
  provider: 'google',
  url: 'https://lh3.googleusercontent.com/photo',
  photoAttributions: ['Google author'],
};

const city = {
  name: 'Nashville',
  country: 'USA',
  placeId: 'nashville-id',
};

const originalFetch = global.fetch;
const request = jest.fn();

beforeEach(() => {
  request.mockReset();
  global.fetch = request;
});

afterEach(() => {
  global.fetch = originalFetch;
});

const response = (data: unknown) => ({
  ok: true,
  status: 200,
  json: async () => data,
});

test('local photography triggers no remote photo request', async () => {
  render(
    <CityPhoto
      place={{
        name: 'London',
        country: 'UK',
        placeId: 'london-id',
      }}
    />
  );

  expect(screen.getByRole('img')).toHaveAttribute(
    'src',
    expect.stringContaining('london.webp')
  );

  await Promise.resolve();

  expect(request).not.toHaveBeenCalled();
});

test('loads Wikimedia once and switches to Google only after image failure', async () => {
  request
    .mockResolvedValueOnce(response(wiki))
    .mockResolvedValueOnce(response(google));

  render(
    <React.StrictMode>
      <CityPhoto place={city} />
    </React.StrictMode>
  );

  const img = await screen.findByRole('img');

  expect(img).toHaveAttribute('src', wiki.url);
  expect(screen.getByText('Wiki author')).toBeInTheDocument();
  expect(request).toHaveBeenCalledTimes(1);

  expect(
    new URL(request.mock.calls[0][0]).searchParams.get('source')
  ).toBe('auto');

  fireEvent.error(img);

  await waitFor(() =>
    expect(screen.getByRole('img')).toHaveAttribute(
      'src',
      google.url
    )
  );

  expect(request).toHaveBeenCalledTimes(2);

  expect(
    new URL(request.mock.calls[1][0]).searchParams.get('source')
  ).toBe('google');

  expect(screen.queryByText('Wiki author')).not.toBeInTheDocument();
  expect(screen.getByText('Google author')).toBeInTheDocument();

  fireEvent.error(screen.getByRole('img'));

  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(screen.getByText('Nashville')).toBeInTheDocument();
});

test('no provider result keeps the background and label', async () => {
  request.mockResolvedValue({
    ok: true,
    status: 204,
  });

  render(<CityPhoto place={city} />);

  await waitFor(() =>
    expect(request).toHaveBeenCalledTimes(1)
  );

  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(screen.getByText('Nashville')).toBeInTheDocument();
});

test('unmount cancels an in-flight image request', async () => {
  request.mockReturnValue(new Promise(() => {}));

  const view = render(<CityPhoto place={city} />);

  await waitFor(() =>
    expect(request).toHaveBeenCalledTimes(1)
  );

  const signal = request.mock.calls[0][1].signal;

  view.unmount();

  expect(signal.aborted).toBe(true);
});