import React from "react";
import { Link, useParams } from "react-router-dom";
export default function WeatherCard({ label, param, value, extra }) {
 const { stationName } = useParams();
 const slug = String(param || "").toLowerCase();
 return (
   <Link to={`/${stationName}/sensor/${slug}`} className="block w-full">
     <div
       className={[
         "bg-indigo-300 p-4 h-full rounded-xl hover:bg-indigo-400 cursor-pointer transition-colors",
         "overflow-hidden focus:outline-none focus-visible:ring-4 ring-indigo-300",
         "max-[630px]:p-3 max-[630px]:min-h-20 max-[630px]:text-center max-[630px]:flex max-[630px]:flex-col max-[630px]:justify-center max-[630px]:items-center",
       ].join(" ")}
     >
       <p className="font-medium break-words max-[630px]:leading-snug">
         {label}
       </p>
       <p className="text-xl break-words max-[630px]:text-lg max-[630px]:leading-tight">
         {value}
       </p>
       {extra && (
         <p className="break-words max-[630px]:mt-1 max-[630px]:text-sm">
           {extra}
         </p>
       )}
     </div>
   </Link>
 );
}
