import { sample } from "./sample";
import { useParams } from "react-router-dom";
import React, { useEffect, useState, useCallback, useMemo } from "react";
import Papa from "papaparse";
import {
 LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
const ALIASES = {
 temp: ["Temp", "T"],
 pres: ["Pres", "P", "Pressure"],
 hum: ["Hum", "H", "Humidity"],
 light: ["Light", "L"],
 soil: ["Soil", "SM", "SoilMoisture"],
 externaltemp: ["ExternalTemp", "ET", "ExternalTemperature"],
 power: ["Power", "PWR"],
 current: ["Current", "I"],
 busvoltage: ["BusVoltage", "BV"],
 supplyvoltage: ["SupplyVoltage", "SV"],
};
const SENSOR_INFO = {
 temp: { name: "BME280", title: "Temperature Sensor", description: "Measures ambient temperature using the BME280 sensor.", img: "/BME280.png", link: "https://cdn-learn.adafruit.com/downloads/pdf/adafruit-bme280-humidity-barometric-pressure-temperature-sensor-breakout.pdf" },
 pres: { name: "BME280", title: "Pressure Sensor", description: "Measures barometric pressure accurately.", img: "/BME280.png", link: "https://cdn-learn.adafruit.com/downloads/pdf/adafruit-bme280-humidity-barometric-pressure-temperature-sensor-breakout.pdf" },
 hum: { name: "BME280", title: "Humidity Sensor", description: "Reads relative humidity from the BME280 module.", img: "/BME280.png", link: "https://cdn-learn.adafruit.com/downloads/pdf/adafruit-bme280-humidity-barometric-pressure-temperature-sensor-breakout.pdf" },
 light: { name: "VEML7700", title: "Ambient Light Sensor", description: "High-accuracy light intensity sensor (in lux).", img: "/VEML7700.png", link: "https://www.scielo.br/j/babt/a/nnMVQvPnkVWGqtwrGbyXRLb/?lang=en" },
 soil: { name: "Capacitive Soil Moisture Probe", title: "Soil Moisture Sensor", description: "Estimates soil moisture using dielectric permittivity.", img: "/SEN0193.png", link: "https://wiki.dfrobot.com/Capacitive_Soil_Moisture_Sensor_SKU_SEN0193" },
 externaltemp: { name: "DS18B20", title: "External Temperature Probe", description: "Waterproof temperature sensor with ±0.5°C accuracy.", img: "/DS18B20.png", link: "https://datasheets.maximintegrated.com/en/ds/DS18B20.pdf" },
 power: { name: "INA219", title: "Power Sensor", description: "Measures power draw from the load in milliwatts.", img: "/INA219.png", link: "https://www.ti.com/lit/ds/symlink/ina219.pdf" },
 current: { name: "INA219", title: "Current Sensor", description: "Monitors current through the load (mA).", img: "/INA219.png", link: "https://www.ti.com/lit/ds/symlink/ina219.pdf" },
 busvoltage: { name: "INA219", title: "Bus Voltage Sensor", description: "Measures bus-side voltage of the circuit.", img: "/INA219.png", link: "https://www.ti.com/lit/ds/symlink/ina219.pdf" },
 supplyvoltage: { name: "INA219", title: "Supply Voltage Sensor", description: "Monitors supply-side voltage to detect drops.", img: "/INA219.png", link: "https://www.ti.com/lit/ds/symlink/ina219.pdf" },
};

function sameDay(d1, d2) {
 return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
}

function parseWhen(dateStr, timeStr) {
 const ds = String(dateStr || "").trim();
 const ts = String(timeStr || "").trim();
 const cleanTime = ts.split(/[ ,]/)[0];
 const iso1 = `${ds} ${cleanTime}`.trim();
 const d1 = new Date(iso1);
 if (!isNaN(d1)) return d1;
 const m = ds.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // DD/MM/YYYY
 if (m) {
   const [_, DD, MM, YYYY] = m;
   const mm = parseInt(MM, 10) - 1;
   const dd = parseInt(DD, 10);
   const tparts = cleanTime.split(":").map((n) => parseInt(n || "0", 10));
   const [hh = 0, mi = 0, ss = 0] = tparts;
   const d = new Date(YYYY, mm, dd, hh, mi, ss);
   if (!isNaN(d)) return d;
 }

 if (!ds && cleanTime) {
   const now = new Date();
   const [hh = 0, mi = 0, ss = 0] = cleanTime.split(":").map((n) => parseInt(n || "0", 10));
   const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mi, ss);
   if (!isNaN(d)) return d;
 }
 const d2 = ds ? new Date(ds) : NaN;
 if (!isNaN(d2)) return d2;
 return new Date(NaN);
}

