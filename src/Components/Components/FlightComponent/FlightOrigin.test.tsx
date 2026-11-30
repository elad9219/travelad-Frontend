import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import FlightsComponent from './FlightComponent';
import globals from '../../../utils/globals';

jest.mock('axios', () => ({ get: jest.fn() }));

const get = axios.get as jest.Mock;

const sameRoute = {
  response: {
    status: 400,
    data: {
      error: 'Bad Request',
      description: 'Origin and destination must differ',
    },
  },
};

beforeEach(() => {
  get.mockReset().mockImplementation((url: string) =>
    url === globals.api.iataCodes
      ? Promise.resolve({ data: [] })
      : Promise.reject(sameRoute)
  );
});

test('same origin explains the route and offers editing instead of retrying', async () => {
  render(<FlightsComponent city="Tel Aviv, Israel" />);

  expect(
    await screen.findByText(/Origin and destination must differ/)
  ).toBeInTheDocument();

  expect(
    screen.queryByRole('button', { name: 'Try again' })
  ).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Edit route' }));

  expect(screen.getByLabelText('Origin:')).toHaveValue('Tel Aviv');

  expect(screen.getByLabelText('Destination:'))
    .toHaveValue('Tel Aviv, Israel');

  expect(
    get.mock.calls.filter(([url]) => url === globals.api.flights)
  ).toHaveLength(1);
});

test('other bad requests keep the generic recoverable error', async () => {
  get.mockImplementation((url: string) =>
    url === globals.api.iataCodes
      ? Promise.resolve({ data: [] })
      : Promise.reject({ response: { status: 400 } })
  );

  render(<FlightsComponent city="Paris" />);

  expect(
    await screen.findByText(
      /Check the cities, dates and number of passengers/
    )
  ).toBeInTheDocument();

  expect(
    screen.getByRole('button', { name: 'Try again' })
  ).toBeInTheDocument();
});