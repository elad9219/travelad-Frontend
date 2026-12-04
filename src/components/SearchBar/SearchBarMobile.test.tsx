import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import SearchBar from './SearchBar';
import axios from 'axios';
import { getCitySuggestions } from './citySuggestions';

jest.mock('axios', () => ({ get: jest.fn(), delete: jest.fn() }));
jest.mock('../../utils/backendReadiness', () => ({
  waitForBackend: () => Promise.resolve(),
}));
jest.mock('../../utils/userIdentity', () => ({ getUserId: () => 'mobile-diagnosis' }));
jest.mock('./citySuggestions', () => ({
  normalizeCitySearch: (value: string) => value.trim().toLowerCase(),
  getCitySuggestions: jest.fn(),
}));

beforeEach(() => {
  (axios.get as jest.Mock).mockReset().mockResolvedValue({ data: ['London, England, United Kingdom'] });
  (axios.delete as jest.Mock).mockReset().mockResolvedValue({ data: null });
  (getCitySuggestions as jest.Mock).mockReset().mockResolvedValue(['Paris, Ile-de-France, France']);
});

test.each([false, true])('a mobile blur before click preserves the city option (history=%s)', async history => {
  const search = jest.fn();
  render(<SearchBar onSearch={search} />);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  if (!history) fireEvent.change(input, { target: { value: 'Par' } });
  const city = await screen.findByRole('button', { name: history ? 'London, United Kingdom' : 'Paris, France', exact: true });
  fireEvent.pointerDown(city, { pointerType: 'touch' });
  fireEvent.pointerUp(city, { pointerType: 'touch' });
  act(() => input.blur());
  expect(city.isConnected).toBe(true);
  fireEvent.click(city, { detail: 1 });
  expect(search).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledWith(history ? 'London, England, United Kingdom' : 'Paris, Ile-de-France, France');
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  expect(axios.delete).not.toHaveBeenCalled();
});

test('touch history removal survives a null blur and does not search or reopen the keyboard', async () => {
  const search = jest.fn();
  render(<SearchBar onSearch={search} />);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  const remove = await screen.findByRole('button', { name: /Remove London/ });
  fireEvent.pointerDown(remove, { pointerType: 'touch' });
  fireEvent.pointerUp(remove, { pointerType: 'touch' });
  act(() => input.blur());
  expect(remove.isConnected).toBe(true);
  await act(async () => fireEvent.click(remove, { detail: 1 }));
  expect(axios.delete).toHaveBeenCalledTimes(1);
  expect(axios.delete).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
    params: { userId: 'mobile-diagnosis', city: 'London, England, United Kingdom' },
  }));
  expect(search).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: /Remove London/ })).not.toBeInTheDocument();
  expect(input).not.toHaveFocus();
});

test('a touch scroll inside the suggestion list does not dismiss or select a city', async () => {
  const search = jest.fn();
  render(<SearchBar onSearch={search} />);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  fireEvent.change(input, { target: { value: 'Par' } });
  const city = await screen.findByRole('button', { name: 'Paris, France' });
  fireEvent.pointerDown(city, { pointerType: 'touch' });
  act(() => input.blur());
  fireEvent.pointerMove(city, { pointerType: 'touch' });
  fireEvent.pointerCancel(city, { pointerType: 'touch' });
  expect(city).toBeInTheDocument();
  expect(search).not.toHaveBeenCalled();
  expect(axios.delete).not.toHaveBeenCalled();
});

test('a pointer outside dismisses suggestions and tapping the still-focused input reopens them', async () => {
  render(<><SearchBar onSearch={jest.fn()} /><div data-testid="outside" /></>);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  await screen.findByRole('button', { name: 'London, United Kingdom' });
  fireEvent.pointerDown(screen.getByTestId('outside'), { pointerType: 'touch' });
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  fireEvent.click(input, { detail: 1 });
  expect(screen.getByRole('button', { name: 'London, United Kingdom' })).toBeInTheDocument();
});

test('moving keyboard focus outside closes the menu, while Escape from a removal control preserves input focus', async () => {
  render(<><SearchBar onSearch={jest.fn()} /><button>Outside</button></>);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  const remove = await screen.findByRole('button', { name: /Remove London/ });
  act(() => remove.focus());
  expect(screen.getByRole('list')).toBeInTheDocument();
  fireEvent.keyDown(remove, { key: 'Escape' });
  expect(input).toHaveFocus();
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  fireEvent.click(input);
  expect(screen.getByRole('list')).toBeInTheDocument();
  act(() => screen.getByRole('button', { name: 'Outside' }).focus());
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
});

test('an outside focus target still closes the menu after a mobile blur', async () => {
  render(<><SearchBar onSearch={jest.fn()} /><button>Outside</button></>);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  await screen.findByRole('button', { name: 'London, United Kingdom' });
  act(() => input.blur());
  expect(screen.getByRole('list')).toBeInTheDocument();
  act(() => screen.getByRole('button', { name: 'Outside' }).focus());
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
});

test('a pending touch removal does not steal focus when the user leaves the search', async () => {
  let finish!: (value: unknown) => void;
  (axios.delete as jest.Mock).mockReturnValue(new Promise(resolve => { finish = resolve; }));
  render(<><SearchBar onSearch={jest.fn()} /><button>Outside</button></>);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  const remove = await screen.findByRole('button', { name: /Remove London/ });
  fireEvent.pointerDown(remove, { pointerType: 'touch' });
  act(() => input.blur());
  fireEvent.click(remove, { detail: 1 });
  const outside = screen.getByRole('button', { name: 'Outside' });
  fireEvent.pointerDown(outside, { pointerType: 'touch' });
  act(() => outside.focus());
  await act(async () => finish({ data: null }));
  expect(outside).toHaveFocus();
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
});

function RoutedSearch() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return <>
    <SearchBar onSearch={city => navigate('/' + encodeURIComponent(city))} />
    <output data-testid="path">{pathname}</output>
  </>;
}

test('a tap on a qualified suggestion navigates to the actual city route', async () => {
  (getCitySuggestions as jest.Mock).mockResolvedValue([
    'Paris, Ile-de-France, France', 'Paris, Texas, United States',
  ]);
  render(<MemoryRouter><RoutedSearch /></MemoryRouter>);
  const input = screen.getByRole('textbox', { name: 'City name' });
  act(() => input.focus());
  fireEvent.change(input, { target: { value: 'Paris' } });
  const city = await screen.findByRole('button', { name: 'Paris, Texas, USA' });
  fireEvent.pointerDown(city, { pointerType: 'touch' });
  act(() => input.blur());
  fireEvent.click(city, { detail: 1 });
  expect(screen.getByTestId('path')).toHaveTextContent('/Paris%2C%20Texas%2C%20United%20States');
});