function resolveColumn(metaFields, candidates) {
 if (!Array.isArray(metaFields)) return null;
 const lower = metaFields.map((f) => String(f).trim());
 for (const c of candidates) {
   const i = lower.findIndex((f) => f.toLowerCase() === String(c).toLowerCase());
   if (i !== -1) return metaFields[i]; // return actual field spelling from CSV
 }
 return null;
}
export default function SensorPage() {
 const { stationName, parameter } = useParams();
 const [range, setRange] = useState("h24");
 const [rows, setRows] = useState([]);
 const [debugMsg, setDebugMsg] = useState("");
 const sensorKey = (parameter || "").toLowerCase();
 const sensor = SENSOR_INFO[sensorKey];
 const stationId = Number(String(stationName).replace(/\D+/g, "")) || 1;
 const csvPath = `/sd/Station__${stationId}`; // server adds .csv if omitted
 const fetchData = useCallback(() => {
   setDebugMsg(`Fetching ${csvPath}...`);
   Papa.parse(sample(stationId), {
     download: false,
     header: true,
     skipEmptyLines: true,
complete: (results) => {
 const fields = results?.meta?.fields || [];
 const dateCol = resolveColumn(fields, ["Date", "date"]);
 const timeCol = resolveColumn(fields, ["Time", "time"]);
 const valueCol = resolveColumn(fields, ALIASES[sensorKey] || []);

 const firstRow = (results.data || [])[0] || {};


 if (!timeCol && !dateCol) {
   setRows([]);
   setDebugMsg(`Missing Date/Time columns. Headers: ${fields.join(", ")}`);
   return;
 }
 if (!valueCol) {
   setRows([]);
   setDebugMsg(
     `Missing value column. Need one of [${(ALIASES[sensorKey]||[]).join(", ")}]. Headers: ${fields.join(", ")}`
   );
   return;
 }
 const parsed = (results.data || [])
   .map((r) => {
     const when = parseWhen(r[dateCol], r[timeCol]);
     const raw = r[valueCol];
     const val = raw == null ? NaN : parseFloat(String(raw).replace(/[^\d.+-eE]/g, ""));
     return {
       stamp: `${r[dateCol] || ""} ${r[timeCol] || ""}`.trim(),
       _when: when,
       y: Number.isFinite(val) ? val : NaN,
     };
   })
   .filter((r) => !isNaN(r._when) && Number.isFinite(r.y));
 setRows(parsed);
 setDebugMsg(`OK ${csvPath} — rows: ${parsed.length}, using valueCol="${valueCol}"`);

},
     error: (err) => {
       console.error("CSV parse error", err);
       setRows([]);
       setDebugMsg(`ERROR ${csvPath}: ${err?.message || err}`);
     },
   });
 }, [csvPath, sensorKey]);
 useEffect(() => {
   fetchData();
   const id = setInterval(fetchData, 30000);
   return () => clearInterval(id);
 }, [fetchData]);
 const chartData = useMemo(() => {
   if (!rows.length) return [];
   const now = new Date();
   if (range === "today") {
     const keep = rows.filter((r) => sameDay(r._when, now));
     return keep.map((r) => ({ x: r.stamp, y: r.y }));
   }
   const hours = range === "h24" ? 24 : 72;
   const start = new Date(now.getTime() - hours * 3600 * 1000);
   return rows
     .filter((r) => r._when >= start && r._when <= now)
     .sort((a, b) => a._when - b._when)
     .map((r) => ({ x: r.stamp, y: r.y }));
 }, [rows, range]);
 const ranges = [
   { key: "today", label: "Today" },
   { key: "h24", label: "Last 24h" },
   { key: "h72", label: "Last 72h" },
 ];
 return (
   <div className="flex flex-col sm:flex-row min-h-screen sm:h-screen bg-gray-100">
     <div className="w-full sm:w-2/3 p-4 sm:p-6 flex flex-col">
       <div className="text-sm text-gray-600 mb-3"><a href={"#/"+stationName}>← Station {stationId}</a></div>
       <div className="flex flex-wrap gap-2 sm:gap-3 mb-4 sm:mb-6">
         {ranges.map((r) => (
           <button
             key={r.key}
             onClick={() => setRange(r.key)}
             className={[
               "px-3 py-2 rounded-lg text-sm transition",
               range === r.key
                 ? "bg-indigo-600 text-white shadow"
                 : "bg-white text-gray-800 border hover:bg-indigo-100",
             ].join(" ")}
           >
             {r.label}
           </button>
         ))}
       </div>
       <div className="bg-white rounded-xl shadow-lg p-3 sm:p-6">
         <div className="h-[50vh] sm:h-[65vh]">
           <ResponsiveContainer width="100%" height="100%">
             <LineChart data={chartData}>
               <CartesianGrid strokeDasharray="3 3" />
               <XAxis dataKey="x" minTickGap={40} tickFormatter={x=>x.slice(5,16)} />
               <YAxis domain={["auto","auto"]} />
               <Tooltip />
               <Line
                 type="monotone"
                 dataKey="y"
                 stroke="#4f46e5"
                 strokeWidth={2}
                 dot={false}
                 activeDot={{ r: 3 }}
                 animationDuration={800}
                 animationEasing="ease-in-out"
               />
             </LineChart>
           </ResponsiveContainer>
         </div>
       </div>
     </div>
     {/* Right info panel */}
     <div className="w-full sm:w-1/3 p-4 sm:p-8 bg-white shadow-inner flex flex-col justify-between sm:h-full overflow-y-auto">
       {sensor ? (
         <div>
           <h1 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4 text-indigo-700 capitalize">
             {sensor.title}
           </h1>

           <p className="text-gray-600 mt-4 sm:mt-6 leading-relaxed">{sensor.description}</p>
           <p className="mt-4">
             <span className="font-semibold">For more info: </span>
             <a href={sensor.link} target="_blank" rel="noopener noreferrer" className="text-violet-600 font-semibold hover:underline break-all">
               {sensor.link}
             </a>
           </p>
         </div>
       ) : (
         <div className="text-red-600">No info available for this sensor.</div>
       )}
     </div>
   </div>
 );
}
