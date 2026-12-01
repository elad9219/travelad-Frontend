import React from 'react';
import { act, render, screen } from '@testing-library/react';
import axios from 'axios';
import AttractionComponent from './AttractionComponent';

jest.mock('axios', () => ({ get: jest.fn() }));

test('explains uncached loading and clears the message when results arrive', async () => {
  let resolve: (value: unknown) => void = () => {};
  (axios.get as jest.Mock).mockReturnValue(new Promise(done => {
    resolve = done;
  }));

  render(<AttractionComponent city="Rome" onShowAttractionOnMap={jest.fn()} />);

  expect(screen.getByRole('status')).toHaveTextContent(/Finding attractions and photos/);

  await act(async () => resolve({ data: [{ id: 1, name: 'Pantheon' }] }));

  expect(await screen.findByRole('button', { name: 'Pantheon' })).toBeVisible();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});