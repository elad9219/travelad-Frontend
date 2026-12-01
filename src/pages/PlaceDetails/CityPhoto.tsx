import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import globals from '../../utils/globals';
import { City } from '../../models/City';
import PhotoAttributions from '../../components/PhotoAttributions/PhotoAttributions';
import catalog from './cityPhotoCatalog.json';
import { isUnitedStates, usState } from '../../utils/cityPresentation';
import './CityPhoto.css';

type CityPhotoEntry = {
  key: string;
  cities: string[];
  countries: string[];
  alt: string;
  author: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  position: string;
};

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

const usPhotoStates: Record<string, string> = {
  'new-york': 'New York', 'san-francisco': 'California', chicago: 'Illinois',
  'las-vegas': 'Nevada', boston: 'Massachusetts', 'los-angeles': 'California',
  miami: 'Florida', seattle: 'Washington', philadelphia: 'Pennsylvania',
  houston: 'Texas', dallas: 'Texas', denver: 'Colorado', atlanta: 'Georgia',
  honolulu: 'Hawaii', 'san-diego': 'California', 'orlando-florida': 'Florida',
  'new-orleans': 'Louisiana',
};

export function findCityPhoto(place: City, destination?: string): CityPhotoEntry | undefined {
  const city = normalize((place.name || '').split(',')[0]);

  const country = normalize(
    place.country?.trim() ||
    place.address?.split(',').pop() ||
    ''
  );

  const parts = (destination || place.address || '').split(',').map(part => part.trim());
  const state = parts.length >= 3 && isUnitedStates(parts[parts.length - 1])
    ? usState(parts[parts.length - 2]) : undefined;

  return catalog.find(entry => entry.cities.includes(city) &&
    (entry.countries.includes(country) ||
      (isUnitedStates(country) && entry.countries.some(isUnitedStates))) &&
    (!usPhotoStates[entry.key] || state === usPhotoStates[entry.key]));
}

const remotePhoto = (value?: string) => {
  try {
    const url = new URL(value || '');

    return url.protocol === 'https:' &&
      !url.username &&
      !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
};

type ProviderPhoto = {
  provider: 'wikimedia' | 'google';
  url: string;
  author?: string;
  sourceUrl?: string;
  license?: string;
  licenseUrl?: string;
  photoAttributions?: string[];
};

function validPhoto(value: unknown): ProviderPhoto | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }

  const p = value as ProviderPhoto;

  if (typeof p.url !== 'string' || !remotePhoto(p.url)) {
    return undefined;
  }

  const host = new URL(p.url).hostname;

  if (p.provider === 'google') {
    if (
      host !== 'googleusercontent.com' &&
      !host.endsWith('.googleusercontent.com')
    ) {
      return undefined;
    }

    return p;
  }

  if (
    p.provider !== 'wikimedia' ||
    !['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(host) ||
    typeof p.author !== 'string' ||
    !p.author.trim() ||
    typeof p.license !== 'string' ||
    !p.license.trim() ||
    typeof p.sourceUrl !== 'string' ||
    !remotePhoto(p.sourceUrl) ||
    new URL(p.sourceUrl).hostname !== 'commons.wikimedia.org' ||
    typeof p.licenseUrl !== 'string' ||
    !remotePhoto(p.licenseUrl) ||
    new URL(p.licenseUrl).hostname !== 'creativecommons.org'
  ) {
    return undefined;
  }

  return p;
}

export default function CityPhoto({ place, displayName, destination }: {
  place: City; displayName?: string; destination?: string;
}) {
  const { cityName } = useParams<{ cityName: string }>();

  const requestedCity = cityName?.trim() || place.name || '';

  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [photo, setPhoto] = useState<ProviderPhoto>();

  const entry = findCityPhoto(place, destination);

  const local = entry
    ? `${process.env.PUBLIC_URL || ''}/city-images/${entry.key}.webp`
    : undefined;

  const remote = remotePhoto(place.icon);

  const localAvailable = Boolean(local && !failed.has(local));
  const legacyAvailable = Boolean(remote && !failed.has(remote));
  const photoFailed = Boolean(photo && failed.has(photo.url));

  const source =
    photoFailed && photo?.provider === 'wikimedia'
      ? 'google'
      : 'auto';

  const shouldFetch =
    !localAvailable &&
    !remote &&
    Boolean(place.placeId && requestedCity) &&
    (!photo || (photoFailed && photo.provider === 'wikimedia'));

  useEffect(() => {
    if (!shouldFetch) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    const timer = setTimeout(() => controller.abort(), 60000);

    // Defer dispatch so the discarded Strict Mode effect sends no request.
    Promise.resolve().then(async () => {
      if (!active) {
        return;
      }

      try {
        const url = new URL(globals.api.cityPhoto);

        url.search = new URLSearchParams({
          city: requestedCity,
          placeId: place.placeId!,
          source,
        }).toString();

        const response = await fetch(url.toString(), {
          signal: controller.signal,
        });

        const result =
          response.ok && response.status !== 204
            ? validPhoto(await response.json())
            : undefined;

        if (
          active &&
          result &&
          (source !== 'google' || result.provider === 'google')
        ) {
          setPhoto(result);
        }
      } catch {
        // A failed provider request leaves the destination label visible.
      } finally {
        clearTimeout(timer);
      }
    });

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [shouldFetch, requestedCity, place.placeId, source]);

  const src = localAvailable
    ? local
    : legacyAvailable
      ? remote
      : photo && !photoFailed
        ? photo.url
        : undefined;

  const curated = Boolean(src && src === local && entry);

  const wiki =
    src &&
    photo?.url === src &&
    photo.provider === 'wikimedia'
      ? photo
      : undefined;

  const label = displayName || place.address || place.name || 'Unknown address';

  return (
    <div className="place-image city-photo">
      {src && (
        <img
          key={src}
          className="city-photo-image"
          src={src}
          alt={
            curated && entry
              ? entry.alt
              : `Photo of ${place.name || 'the destination'}`
          }
          style={{
            objectPosition: curated && entry ? entry.position : 'center',
          }}
          onError={() =>
            setFailed(previous => new Set(previous).add(src))
          }
        />
      )}

      <div className="city-photo-shade" aria-hidden="true" />

      {curated && entry ? (
        <details className="city-photo-credit">
          <summary>Photo credits</summary>

          <div>
            <a
              href={entry.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {entry.author}
            </a>

            {' · '}

            <a
              href={entry.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {entry.license}
            </a>

            <small>
              Wikimedia Commons · Resized and converted to WebP;
              display may crop.
            </small>
          </div>
        </details>
      ) : wiki ? (
        <details className="city-photo-credit">
          <summary>Photo credits</summary>

          <div>
            <a
              href={wiki.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {wiki.author}
            </a>

            {' · '}

            <a
              href={wiki.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {wiki.license}
            </a>

            <small>Wikimedia Commons · Display may crop.</small>
          </div>
        </details>
      ) : (
        src && (
          <PhotoAttributions
            values={
              src === remote
                ? place.photoAttributions
                : photo?.photoAttributions
            }
          />
        )
      )}

      <div className="place-address">{label}</div>
    </div>
  );
}
