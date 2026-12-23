import { sample } from "./sample";
// src/StationPage.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import Papa from "papaparse";
import WeatherCard from "./WeatherCard";

// ---------- header aliases: supports short (T,P,...) and long (Temp,Pres,...) ----------
const ALIASES = {
 Temp: ["Temp", "T"],
 Pres: ["Pres", "P", "Pressure"],
 Hum: ["Hum", "H", "Humidity"],
 Light: ["Light", "L"],
 Soil: ["Soil", "SM", "SoilMoisture"],
 ExternalTemp: ["ExternalTemp", "ET", "ExternalTemperature"],
 Power: ["Power", "PWR"],
 Current: ["Current", "I"],
 BusVoltage: ["BusVoltage", "BV"],
 SupplyVoltage: ["SupplyVoltage", "SV"],
};

// ---------- helpers ----------
function sameDay(d1, d2) {
 return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
}

function resolveColumn(metaFields, candidates) {
 if (!Array.isArray(metaFields)) return null;
 const lower = metaFields.map((f) => String(f).trim());
 for (const c of candidates) {
   const i = lower.findIndex((f) => f.toLowerCase() === String(c).toLowerCase());
   if (i !== -1) return metaFields[i];
 }
 return null;
}

function parseWhen(dateStr, timeStr) {
 const ds = String(dateStr || "").trim();
 const ts = String(timeStr || "").trim();
 const cleanTime = ts.split(/[ ,]/)[0];

 // ISO-ish
 const d1 = new Date(`${ds} ${cleanTime}`.trim());
 if (!isNaN(d1)) return d1;

 // AU/EU DD/MM/YYYY
 const m = ds.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 if (m) {
   const [_, DD, MM, YYYY] = m;
   const d = new Date(
     parseInt(YYYY, 10),
     parseInt(MM, 10) - 1,
     parseInt(DD, 10),
     ...cleanTime.split(":").map((n) => parseInt(n || "0", 10))
   );
   if (!isNaN(d)) return d;
 }

 if (!ds && cleanTime) {
   const now = new Date();
   const [hh = 0, mi = 0, ss = 0] = cleanTime.split(":").map((n) => parseInt(n || "0", 10));
   const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mi, ss);
   if (!isNaN(d)) return d;
 }
 const d2 = ds ? new Date(ds) : NaN;
 return isNaN(d2) ? new Date(NaN) : d2;
}

