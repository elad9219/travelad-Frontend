import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import axios from 'axios';
import './SearchBar.css';
import globals from '../../utils/globals';
import { getCitySuggestions, normalizeCitySearch } from './citySuggestions';
import { getUserId } from '../../utils/userIdentity';
import { cityLabel } from '../../utils/cityPresentation';
import HomeNavigation from './HomeNavigation';
import { City } from '../../models/City';
import { validCity, CITY_INPUT_MESSAGE } from '../../utils/cityInput';
import { waitForBackend } from '../../utils/backendReadiness';

interface SearchBarProps {
  onSearch: (city: string) => void;
  historyRevision?: number;
  destination?: City | null;
  isDestination?: boolean;
}

const popularCities = [
  { label: 'London', query: 'London, England, United Kingdom' },
  { label: 'Paris', query: 'Paris, Ile-de-France, France' },
  { label: 'New York', query: 'New York City, New York, United States' },
  { label: 'Cape Town', query: 'Cape Town, Western Cape, South Africa' },
  { label: 'Rome', query: 'Rome, Lazio, Italy' },
];

// Legacy history entries remain visible and removable.
const validHistoryEntry = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length <= 120 &&
  Boolean(value.trim()) &&
  !Array.from(value).some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || (code >= 127 && code <= 159);
  });

const cityKey = (city: string) => city.trim().toLowerCase();

const HISTORY_RETRY_DELAY_MS = 2000;

function isTemporaryHistoryFailure(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;

  const status = error.response?.status;
  return status !== undefined
    ? [502, 503, 504].includes(status)
    : ['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'].includes(error.code || '');
}

function waitForHistoryRetry(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('History read cancelled', 'AbortError'));
      return;
    }

    const cancelled = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancelled);
      reject(new DOMException('History read cancelled', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancelled);
      resolve();
    }, HISTORY_RETRY_DELAY_MS);
    signal.addEventListener('abort', cancelled, { once: true });
  });
}

