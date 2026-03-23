# Finland Flight Tracker

A premium, high-performance web application designed for real-time monitoring of Finnish airspace. This project leverages the **OpenSky Network API** and **Leaflet.js** to provide a sleek, dark-mode aviation dashboard with professional-grade telemetry.

## 🚀 Getting Started

Simply open `index.html` in your favorite web browser. No installation or build steps required.

[`index.html`](file:///d:/Finland%20Study/Courses/AI%20in%20practice/Flight%20Radar%20XAMK/index.html)

---

## ✨ Key Features

- **📍 Precision Tracking**: Automatically locked to Finland's bounding box (`59.5°N - 70.5°N`, `19.0°E - 32.0°E`).
- **🛡️ Advanced Filter System**: 
    - **Filter by Company**: Isolate specific airlines (e.g., `FIN` for Finnair).
    - **Filter by Altitude**: Focus on high-altitude cruisers or low-flying traffic.
    - **Filter by Speed**: Identify the fastest aircraft in the sky.
- **🛰️ Comprehensive Telemetry**: Displays full flight data:
    - Callsign & ICAO24
    - Altitude (ft) & Velocity (kt)
    - Vertical Rate (ft/m) & Heading (°)
    - Origin Country, Squawk Code & Data Source
- **🌑 Dark Mode Aesthetic**: High-tech "Radar" look using **CartoDB Dark Matter** map tiles.
- **📉 Intelligent UI**:
    - **Auto-Refresh Timer**: Real-time progress bar counting down to the next data fetch.
    - **Collapsible Header**: Top sections automatically shrink during scroll to prioritize flight info.
    - **Glassmorphism**: Premium sidebar with blurred backgrounds and sleek transitions.
- **🛫 Custom SVG Dynamics**: Aircraft markers rotate in real-time based on `true_track` and feature a pulsing "radar echo" effect.

---

## 🏗️ Technical Architecture

### Tech Stack
- **HTML5**: Semantic structure for the dashboard.
- **Vanilla CSS3**: Custom design system with glassmorphism, flexbox/grid layout, and keyframe animations.
- **JavaScript (ES6+)**: Core logic for API integration, marker state management, and interaction handlers.
- **Leaflet.js**: Map rendering and geographic data visualization.

### Data Flow
1. **Source**: [OpenSky Network API](https://opensky-network.org/)
2. **Frequency**: Auto-polled every 12 seconds to ensure data freshness while respecting API rate limits.
3. **Filtering**: Real-time client-side filtering applied to the cached state for ultra-fast response.

---

## 📂 Project Structure

- `index.html`: Main dashboard layout and resource links.
- `style.css`: Design tokens, layout definitions, and specialized animations.
- `app.js`: Application state, map initialization, and API logic.

---

## 📜 Credits & License
- **Map Data**: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, © [CARTO](https://carto.com/attributions)
- **Flight Data**: [The OpenSky Network](https://opensky-network.org/)
- **Icons**: [FontAwesome](https://fontawesome.com/)
