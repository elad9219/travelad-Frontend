import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import SearchBar from '../../components/SearchBar/SearchBar';
import WeatherComponent from '../../components/WeatherComponent/WeatherComponent';
import MapComponent from '../../components/MapComponent/MapComponent';
import HotelComponent from '../../components/HotelComponent/HotelComponent';
import AttractionComponent from '../../components/AttractionComponent/AttractionComponent';
import FlightsComponent from '../../components/FlightComponent/FlightComponent';
import DestinationLoading from './DestinationLoading';
import CityPhoto from './CityPhoto';
import axios from 'axios';
import './PlaceDetails.css';
import globals from '../../utils/globals';
import { City } from '../../models/City';
import { getUserId } from '../../utils/userIdentity';
import { destinationLabel } from '../../utils/cityPresentation';
import { validCity, CITY_INPUT_MESSAGE } from '../../utils/cityInput';
import { readCity } from '../../utils/readCity';
import { resolveDestinationQuery } from '../../components/SearchBar/citySuggestions';
import { matchesSelectedState, placeCoordinates } from '../../utils/destinationIdentity';
import ExpandablePanel, { ExpandablePanelName } from './ExpandablePanel';
import {
  warmBackend,
  waitForBackend,
} from '../../utils/backendReadiness';

const PlaceDetails: React.FC = () => {
  const { cityName } = useParams<{ cityName: string }>();
  const navigate = useNavigate();

  const [resolvedPlace, setResolvedPlace] = useState<{
    city: string;
    data: City;
    query: string;
  } | null>(null);

  const requestedCity = cityName?.trim() || '';

  const place = resolvedPlace?.city === requestedCity
    ? resolvedPlace.data
    : null;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryable, setRetryable] = useState(true);
  const [slowSearch, setSlowSearch] = useState(false);
  const [waitingForBackend, setWaitingForBackend] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [mapQuery, setMapQuery] = useState('');

  const [expandedPanel, setExpandedPanel] =
    useState<ExpandablePanelName | null>(null);

  const cache = useRef(new Map<string, { data: City; query: string }>());
  const [userId] = useState(getUserId);
  const [historyRevision, setHistoryRevision] = useState(0);

  useEffect(() => {
    // A failed background probe stays silent until the user needs the server.
    warmBackend().catch(() => {});
  }, []);

  useEffect(() => {
    // React Router already decodes route parameters.
    const city = cityName?.trim() || '';
    const cacheKey = city.toLowerCase();

    let active = true;

    const controller = new AbortController();

    let slowTimer: ReturnType<typeof setTimeout> | undefined;

    setResolvedPlace(null);
    setExpandedPanel(null);
    setError('');
    setRetryable(true);
    setSlowSearch(false);
    setMapQuery(city);
    setLoading(Boolean(city));
    setWaitingForBackend(Boolean(city));

    if (cityName !== undefined && !validCity(cityName)) {
      setError(CITY_INPUT_MESSAGE);
      setLoading(false);
      setWaitingForBackend(false);
      return () => controller.abort();
    }

    if (!city) {
      return () => controller.abort();
    }

    const cached = cache.current.get(cacheKey);

    if (cached) {
      setResolvedPlace({ city, ...cached });

      if (cached.data.placeId) {
        setMapQuery(`place_id:${cached.data.placeId}`);
      }

      setLoading(false);
      setWaitingForBackend(false);

      return () => controller.abort();
    }

    slowTimer = setTimeout(() => {
      if (active) {
        setSlowSearch(true);
      }
    }, 3000);

    // Defer dispatch so Strict Mode's discarded effect does not send a search.
    // Search also writes history on the server, so never replay it automatically.
    Promise.resolve().then(async () => {
      if (!active) {
        return;
      }

      let backendReady = false;
      try {
        await waitForBackend(controller.signal);

        if (!active) {
          return;
        }

        backendReady = true;
        setWaitingForBackend(false);

        const response = await axios.get<City>(
          globals.api.places,
          {
            params: { city, userId },
            signal: controller.signal,
            timeout: 60000,
          }
        );

        if (!active) {
          return;
        }

        const result = readCity(response.data);

        if (!result) {
          throw new Error('Place details are unavailable');
        }
        if (!matchesSelectedState(city, result)) {
          setError('The selected region could not be confirmed. Please choose another destination.');
          setRetryable(false);
          return;
        }
        const query = await resolveDestinationQuery(city, result);
        if (!active) return;

        // Keep only successful results and bound the in-memory cache.
        if (cache.current.size >= 20) {
          const oldestKey = cache.current.keys().next().value;

          if (oldestKey !== undefined) {
            cache.current.delete(oldestKey);
          }
        }

        cache.current.set(cacheKey, { data: result, query });

        setResolvedPlace({ city, data: result, query });

        setMapQuery(`place_id:${result.placeId}`);

        setHistoryRevision(previous => previous + 1);
      } catch (failure) {
        if (active) {
          const status = (failure as { response?: { status?: number } } | null)?.response?.status;
          if (backendReady && status === 404) {
            setError(`No matching city found for ${city}. Some destinations in the suggestions are not covered by our place provider. Try another spelling or a nearby city.`);
            setRetryable(false);
          } else if (backendReady && status === 400) {
            setError(CITY_INPUT_MESSAGE);
            setRetryable(false);
          } else if (status === 429) {
            setError('The demo server is busy. Please wait a moment before trying again.');
          } else {
            setError(`Unable to load details for ${city}. Please try again or choose another city.`);
          }
        }
      } finally {
        if (active) {
          clearTimeout(slowTimer);
          setSlowSearch(false);
          setLoading(false);
          setWaitingForBackend(false);
        }
      }
    });

    return () => {
      active = false;
      clearTimeout(slowTimer);
      controller.abort();
    };
  }, [cityName, userId, attempt]);

  const handleSearchSubmit = (value: string) => {
    const city = value.trim();

    if (!validCity(city)) {
      return;
    }

    if (city === cityName?.trim()) {
      setAttempt(previous => previous + 1);
    } else {
      navigate(`/${encodeURIComponent(city)}`);
    }
  };

  const destination = resolvedPlace?.city === requestedCity
    ? resolvedPlace.query
    : requestedCity;

  const displayDestination = destinationLabel(destination, place);

  const togglePanel = (name: ExpandablePanelName) => {
    setExpandedPanel(
      previous => previous === name ? null : name
    );
  };

  const handleShowOnMap = (query: string) => {
    if (expandedPanel) {
      // The child scrolls to the map immediately after this callback.
      flushSync(() => {
        setMapQuery(query);
        setExpandedPanel(null);
      });
    } else {
      setMapQuery(query);
    }
  };

  const coordinates = place && placeCoordinates(place);
  const weatherDestination = coordinates ? coordinates.join(',') : destination;

  return (
    <div className="place-details-container">
      <SearchBar
        onSearch={handleSearchSubmit}
        historyRevision={historyRevision}
        destination={place}
        isDestination={Boolean(requestedCity)}
      />

      {loading && (
        <DestinationLoading
          message={
            slowSearch && waitingForBackend
              ? 'Waiting for the demo server to become available. This may take up to a minute.'
              : slowSearch
                ? 'This search is taking longer than usual. Please wait.'
                : 'Loading place details...'
          }
        />
      )}

      {error && (
        <div
          role="alert"
          style={{ marginTop: '20px' }}
        >
          <p className="error-message">{error}</p>

          {retryable && validCity(cityName) && <button
            type="button"
            onClick={() => setAttempt(previous => previous + 1)}
          >
            Try again
          </button>}
        </div>
      )}

      {!loading && place && (
        <div className="main-grid">
          <div className="grid-item place-image-container">
            <CityPhoto
              key={`${requestedCity}-${place.placeId}`}
              place={place}
              displayName={displayDestination}
              destination={destination}
            />
          </div>

          <div className="grid-item place-map-container">
            <MapComponent query={mapQuery} />
          </div>

          <div className="grid-item weather-component-container">
            <WeatherComponent
              city={weatherDestination}
              displayName={displayDestination}
            />
          </div>

          <ExpandablePanel
            name="flights"
            title="Flights"
            expanded={expandedPanel === 'flights'}
            onToggle={() => togglePanel('flights')}
          >
            <FlightsComponent city={destination} />
          </ExpandablePanel>

          <ExpandablePanel
            name="hotels"
            title={`Hotels in ${destination.split(',')[0].trim()}`}
            expanded={expandedPanel === 'hotels'}
            onToggle={() => togglePanel('hotels')}
          >
            <HotelComponent
              cityName={destination}
              countryName={place.country || ''}
              onShowHotelOnMap={handleShowOnMap}
            />
          </ExpandablePanel>

          <ExpandablePanel
            name="attractions"
            title={`Attractions in ${destination.split(',')[0].trim()}`}
            expanded={expandedPanel === 'attractions'}
            onToggle={() => togglePanel('attractions')}
          >
            <AttractionComponent
              city={destination}
              onShowAttractionOnMap={handleShowOnMap}
            />
          </ExpandablePanel>
        </div>
      )}
    </div>
  );
};

export default PlaceDetails;
