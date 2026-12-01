import React from 'react';
import { render, screen } from '@testing-library/react';
import DemoFooter from './DemoFooter';

test('shows compact attribution and safety guidance with expandable details', () => {
  render(<DemoFooter />);

  expect(
    screen.getByRole('contentinfo')
  ).toBeInTheDocument();

  expect(
    screen.getByText(/Weather may be inaccurate/)
  ).toBeVisible();

  expect(
    screen.getByRole('link', {
      name: 'WeatherAPI.com',
    })
  ).toHaveAttribute(
    'href',
    'https://www.weatherapi.com/'
  );

  expect(
    screen.getByText(/safety-critical decisions/)
  ).toBeVisible();

  const details = screen
    .getByText('About, privacy & data sources')
    .closest('details');

  expect(details).not.toHaveAttribute('open');

  expect(details).toHaveTextContent(
    'No live booking or payment'
  );

  expect(details).toHaveTextContent(
    'History expires 30 days'
  );
});