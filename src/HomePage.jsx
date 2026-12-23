import React from "react";
// src/HomePage.js
import { Link } from "react-router-dom";

function HomePage() {
 const stations = ["Station1", "Station2", "Station3"];
 return (
   <div className="flex items-center justify-center h-screen bg-gray-100">
     <div className="text-center">
       <h1 className="text-4xl font-bold mb-10">Select a station</h1>
       <div className="flex flex-col gap-6">
         {stations.map((station) => (
           <Link
             to={`/${station.toLowerCase()}`}
             key={station}
             className="bg-white px-12 py-6 rounded-xl shadow-lg text-xl font-medium hover:bg-indigo-100 transition duration-300"
           >
             {station }
           </Link>
         ))}
       </div>
     </div>
   </div>
 );
}

export default HomePage;