const unique = (values: string[]) => {
  const seen = new Set<string>();

  return values.map(value => value.trim()).filter(value => {
    const key = cityKey(value);

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
};

const suggestionStyle: React.CSSProperties = {
  background: 'none',
  border: 0,
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
  flex: 1,
  cursor: 'pointer',
};

const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  historyRevision = 0,
  destination = null,
  isDestination = false,
}) => {
  const [userId] = useState(getUserId);
  const [placeName, setPlaceName] = useState('');
  const [recentCities, setRecentCities] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [inputError, setInputError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [removalError, setRemovalError] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deleting, setDeleting] = useState<string[]>([]);

  const [catalog, setCatalog] = useState<{
    query: string;
    names: string[];
    failed: boolean;
  }>({
    query: '',
    names: [],
    failed: false,
  });

  const input = useRef<HTMLInputElement>(null);
  const formAnchor = useRef<HTMLDivElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const focusPending = useRef(false);
  const composing = useRef(false);
  const selectedQuery = useRef<string | null>(null);
  const active = useRef(false);
  const generation = useRef(0);

  const historyController = useRef<AbortController | null>(null);
  const pendingDeletes = useRef(new Map<string, AbortController>());
  const refreshPending = useRef(false);
  const suggestionsId = useId();

  const query = normalizeCitySearch(placeName);

  const dismissSuggestions = useCallback(() => {
    focusPending.current = false;
    setShowSuggestions(false);
    setActiveIndex(-1);
  }, []);

  useEffect(() => {
    // Safari may blur the input before a button's click, without focusing the button.
    // Dismiss only on a pointer interaction or an actual focus target outside the form.
    const onOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !formAnchor.current?.contains(event.target)) {
        dismissSuggestions();
      }
    };
    const onOutsideFocus = (event: FocusEvent) => {
      const target = event.target;
      if (target instanceof Element && target !== document.body && target !== document.documentElement &&
          !formAnchor.current?.contains(target)) {
        dismissSuggestions();
      }
    };

    document.addEventListener('pointerdown', onOutsidePointer, true);
    document.addEventListener('focusin', onOutsideFocus, true);
    return () => {
      document.removeEventListener('pointerdown', onOutsidePointer, true);
      document.removeEventListener('focusin', onOutsideFocus, true);
    };
  }, [dismissSuggestions]);

  const resetSearch = useCallback(() => {
    selectedQuery.current = null;
    focusPending.current = false;
    composing.current = false;

    setPlaceName('');
    setShowSuggestions(false);
    setActiveIndex(-1);
    setInputError('');

    setCatalog({
      query: '',
      names: [],
      failed: false,
    });
  }, []);

  useEffect(() => {
    if (!showSuggestions || !query) return;

    let active = true;

    const timer = setTimeout(() => {
      getCitySuggestions(query)
        .then(names => {
          if (active) {
            setCatalog({ query, names, failed: false });
          }
        })
        .catch(() => {
          if (active) {
            setCatalog({ query, names: [], failed: true });
          }
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, showSuggestions]);

  const suggestions = useMemo(() => {
    if (!query) return recentCities.slice(0, 8);
    if (catalog.query !== query) return [];

    return unique([
      ...catalog.names.filter(validCity),
      ...recentCities.filter(city =>
        normalizeCitySearch(city).startsWith(query)
      ),
    ]).slice(0, 8);
  }, [query, catalog, recentCities]);

  const historyRelevant = !query || recentCities.some(city =>
    normalizeCitySearch(city).startsWith(query)
  );
  const showHistoryStatus = Boolean(removalError || (historyRelevant && (historyLoading || historyError)));
  const showDropdown = showSuggestions && (suggestions.length > 0 || showHistoryStatus);

  const loadHistory = useCallback(() => {
    if (pendingDeletes.current.size) {
      refreshPending.current = true;
      return;
    }

    const id = ++generation.current;

    historyController.current?.abort();

    const controller = new AbortController();
    historyController.current = controller;

    setHistoryLoading(true);
    setHistoryError('');

    Promise.resolve().then(async () => {
      if (!active.current || id !== generation.current) return;

      try {
        await waitForBackend(controller.signal);
        if (!active.current || id !== generation.current || controller.signal.aborted) return;

        const readHistory = () => axios.get<unknown>(globals.api.cacheCities, {
          params: { userId },
          signal: controller.signal,
          timeout: 15000,
        });

        // Only this read-only request may be retried, once, after a transient failure.
        // Never replay a search or a history deletion with an uncertain outcome.
        let response;
        try {
          response = await readHistory();
        } catch (error) {
          if (!active.current || id !== generation.current || controller.signal.aborted ||
              !isTemporaryHistoryFailure(error)) throw error;
          await waitForHistoryRetry(controller.signal);
          if (!active.current || id !== generation.current || controller.signal.aborted) return;
          response = await readHistory();
        }

        if (!active.current || id !== generation.current) return;

        if (
          !Array.isArray(response.data) ||
          !response.data.every(validHistoryEntry)
        ) {
          throw new Error('Invalid history response');
        }

        setRecentCities(unique(response.data).slice(0, 10));
        setActiveIndex(-1);
      } catch {
        if (active.current && id === generation.current) {
          setHistoryError(
            'Recent searches are temporarily unavailable. You can still search.'
          );
        }
      } finally {
        if (active.current && id === generation.current) {
          setHistoryLoading(false);
        }
      }
    });
  }, [userId]);

  useEffect(() => {
    const deletions = pendingDeletes.current;
    active.current = true;

    return () => {
      active.current = false;
      generation.current += 1;
      historyController.current?.abort();
      deletions.forEach(controller => controller.abort());
    };
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, historyRevision]);

  useEffect(() => {
    if (focusPending.current && showSuggestions) {
      options.current[activeIndex]?.focus();
      focusPending.current = false;
    }
  }, [activeIndex, showSuggestions]);

  const selectCity = (value: string) => {
    if (!validCity(value)) {
      setInputError(CITY_INPUT_MESSAGE);
      return;
    }

    const city = value.trim();

    selectedQuery.current = city;
    setPlaceName(cityLabel(city, suggestions));
    setInputError('');
    setActiveIndex(-1);
    setShowSuggestions(false);

    onSearch(city);
  };

  const focusSuggestion = (index: number) => {
    if (!suggestions.length) return;

    setShowSuggestions(true);
    setActiveIndex(index);
    focusPending.current = true;

    // The index may already be selected after focus moved to a sibling control.
    if (options.current[index]) {
      options.current[index]?.focus();
      focusPending.current = false;
    }
  };

  const closeSuggestions = () => {
    input.current?.focus();
    dismissSuggestions();
  };

  const removeCity = async (city: string) => {
    const key = cityKey(city);

    if (pendingDeletes.current.has(key)) return;

    const controller = new AbortController();

    pendingDeletes.current.set(key, controller);
    setDeleting(Array.from(pendingDeletes.current.keys()));
    setRemovalError('');

    generation.current += 1;
    historyController.current?.abort();
    setHistoryLoading(false);

    try {
      await axios.delete(globals.api.cacheCities, {
        params: { userId, city },
        signal: controller.signal,
        timeout: 15000,
      });

      if (!active.current) return;

      setRecentCities(previous =>
        previous.filter(value => cityKey(value) !== key)
      );

      setActiveIndex(-1);
    } catch {
      if (active.current) {
        setRemovalError(
          'Removal could not be confirmed. Reload recent searches to check.'
        );
      }
    } finally {
      pendingDeletes.current.delete(key);

      if (active.current) {
        setDeleting(Array.from(pendingDeletes.current.keys()));

        if (!pendingDeletes.current.size && refreshPending.current) {
          refreshPending.current = false;
          loadHistory();
        }
      }
    }
  };

  return (
    <div
      className={`search-section${isDestination ? ' search-section-destination' : ''}`}
    >
      <HomeNavigation
        onHome={resetSearch}
        destination={destination}
        isDestination={isDestination}
      />

      <h1>Where would you like to go?</h1>

      <p className="search-subtitle">
        Discover destinations, flights, hotels, attractions and more.
      </p>

      <div
        className="search-form-anchor"
        ref={formAnchor}
        onKeyDown={event => {
          if (event.key === 'Escape' && !event.defaultPrevented &&
              !composing.current && !event.nativeEvent.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            closeSuggestions();
          }
        }}
      >
        <form
          className="search-bar"
          onSubmit={event => {
            event.preventDefault();

            if (!composing.current) {
              selectCity(selectedQuery.current || placeName);
            }
          }}
        >
          <div className="search-input-wrapper">
            <input
              ref={input}
              type="text"
              value={placeName}
              maxLength={120}
              aria-label="City name"
              aria-controls={showDropdown ? suggestionsId : undefined}
              aria-invalid={Boolean(inputError)}
              autoComplete="off"
              onChange={event => {
                selectedQuery.current = null;

                setPlaceName(event.target.value);
                setInputError('');
                setActiveIndex(-1);
                setShowSuggestions(true);
              }}
              onFocus={() => {
                setShowSuggestions(true);
                setActiveIndex(-1);
              }}
              onClick={() => setShowSuggestions(true)}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={() => {
                composing.current = false;
              }}
              onKeyDown={event => {
                if (
                  composing.current ||
                  event.nativeEvent.isComposing ||
                  event.keyCode === 229
                ) {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                  }

                  return;
                }

                if (
                  event.key === 'ArrowDown' &&
                  suggestions.length
                ) {
                  event.preventDefault();
                  focusSuggestion(0);
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  closeSuggestions();
                }
              }}
              placeholder="Enter a city name"
              className={`search-input${placeName ? ' search-input-clearable' : ''}`}
            />
            {placeName && (
              <button
                type="button"
                className="search-clear-button"
                aria-label="Clear city name"
                onClick={() => {
                  resetSearch();
                  input.current?.focus();
                  setShowSuggestions(true);
                }}
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            className="search-button"
          >
            Search
          </button>
        </form>

        {showDropdown && (
          <div className="recent-cities" id={suggestionsId}>
            {suggestions.length > 0 && (
              <ul aria-label="City suggestions">
                {suggestions.map((city, index) => (
                  <li
                    key={cityKey(city)}
                    className={index === activeIndex ? 'active' : ''}
                  >
                    <button
                      type="button"
                      ref={element => {
                        options.current[index] = element;
                      }}
                      style={suggestionStyle}
                      onFocus={() => setActiveIndex(index)}
                      onClick={event => {
                        if (event.detail > 0) input.current?.blur();
                        selectCity(city);
                      }}
                      onKeyDown={event => {
                        if (event.key === 'ArrowDown') {
                          event.preventDefault();

                          focusSuggestion(
                            Math.min(index + 1, suggestions.length - 1)
                          );
                        } else if (event.key === 'ArrowUp') {
                          event.preventDefault();

                          if (index === 0) {
                            input.current?.focus();
                          } else {
                            focusSuggestion(index - 1);
                          }
                        } else if (event.key === 'Escape') {
                          event.preventDefault();
                          closeSuggestions();
                        }
                      }}
                    >
                      {cityLabel(city, suggestions)}
                    </button>

                    {recentCities.some(
                      value => cityKey(value) === cityKey(city)
                    ) && (
                      <button
                        type="button"
                        className="remove-btn"
                        aria-label={`Remove ${city} from recent searches`}
                        disabled={deleting.includes(cityKey(city))}
                        onClick={event => {
                          // Keep keyboard focus when the removal button disappears.
                          // Do not reopen the mobile keyboard after a pointer tap.
                          if (event.detail === 0) input.current?.focus();
                          void removeCity(city);
                        }}
                      >
                        X
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {showHistoryStatus && (
              <div className="history-status">
                <p role="status">
                  {historyLoading
                    ? 'Loading recent searches…'
                    : removalError || historyError}
                </p>
                {!historyLoading && (
                  <button
                    type="button"
                    className="history-reload-btn"
                    disabled={deleting.length > 0}
                    onClick={event => {
                      if (event.detail === 0) input.current?.focus();
                      setRemovalError('');
                      loadHistory();
                    }}
                  >
                    Reload recent searches
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {inputError && (
        <p role="alert">{inputError}</p>
      )}

      <div className="popular-cities-container">
        {popularCities.map(({ label, query }) => (
          <button
            key={query}
            type="button"
            className="popular-city-btn"
            onClick={() => selectCity(query)}
          >
            Explore {label}
          </button>
        ))}
      </div>

      {showSuggestions &&
        query &&
        catalog.query === query &&
        catalog.failed && (
          <p role="status">
            City suggestions are temporarily unavailable.
            You can still search.
          </p>
        )}

      <small className="city-data-credit">
        City data: {' '}

        <a
          href="https://www.geonames.org/"
          target="_blank"
          rel="noreferrer"
          style={{ color: 'inherit' }}
        >
          GeoNames
        </a>

        {' · '}

        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
          style={{ color: 'inherit' }}
        >
          CC BY 4.0
        </a>
      </small>
    </div>
  );
};

export default SearchBar;
