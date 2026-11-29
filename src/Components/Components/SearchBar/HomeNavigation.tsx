import React, { useEffect, useState } from 'react';
import { Link, useInRouterContext, useLocation } from 'react-router-dom';
import { City } from '../../../modal/City';
import { findCityPhoto } from '../../PlaceDetails/PlaceDetails/CityPhoto';
import cityPhotos from '../../PlaceDetails/PlaceDetails/cityPhotoCatalog.json';
import destinationPhotos from './heroPhotoCatalog.json';
import './HomeNavigation.css';

interface HomeNavigationProps {
  onHome: () => void;
  destination?: City | null;
  isDestination?: boolean;
}

const content = (
  <>
    <img
      src={`${process.env.PUBLIC_URL || ''}/travelad-mark.svg`}
      alt=""
      className="logo"
    />
    <span className="travelad-wordmark">Travelad</span>
  </>
);

function RoutedHomeNavigation({
  onHome,
  destination,
  isDestination,
}: HomeNavigationProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === '/') onHome();
  }, [pathname, onHome]);

  return (
    <>
      <Link
        to="/"
        className="travelad-home-link"
        aria-label="Travelad home"
        replace={pathname === '/'}
        onClick={event => {
          if (
            event.button === 0 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            !event.shiftKey
          ) {
            onHome();
          }
        }}
      >
        {content}
      </Link>

      <HeroArtwork
        key={pathname}
        destination={destination}
        isDestination={isDestination}
      />
    </>
  );
}

const generalKeys = [
  'cape-town',
  'budapest',
  'hong-kong',
  'sydney',
  'istanbul',
  'singapore',
  'rio-de-janeiro',
  'lisbon',
  'stockholm',
  'vancouver',
  'prague',
  'tokyo',
  'dubrovnik',
  'porto',
  'san-francisco',
  'queenstown-new-zealand',
  'chicago',
  'reykjavik',
];

export function selectHeroPhoto(
  destination: City | null | undefined,
  seed: number
) {
  const main = destination
    ? findCityPhoto(destination)
    : undefined;

  const alternate = main && destinationPhotos.find(
    photo =>
      photo.key === main.key &&
      photo.sourceUrl !== main.sourceUrl
  );

  if (alternate) {
    return {
      ...alternate,
      folder: 'hero-images',
    };
  }

  const pool = cityPhotos.filter(
    photo =>
      generalKeys.includes(photo.key) &&
      photo.key !== main?.key
  );

  const photo = pool[Math.floor(seed * pool.length)];

  return photo
    ? {
        ...photo,
        folder: 'city-images',
      }
    : undefined;
}

function HeroArtwork({
  destination,
  isDestination,
}: Omit<HomeNavigationProps, 'onHome'>) {
  const [seed] = useState(Math.random);
  const [failed, setFailed] = useState<string>();

  const photo = selectHeroPhoto(
    isDestination ? destination : null,
    seed
  );

  const src = photo
    ? `${process.env.PUBLIC_URL || ''}/${photo.folder}/${photo.key}.webp`
    : undefined;

  if (!photo || !src || failed === src) {
    return null;
  }

  return (
    <>
      <div
        className="travelad-hero-art"
        aria-hidden="true"
      >
        <img
          src={src}
          alt=""
          style={{ objectPosition: photo.position }}
          onError={() => setFailed(src)}
        />
      </div>

      <details
        className="travelad-hero-credit"
        key={src}
      >
        <summary>Background photo credits</summary>

        <div className="travelad-hero-credit-body">
          <span className="travelad-hero-credit-location">
            {photo.key.replace(/-/g, ' ')}
          </span>

          {' · '}

          <a
            href={photo.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {photo.author}
          </a>

          {' · '}

          <a
            href={photo.licenseUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {photo.license}
          </a>

          <small>
            Wikimedia Commons · Resized and converted to WebP;
            display may crop.
          </small>
        </div>
      </details>
    </>
  );
}

export default function HomeNavigation(
  props: HomeNavigationProps
) {
  const inRouter = useInRouterContext();

  return (
    <>
      {inRouter ? (
        <RoutedHomeNavigation {...props} />
      ) : (
        <>
          <a
            href="/"
            className="travelad-home-link"
            aria-label="Travelad home"
          >
            {content}
          </a>

          <HeroArtwork {...props} />
        </>
      )}
    </>
  );
}