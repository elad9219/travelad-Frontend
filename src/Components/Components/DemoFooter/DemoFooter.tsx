import React from 'react';
import './DemoFooter.css';

export default function DemoFooter() {
  return (
    <footer
      className="demo-footer"
      aria-label="About Travelad demo"
    >
      <div className="demo-footer-content">
        <div className="demo-footer-row">
          <span>Travelad · Portfolio demo</span>

          <span>
            Weather:{' '}
            <a
              href="https://www.weatherapi.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              WeatherAPI.com
            </a>
          </span>
        </div>

        <p className="demo-footer-notice">
          Weather may be inaccurate. Informational only;
          consult official authorities for safety-critical
          decisions.
        </p>

        <details>
          <summary>
            About, privacy &amp; data sources
          </summary>

          <p>
            Flights and hotel prices are simulated.
            No live booking or payment is available.
          </p>

          <p>
            Weather conditions may be inaccurate for your
            time or location. Do not rely on this data alone
            for safety, aviation, marine navigation,
            emergency planning or other critical decisions.
            Consult official weather services and authorities.
          </p>

          <p>
            This demo does not require an account. A random
            browser identifier is stored locally to associate
            up to ten recent city searches with server-side
            history. History expires 30 days after the last
            addition. Use the remove buttons in recent searches
            to delete individual entries. Temperature
            preferences are stored in your browser.
          </p>

          <p>
            City searches and map interactions use external
            services. Their own privacy policies apply.
            Attraction information comes from{' '}
            <a
              href="https://www.geoapify.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Geoapify
            </a>
            {' and '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
            >
              OpenStreetMap
            </a>
            . Attraction photos come from{' '}
            <a
              href="https://commons.wikimedia.org/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Wikimedia Commons
            </a>
            ; individual credits are shown with the images.
          </p>

          <p>
            Maps are provided by Google Maps.{' '}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google privacy policy
            </a>
            {' · '}
            <a
              href="https://www.google.com/help/terms_maps/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Maps terms
            </a>
            {' · '}
            <a
              href="https://www.weatherapi.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              WeatherAPI privacy policy
            </a>
            .
          </p>
        </details>
      </div>
    </footer>
  );
}