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
    </Routes>

    <DemoFooter />
  </BrowserRouter>
);

export default App;