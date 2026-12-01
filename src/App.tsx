import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom';
import PlaceDetails from './pages/PlaceDetails/PlaceDetails';
import DemoFooter from './components/DemoFooter/DemoFooter';

const App: React.FC = () => (
  <BrowserRouter>
    <Routes>
      <Route
        path="/:cityName"
        element={<PlaceDetails />}
      />
      <Route
        path="/"
        element={<PlaceDetails />}
      />
      <Route
        path="*"
        element={
          <main className="place-details-container">
            <h1>Page not found</h1>
            <p>Choose a destination from the home page.</p>
            <a href="/">Return to Travelad</a>
          </main>
        }
      />
    </Routes>

    <DemoFooter />
  </BrowserRouter>
);

export default App;
