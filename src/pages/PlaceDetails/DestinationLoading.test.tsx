import React from 'react';
import { render, screen } from '@testing-library/react';
import DestinationLoading from './DestinationLoading';

test('renders the dashboard skeleton while announcing the current loading message', () => {
  const { container, rerender } = render(
    <DestinationLoading message="Loading place details..." />
  );

  expect(
    screen.getByRole('status')
  ).toHaveTextContent('Loading place details...');

  expect(
    container.querySelectorAll('.destination-loading-card')
  ).toHaveLength(6);

  expect(
    container.querySelector('.destination-loading-grid')
  ).toHaveAttribute('aria-hidden', 'true');

  rerender(
    <DestinationLoading message="Waiting for the demo server" />
  );

  expect(
    screen.getByRole('status')
  ).toHaveTextContent('Waiting for the demo server');
});