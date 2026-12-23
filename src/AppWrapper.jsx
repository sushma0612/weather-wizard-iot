import React from "react";
// src/AppWrapper.js
import { HashRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./HomePage";
import StationPage from "./StationPage";
import SensorPage from "./SensorPage";

function AppWrapper() {
 return (
   <Router>
     <Routes>
       <Route path="/" element={<HomePage />} />
       <Route path="/:stationName" element={<StationPage />} />
       <Route path="/:stationName/sensor/:parameter" element={<SensorPage />} />
     </Routes>
   </Router>
 );
}

export default AppWrapper;