function mean(rows, key) {
 const nums = rows.map((r) => r[key]).filter((v) => Number.isFinite(v));
 if (!nums.length) return null;
 return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function fmt(v, unit = "") {
 if (v == null) return "—";
 const n = Number(v);
 const rounded = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
 return unit ? `${rounded} ${unit}` : String(rounded);
}

// ---------- component ----------
export default function StationPage() {
 const { stationName } = useParams();
 const [selectedDay, setSelectedDay] = useState("today");
 const [rows, setRows] = useState([]);
 const [debugMsg, setDebugMsg] = useState("");
 const stationId = Number(String(stationName).replace(/\D+/g, "")) || 1;
 // Base URL to CSV on the Pico; we'll add ?t=... to bust cache each fetch
 const baseCsv = `/sd/Station__${stationId}.csv`;
 const fetchCsv = useCallback(() => {
   const csvUrl = `${baseCsv}?t=${Date.now()}`;           // <-- cache buster
   setDebugMsg(`Fetching ${csvUrl}...`);
   Papa.parse(sample(stationId), {
     download: false,
     header: true,
     skipEmptyLines: true,
     complete: (res) => {
       const fields = res?.meta?.fields || [];
       // resolve Date/Time
       const dateCol = resolveColumn(fields, ["Date", "date"]);
       const timeCol = resolveColumn(fields, ["Time", "time"]);
       if (!timeCol && !dateCol) {
         setRows([]);
         setDebugMsg(`Missing Date/Time columns. Headers: ${fields.join(", ")}`);
         return;
       }
       // resolve value columns for all metrics we display
       const colMap = {};
       Object.keys(ALIASES).forEach((k) => {
         colMap[k] = resolveColumn(fields, ALIASES[k]);
       });
       const parsed = (res.data || []).map((r) => {
         const when = parseWhen(r[dateCol], r[timeCol]);
         const o = { _when: when, stamp: `${r[dateCol] || ""} ${r[timeCol] || ""}`.trim() };
         // numeric parse for each metric
         Object.keys(colMap).forEach((k) => {
           const col = colMap[k];
           const raw = col ? r[col] : undefined;
           const val = raw == null ? NaN : parseFloat(String(raw).replace(/[^\d.+-eE]/g, ""));
           o[k] = Number.isFinite(val) ? val : null;
         });
         return o;
       }).filter((r) => !isNaN(r._when));
       setRows(parsed);
       setDebugMsg(`OK ${baseCsv} — rows: ${parsed.length}`);

     },
     error: (e) => {
       console.error("CSV load error:", e);
       setRows([]);
       setDebugMsg(`ERROR ${baseCsv}: ${e?.message || e}`);
     },
   });
 }, [baseCsv]);
 // initial + refresh every 10s for snappier "live"
 useEffect(() => {
   fetchCsv();
   const t = setInterval(fetchCsv, 10000);
   return () => clearInterval(t);
 }, [fetchCsv]);
 // Split rows into today/yesterday
 const { todayRows, yestRows } = useMemo(() => {
   const now = new Date();
   const yesterday = new Date(now);
   yesterday.setDate(now.getDate() - 1);
   return {
     todayRows: rows.filter((r) => sameDay(r._when, now)),
     yestRows:  rows.filter((r) => sameDay(r._when, yesterday)),
   };
 }, [rows]);
 // Live = most recent row of today
 const live = useMemo(() => {
   if (!todayRows.length) return null;
   return todayRows.reduce((a, b) => (a._when > b._when ? a : b));
 }, [todayRows]);
 // Yesterday averages
 const yavg = useMemo(() => {
   if (!yestRows.length) return null;
   return {
     Temp: mean(yestRows, "Temp"),
     Pres: mean(yestRows, "Pres"),
     Hum: mean(yestRows, "Hum"),
     Light: mean(yestRows, "Light"),
     Soil: mean(yestRows, "Soil"),
     ExternalTemp: mean(yestRows, "ExternalTemp"),
     Power: mean(yestRows, "Power"),
     Current: mean(yestRows, "Current"),
     BusVoltage: mean(yestRows, "BusVoltage"),
     SupplyVoltage: mean(yestRows, "SupplyVoltage"),
   };
 }, [yestRows]);
 const current = selectedDay === "today" ? live : yavg;
 const now = new Date();
 return (
   <div className="flex flex-col sm:flex-row min-h-screen sm:h-screen">
     {/* LEFT PANEL */}
     <div className="bg-white w-full sm:w-1/3 sm:h-full text-center flex flex-col items-center sm:py-16 py-6">

       <div className="text-3xl sm:text-4xl font-semibold mb-2">
         {fmt(current?.Temp, "°C")}
       </div>
       <div className="text-sm text-gray-600 mb-2">Station {stationId}</div>
       <div className="w-2/3 h-px bg-gray-300 my-3"></div>
       <div>
         <div className="text-lg sm:text-2xl">{now.toLocaleDateString()}</div>
         <div className="flex justify-center pt-2 text-xl sm:text-3xl flex-wrap gap-x-2">
           <div>{now.toLocaleDateString("en-US", { weekday: "long" })},</div>
           <div>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
         </div>
       </div>
     </div>
     {/* RIGHT PANEL */}
     <div className="bg-gray-100 w-full sm:w-2/3 flex flex-col sm:h-full overflow-y-auto p-4 sm:p-10">
       {/* Tabs */}
       <div className="flex justify-center sm:justify-start gap-6 text-lg sm:text-2xl mb-4">
         <button
           onClick={() => setSelectedDay("today")}
           className={`pb-1 ${selectedDay === "today" ? "border-b-2 border-black text-black font-semibold" : "text-gray-500 hover:text-black"}`}
         >
           Today
         </button>
         <button
           onClick={() => setSelectedDay("yesterday")}
           className={`pb-1 ${selectedDay === "yesterday" ? "border-b-2 border-black text-black font-semibold" : "text-gray-500 hover:text-black"}`}
         >
           Yesterday’s average
         </button>
       </div>
       {/* Cards grid – NOW shows live numbers (today) or yesterday averages */}
       <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 flex-1">
         <WeatherCard label="Temperature"    param="Temp"          value={fmt(current?.Temp, "°C")} />
         <WeatherCard label="Pressure"       param="Pres"          value={fmt(current?.Pres, "mb")} />
         <WeatherCard label="Humidity"       param="Hum"           value={fmt(current?.Hum, "%")} />
         <WeatherCard label="Light"          param="Light"         value={fmt(current?.Light, "lx")} />
         <WeatherCard label="Soil Moisture"  param="Soil"          value={fmt(current?.Soil, "%")} />
         <WeatherCard label="External Temp"  param="ExternalTemp"  value={fmt(current?.ExternalTemp, "°C")} />
         <WeatherCard label="Power"          param="Power"         value={fmt(current?.Power, "mW")} />
         <WeatherCard label="Current"        param="Current"       value={fmt(current?.Current, "mA")} />
         <WeatherCard label="Bus Voltage"    param="BusVoltage"    value={fmt(current?.BusVoltage, "V")} />
         <WeatherCard label="Supply Voltage" param="SupplyVoltage" value={fmt(current?.SupplyVoltage, "V")} />
       </div>
     </div>
   </div>
 );
}
