/**
 * Sura Radar - Finland Live Airspace Monitor
 * High-performance flight tracking logic
 */

const FINLAND_BOUNDS = {
    lamin: 59.5,
    lomin: 19.0,
    lamax: 70.5,
    lomax: 32.0
};

const OPENSKY_URL = `https://opensky-network.org/api/states/all?lamin=${FINLAND_BOUNDS.lamin}&lomin=${FINLAND_BOUNDS.lomin}&lamax=${FINLAND_BOUNDS.lamax}&lomax=${FINLAND_BOUNDS.lomax}`;

class FlightRadar {
    constructor() {
        this.map = null;
        this.markers = new Map();
        this.selectedFlightId = null;
        this.allStates = []; // Keep a cache for filtering
        this.refreshRate = 12; // In seconds
        this.currentCountdown = 12;
        this.filters = {
            company: '',
            minAlt: 0,
            minSpeed: 0
        };
        this.init();
    }

    init() {
        // Initialize Map
        this.map = L.map('map', {
            zoomControl: false,
            attributionControl: false
        }).setView([64.0, 26.0], 5);

        // Add Dark Matter Tiles
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(this.map);

        // Re-add Zoom Control to Top Right
        L.control.zoom({
            position: 'topright'
        }).addTo(this.map);

        // UI Event Listeners
        document.getElementById('close-details').addEventListener('click', () => this.deselectFlight());
        document.getElementById('apply-filters').addEventListener('click', () => this.applyFilters());

        // Scroll handling for collapsible header
        const scrollBox = document.getElementById('sidebar-scroll');
        const sidebarTop = document.getElementById('sidebar-top');
        
        if (scrollBox && sidebarTop) {
            scrollBox.addEventListener('scroll', () => {
                if (scrollBox.scrollTop > 50) {
                    sidebarTop.classList.add('minimized');
                } else {
                    sidebarTop.classList.remove('minimized');
                }
            });
        }

        // Kickoff
        this.fetchFlights();
        this.startRefreshTimer();
    }

    applyFilters() {
        this.filters.company = document.getElementById('filter-company').value.toUpperCase().trim();
        this.filters.minAlt = parseFloat(document.getElementById('filter-min-alt').value) || 0;
        this.filters.minSpeed = parseFloat(document.getElementById('filter-min-speed').value) || 0;

        // Re-run update markers with current states and new filters
        this.updateMarkers(this.allStates);
    }

    startRefreshTimer() {
        setInterval(() => {
            this.currentCountdown--;

            if (this.currentCountdown <= 0) {
                this.fetchFlights();
                this.currentCountdown = this.refreshRate;
            }

            this.updateTimerUI();
        }, 1000);
    }

    updateTimerUI() {
        const timerVal = document.getElementById('refresh-timer');
        const progress = document.getElementById('refresh-progress');

        if (timerVal) timerVal.textContent = `${this.currentCountdown}s`;
        if (progress) {
            const percent = (this.currentCountdown / this.refreshRate) * 100;
            progress.style.width = `${percent}%`;

            // Pulse color when low
            if (this.currentCountdown <= 3) {
                progress.style.background = '#ff4b2b';
                progress.style.boxShadow = '0 0 10px rgba(255, 75, 43, 0.5)';
            } else {
                progress.style.background = 'var(--accent-color)';
                progress.style.boxShadow = '0 0 10px rgba(0, 190, 240, 0.5)';
            }
        }
    }

    async fetchFlights() {
        try {
            const response = await fetch(OPENSKY_URL);
            if (!response.ok) throw new Error('Network error fetching flight data');
            const data = await response.json();

            if (data.states) {
                this.allStates = data.states;
                this.updateMarkers(data.states);
            } else {
                this.allStates = [];
                this.updateGlobalStats(0);
                this.clearAllMarkers();
            }
        } catch (error) {
            console.error('Radar Error:', error);
        }
    }

