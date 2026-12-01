import React from 'react';
import './DestinationLoading.css';

export default function DestinationLoading({
  message,
}: {
  message: string;
}) {
  return (
    <div className="destination-loading">
      <p
        className="destination-loading-message"
        role="status"
      >
        {message}
      </p>

      <div
        className="main-grid destination-loading-grid"
        aria-hidden="true"
      >
        {[
          'image',
          'map',
          'weather',
          'flights',
          'hotels',
          'attractions',
        ].map(panel => (
          <div
            key={panel}
            className={`destination-loading-card ${
              panel === 'image' || panel === 'map'
                ? 'destination-loading-visual'
                : ''
            }`}
          >
            <div className="destination-loading-bar" />

            <div className="destination-loading-block" />

            <div className="destination-loading-bar destination-loading-short" />
          </div>
        ))}
      </div>
    </div>
  );
}