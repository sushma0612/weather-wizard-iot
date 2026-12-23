# Weather Wizard

An offline dashboard for exploring environmental data in the classroom.

**University of Wollongong · ECTE351 · Team project sponsored by the AustSTEM Foundation**

![Station dashboard showing temperature, pressure, humidity, light, soil moisture and power readings](images/dashboard.png)

## How students use it

Students connect to the hub’s local Wi-Fi network and open the dashboard in a browser. They select a station, check its latest readings and open an individual sensor to explore changes over time. For example, a class can compare soil moisture over the last 24 and 72 hours without needing an internet connection.

<img src="images/stations.png" width="230" alt="Station selection screen with three choices">

## My contribution

I designed the dashboard and integrated it with the central hub. The wider team built the environmental monitoring system, including sensor stations, radio links and enclosures.

- **Interface** — Built the home, station and sensor pages using React, Vite and Tailwind CSS. Added navigation, reading cards and interactive Recharts graphs.
- **Data handling** — Helped separate station logs on the SD card. Used Papa Parse in JavaScript to load the selected station’s CSV file, convert timestamps and readings, and exclude invalid data points.
- **Deployment** — Configured the Raspberry Pi Pico W as a Wi-Fi access point. Deployed the compiled site to the SD card and resolved routing and CSS rendering issues on the device.
- **Testing** — Checked that readings travelled from the hub to the dashboard and documented the software design.

## How readings reach the browser

```mermaid
flowchart LR
  A[Sensor stations] -->|Radio| B[Pico W hub]
  B --> C[Station CSV files on SD card]
  C -->|Local Wi-Fi via hub| D[React dashboard]
  D --> E[Cards and historical charts]
```

The sensor page requests fresh data every 30 seconds. This is the browser refresh interval. Each observation keeps the timestamp recorded by the station.

## Design choice

Hosting the compiled site on the hub lets a class use it without a cloud service. The browser handles CSV parsing and chart rendering, leaving the microcontroller to serve files over the local network.

## Run the portfolio demo

Use Node.js 22 and npm. Run `npm ci` and then `npm run dev` from this directory. Open the local URL printed by Vite. Select a station, open Temperature and try Last 72h. Run `npm run build` for a production build.

This adaptation uses the React components documented in the final report. It replaces hardware requests with synthetic CSV data generated in src/sample.js, uses hash routing, and includes updated styling and navigation. It does not contain firmware or measured station data. The screenshots above show the original project (figures 5.6 and 5.7).
