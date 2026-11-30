import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom';
import PlaceDetails from './Components/PlaceDetails/PlaceDetails/PlaceDetails';
import DemoFooter from './Components/Components/DemoFooter/DemoFooter';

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