    updateMarkers(states) {
        const currentIds = new Set();

        // Apply Filters
        const filteredStates = states.filter(state => {
            const [, callsign, , , , , , baro_altitude, , velocity] = state;

            // Company Filter (Callsign check)
            if (this.filters.company && !callsign?.includes(this.filters.company)) return false;

            // Altitude Filter (Conversion to ft for comparison if input is ft)
            const altFt = (baro_altitude || 0) * 3.28084;
            if (this.filters.minAlt && altFt < this.filters.minAlt) return false;

            // Speed Filter (Conversion to kt)
            const speedKt = (velocity || 0) * 1.94384;
            if (this.filters.minSpeed && speedKt < this.filters.minSpeed) return false;

            return true;
        });

        this.updateGlobalStats(filteredStates.length);

        filteredStates.forEach(state => {
            const [
                icao24, callsign, origin_country, time_position, last_contact,
                longitude, latitude, baro_altitude, on_ground, velocity,
                true_track, vertical_rate, sensors, geo_altitude, squawk,
                spi, position_source
            ] = state;

            if (!latitude || !longitude) return;

            currentIds.add(icao24);

            const rotation = true_track || 0;
            const cleanedCallsign = (callsign || 'N/A').trim();

            if (this.markers.has(icao24)) {
                // Update existing marker
                const marker = this.markers.get(icao24);
                marker.setLatLng([latitude, longitude]);

                // Update Icon Rotation
                const iconElement = marker.getElement()?.querySelector('.aircraft-icon');
                if (iconElement) {
                    iconElement.style.transform = `rotate(${rotation}deg)`;
                }

                // Update detail if selected
                if (this.selectedFlightId === icao24) {
                    this.updateSidebarContent(state);
                }
            } else {
                // Create new marker - Ultra-sleek SVG Aircraft
                const icon = L.divIcon({
                    className: 'aircraft-marker-container',
                    html: `
                        <div class="marker-wrapper">
                            <svg class="aircraft-icon" width="32" height="32" viewBox="0 0 24 24" style="transform: rotate(${rotation}deg)">
                                <path class="aircraft-path" d="M21,16L22,13L15,8V3.5A1.5,1.5 0 0,0 13.5,2A1.5,1.5 0 0,0 12,3.5V8L5,13L6,16L12,14V18.5L10,20V22L13.5,21L17,22V20L15,18.5V14L21,16Z" />
                                <circle class="aircraft-center" cx="12" cy="12" r="1.5" />
                            </svg>
                            <div class="aircraft-echo"></div>
                        </div>
                    `,
                    iconSize: [32, 32],
                    iconAnchor: [16, 16]
                });

                const marker = L.marker([latitude, longitude], { icon }).addTo(this.map);

                marker.on('click', () => {
                    this.selectFlight(icao24, state);
                });

                this.markers.set(icao24, marker);
            }
        });

        // Remove stale markers
        for (const [id, marker] of this.markers.entries()) {
            if (!currentIds.has(id)) {
                this.map.removeLayer(marker);
                this.markers.delete(id);
                if (this.selectedFlightId === id) this.deselectFlight();
            }
        }
    }

    selectFlight(id, state) {
        this.selectedFlightId = id;
        this.updateSidebarContent(state);

        // UI Visuals
        document.getElementById('flight-details').classList.remove('hidden');
        document.getElementById('empty-state').classList.add('hidden');

        // Center view on aircraft
        const [, , , , , lon, lat] = state;
        this.map.panTo([lat, lon]);
    }

    deselectFlight() {
        this.selectedFlightId = null;
        document.getElementById('flight-details').classList.add('hidden');
        document.getElementById('empty-state').classList.remove('hidden');
    }

    updateSidebarContent(state) {
        const [
            icao24, callsign, origin_country, time_position, last_contact,
            longitude, latitude, baro_altitude, on_ground, velocity,
            true_track, vertical_rate, sensors, geo_altitude, squawk,
            spi, position_source
        ] = state;

        document.getElementById('callsign').textContent = (callsign || 'N/A').trim() || 'UNKNOWN';
        document.getElementById('icao24').textContent = `ICAO: ${icao24.toUpperCase()}`;
        document.getElementById('altitude').textContent = baro_altitude ? `${Math.round(baro_altitude * 3.28084).toLocaleString()} ft` : 'N/A';
        document.getElementById('velocity').textContent = velocity ? `${Math.round(velocity * 1.94384)} kt` : 'N/A';
        document.getElementById('heading').textContent = true_track ? `${Math.round(true_track)}°` : 'N/A';
        document.getElementById('origin').textContent = origin_country || 'Unknown';
        document.getElementById('v-rate').textContent = vertical_rate ? `${Math.round(vertical_rate * 196.85)} ft/m` : '0 ft/m';
        document.getElementById('squawk').textContent = squawk || 'None';

        const sources = ['ADS-B', 'ASTERIX', 'FLARM', 'MLAT', 'Other'];
        document.getElementById('source').textContent = sources[position_source] || 'Unknown';

        document.getElementById('m-time').textContent = new Date().toLocaleTimeString();
    }

    updateGlobalStats(count) {
        const countEl = document.getElementById('active-count');
        if (countEl) countEl.textContent = count;
    }

    clearAllMarkers() {
        this.markers.forEach(marker => this.map.removeLayer(marker));
        this.markers.clear();
    }
}

// Start Application
document.addEventListener('DOMContentLoaded', () => {
    window.radar = new FlightRadar();
});
