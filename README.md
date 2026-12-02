# Travelad — Frontend

[![Frontend CI](https://github.com/elad9219/travelad-Frontend/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/elad9219/travelad-Frontend/actions/workflows/frontend-ci.yml)

A responsive React and TypeScript travel discovery application that brings maps, weather, flights, hotels, and local attractions together in a single destination dashboard.

[Live Demo](https://travelad.vercel.app/) · [Backend Repository](https://github.com/elad9219/travelad-Backend) · [API Documentation](https://travelad.runmydocker-app.com/swagger-ui.html) · [Technical Video](https://www.youtube.com/watch?v=bHFkiX9EYZc) · [Portfolio](https://eladt-portfolio.vercel.app/)

> Travelad is a public portfolio demonstration. Flight information and hotel prices are illustrative, not live booking offers.

## Features

- Worldwide city autocomplete with country and regional context.
- Suggested destinations and recent search history.
- A unified six-panel destination dashboard.
- Interactive destination maps.
- Current weather with Celsius and Fahrenheit support.
- Flight search with configurable origin, destination, dates, passenger count, and trip type.
- Flight sorting and direct-flight filtering.
- Hotel search with check-in, check-out, guest count, and sorting.
- Attraction discovery with photography, details, and map links.
- Expandable flight, hotel, and attraction panels.
- Responsive layouts for desktop and mobile devices.
- Loading skeletons, error states, image fallbacks, and backend readiness handling.

## Screenshots

### Homepage

![Travelad destination search](docs/images/homepage.png)

### Destination dashboard

![Travelad dashboard for Paris](docs/images/destination-dashboard.png)

### Advanced flight search

![Advanced flight search and simulated flight results](docs/images/flight-search.png)

### Hotel discovery

![Hotel catalog and advanced hotel search](docs/images/hotel-search.png)

### Attractions

![Paris attractions and landmark photography](docs/images/attractions.png)

## Technology

| Technology | Purpose |
| --- | --- |
| React 18 | Component-based interface |
| TypeScript | Static type checking |
| React Router | Destination navigation |
| Axios | Backend communication |
| CSS Grid / Flexbox | Responsive layouts |
| React Testing Library | Component testing |
| Jest | Automated tests |
| Create React App | Build tooling |
| Vercel | Frontend hosting |
| GitHub Actions | Continuous integration |

## Application flow

```mermaid
flowchart LR
    Search[Destination search] --> Resolve[Resolve destination]
    Resolve --> Dashboard[Destination dashboard]
    Dashboard --> Panels[Flights, hotels and attractions]
    Resolve --> History[Recent search history]
```

The application resolves the selected destination through the backend. The dashboard then loads its individual panels, allowing independent services to render as their data becomes available.

A lightweight readiness check warms the hosted backend before requests that require application availability.

### Destination photography

The interface prioritizes its local city photo catalog. When a suitable local image is unavailable, it can request a Wikimedia image through the backend, followed by the supported external photo fallback.

The homepage also uses a separate local background photo catalog.

### Travel results

Flights are simulated using a structured flight-search model. Hotel names and available photographs come from a local hotel catalog for supported destinations, with illustrative fallback hotels elsewhere.

The application explicitly labels simulated travel results and does not offer booking or payment functionality.

### Search history

Recent destinations are associated with a browser-specific identifier and stored through the backend. Users can remove individual entries or clear their history.

## Local setup

### Requirements

- Node.js 24
- npm
- Running [Travelad backend](https://github.com/elad9219/travelad-Backend)

Clone the frontend:

```bash
git clone https://github.com/elad9219/travelad-Frontend.git
cd travelad-Frontend
```

Install the locked dependencies:

```bash
npm ci
```

Create a local, untracked `.env.local` file:

```dotenv
REACT_APP_GOOGLE_MAPS_EMBED_KEY=your_restricted_maps_embed_key
```

Use a Google Maps Embed API key restricted to the appropriate website origins and API. Frontend environment variables are included in the browser bundle and must not contain private server credentials.

Start the application:

```bash
npm start
```

Open `http://localhost:3000`.

During development, the frontend connects to the backend on port `8080` using the browser's current hostname.

## Project structure

```text
src/
├── components/
│   ├── AttractionComponent/
│   ├── DemoFooter/
│   ├── ErrorBoundary/
│   ├── FlightComponent/
│   ├── HotelComponent/
│   ├── MapComponent/
│   ├── PhotoAttributions/
│   ├── SearchBar/
│   ├── SkeletonCard/
│   └── WeatherComponent/
├── models/
├── pages/
│   └── PlaceDetails/
├── utils/
├── App.tsx
└── index.tsx
```

## Tests and production build

```bash
CI=true npm test -- --watchAll=false --runInBand --silent

npx tsc --noEmit

CI=true npm run build
```

The verified application release passed **558 automated frontend tests**.

GitHub Actions runs dependency installation, automated tests, TypeScript checks, and an optimized production build.

## Deployment

The frontend is hosted on Vercel:

```text
https://travelad.vercel.app/
```

The production build connects to the public backend:

```text
https://travelad.runmydocker-app.com
```

The Maps Embed key is configured as a frontend build-time environment variable.

Server-side credentials are managed separately by the backend.

## Demo limitations

- Flight schedules and prices are simulated.
- Hotels do not provide live availability or booking functionality.
- Weather and attractions depend on external provider availability.
- Not every attraction has a suitable licensed photograph.
- The free backend hosting service may require time to wake after inactivity.
- External services are subject to usage quotas.

## Attribution

City data: [GeoNames](https://www.geonames.org/) — CC BY 4.0.

Maps: Google Maps.

Attraction discovery: Geoapify and OpenStreetMap.

Weather: WeatherAPI.

Photography sources and applicable license information are provided through the application's photo attribution controls and image catalogs.

Airline logos and hotel names are displayed for illustrative identification only.

## Author

Elad Tennenboim

- [GitHub](https://github.com/elad9219)
- [Portfolio](https://eladt-portfolio.vercel.app/)
- [LinkedIn](https://www.linkedin.com/in/elad-tennenboim/)
- [Email](mailto:elad9219@gmail.com)