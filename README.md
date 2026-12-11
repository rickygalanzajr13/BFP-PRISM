# BFP-PRISM
### Pre-Arrival Response Information and Situation Monitoring

**BFP-PRISM** is an IoT-based community fire and gas hazard early-warning and pre-arrival response support system designed for the **Bureau of Fire Protection (BFP) Commonwealth Fire Substation**, covering selected households in Barangay Commonwealth, Quezon City.

The system aims to monitor potential fire and gas hazards through household sensor devices, notify registered residents and designated BFP personnel, and provide a centralized dashboard for monitoring incidents and reviewing relevant information before responders arrive.

---

## Project Objectives

- Develop an IoT-based monitoring system that detects potential fire and gas hazards in selected households.
- Classify detected conditions into Normal, Warning, and Critical risk levels using predefined sensor thresholds and conditions.
- Send SMS notifications to registered household members and designated BFP contacts when Warning or Critical conditions are detected.
- Provide BFP personnel with a centralized dashboard for monitoring household devices, detected hazards, and active incidents.
- Display household locations, incident locations, and registered fire hydrants through an interactive map.
- Maintain incident records for monitoring, reviewing, and evaluating previous incidents.
- Provide relevant household and hazard information to support BFP personnel during pre-arrival assessment.

---

## Technology Stack

### Frontend
- **React** – Builds the dashboard interface and reusable UI components.
- **TypeScript** – Provides type safety and structured data handling.
- **Tailwind CSS** – Handles styling, layout, responsiveness, and consistent design.
- **Lucide React** – Provides consistent outline icons.
- **React Router** – Handles navigation between dashboard pages.

### Backend
- **Node.js** – Runs the backend application and handles system operations.
- **TypeScript** – Maintains type safety for backend logic and API communication.
- **REST API** – Handles communication between the dashboard, backend, and connected devices.

### Database
- **SQLite** – Stores household information, device records, sensor readings, incident logs, notifications, and other system records.

### Internet of Things (IoT)
- **ESP32** – Serves as the microcontroller for household monitoring devices.
- **DHT22** – Measures temperature and humidity.
- **MQ-2** – Detects smoke and combustible gases.
- **IR Flame Sensor** – Detects the presence of flame.
- **Active Buzzer** – Provides a local audible warning when configured hazard conditions are detected.

### Communication
- **Wi-Fi / Selected Wireless Communication** – Transfers sensor readings from household devices to the backend.
- **GSM Module** – Handles SMS notifications to registered recipients, depending on the final hardware architecture.

### Geographic Information System (GIS)
- **Leaflet** – Provides interactive maps and location markers.
- **OpenStreetMap** – Supplies the map tiles used to display household locations, incidents, and fire hydrants.

### Data Visualization
- **Recharts** – Displays incident statistics, hazard breakdowns, risk classifications, and response-related analytics.

---

## Dashboard Modules

The dashboard serves as the centralized monitoring and management interface for authorized BFP personnel.

### 1. Dashboard Overview
- Displays important system statistics and monitoring information.
- Highlights Critical and Warning conditions using noticeable color-coded indicators.
- Separates detected hazard types, such as fire, smoke, combustible gas, and high temperature.
- Shows active incidents and their current status.
- Provides a map overview of household locations and detected incidents.
- Highlights offline devices and other important system notifications.

### 2. Active Incidents
- Displays currently active incidents.
- Shows incident details such as household, address, detected hazard, risk classification, and detection time.
- Displays acknowledgment and response status.
- Allows authorized personnel to review and update incident records.

### 3. Incident Map
- Displays registered household locations, active incidents, and fire hydrants.
- Uses map markers and color coding to distinguish different locations and incident conditions.
- Provides location information to support incident assessment.

### 4. Incident History
- Records previously detected incidents.
- Stores incident details, timestamps, hazard types, and risk classifications.
- Maintains response status and incident outcomes.
- Allows authorized personnel to review previous incidents and filter historical records.

### 5. Device Monitoring
- Displays registered ESP32 household devices.
- Monitors device connection and sensor status.
- Shows available power and battery information when supported by the hardware.
- Identifies offline devices and possible device-related issues.

### 6. Response Analytics
- Presents summarized incident statistics and historical trends.
- Displays hazard and risk classification breakdowns.
- Shows recorded acknowledgment and response times.
- Provides information that may help BFP personnel review system activity and incident records.

### 7. Household Registry
- Stores participating household information.
- Displays homeowner details, registered addresses, assigned devices, and registered contact numbers.
- Connects household records with their corresponding monitoring devices.

### 8. Fire Hydrants
- Displays registered fire hydrant locations within the project area.
- Stores available hydrant information, including coordinates, recorded pressure or flow values, and remarks.
- Provides a map-based reference for locating nearby hydrants.

---

## Incident Monitoring and Classification

BFP-PRISM distinguishes between **detected hazard types** and **risk classifications**.

### Detected Hazard Types
- Fire / Visible Flame
- Smoke
- Combustible Gas
- High Temperature

### Risk Classifications
- **Normal** – Sensor readings are within the configured normal range.
- **Warning** – Sensor readings meet predefined warning conditions.
- **Critical** – Sensor readings meet predefined critical conditions or configured combinations of hazard indicators.

The system uses predefined thresholds and sensor conditions to classify detected hazards. These classifications are intended for system monitoring and early notification. They do not replace official BFP assessment or operational alarm levels.

---

## Incident Recording and Management

The system maintains incident records to support monitoring and historical review.

Each incident may contain:
- Unique incident ID
- Household and homeowner information
- Registered address
- Detected hazard type
- Risk classification
- Detection timestamp
- Notification and acknowledgment information
- Response status
- Incident outcome
- Resolution timestamp

### Response Status
- **Detected** – A hazard condition has been identified by the system.
- **Received** – The incident notification has been acknowledged.
- **Responding** – The response status has been updated to indicate that personnel are responding.
- **Resolved** – The incident has been marked as completed.

### Incident Outcome
- **Pending** – The incident outcome has not yet been determined.
- **Actual Incident** – The incident has been confirmed as an actual incident.
- **False Alert** – The incident has been identified as a false alert.

Incident outcomes are recorded separately from response statuses to maintain clear and organized incident history.

---

## Proposed Enhancements Based on Panel Recommendations

The following enhancements are proposed for future development. They are not considered completed features unless they are successfully implemented and tested.

### 1. AI-Assisted Chatbot and Support
- Introduce an AI-powered chatbot within the dashboard.
- Provide basic system guidance and assistance to authorized users.
- Help users understand dashboard features and incident information.
- Provide a support interface for common questions and system-related concerns.

### 2. Response Team and Firetruck Tracking
- Explore GPS-based tracking of response vehicles.
- Display available vehicle locations on the incident map.
- Allow authorized personnel to monitor the location of participating response teams.
- Provide location updates when supported by actual GPS hardware or an authorized location source.

### 3. Route Guidance from BFP to Incident Locations
- Provide map-based directions from the BFP Commonwealth Fire Substation to a registered household or incident location.
- Explore route calculation and navigation features similar to common navigation applications.
- Display suggested routes and estimated travel information when supported by a routing service.
- Help personnel identify possible routes when responding to reported incidents.

### 4. AI-Driven Scenario Assistance
- Explore AI-assisted analysis of detected hazards and available incident information.
- Provide possible considerations or suggested actions for different incident scenarios.
- Use available sensor readings, household information, and incident records as supporting context.
- Present AI-generated suggestions as supplementary information for authorized personnel.

**Important:** AI-generated recommendations are intended only to support information review and decision-making. They must not replace BFP personnel's judgment or independently determine official alarm levels, firetruck assignments, or emergency response deployment.

---

## Berong Bumbero (AI chatbot)

A floating "Ask Berong" assistant that explains the dashboard and answers read-only questions about the records on screen, using the Gemini API through a server function.

### Setup
1. Create an API key at https://aistudio.google.com/apikey.
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. `.env` is git-ignored; never commit it or use a `VITE_` prefix.
3. Restart the dev server (`npm run dev`). The chat header shows **Available** once the key and model are accepted.

On a hosted deployment, set `GEMINI_API_KEY` as a server secret instead. `GEMINI_MODEL` optionally overrides the default (`gemini-3.5-flash-lite`).

### What is sent to Google
The question, recent chat messages and a summary of incidents, devices and hydrants. Homeowner names, addresses, contact numbers and accessibility tags are not included, but anything a user types is sent as written.

### Limits
- The dashboard has no login yet, so the chat endpoint is open to anyone who can reach the app. It is capped at 15 requests per minute per server process. Add authentication before any public deployment.
- Records come from the browser's demo store. When the Node/SQLite backend exists, build the summary on the server from the database.
- Code: `src/lib/assistant/` (server, prompt, data summary) and `src/components/prism/assistant/` (UI).

---

## Incident Navigation and Simulated Tracking

Each incident page shows the driving route from the substation (14.6963999, 121.0771251) to the household, with distance, estimated time and directions. While an incident is **Responding**, **Track Response Team** opens a tracking view with a moving vehicle.

**No actual GPS tracking is implemented.** The vehicle position is simulated, labelled `SIMULATED GPS`, and the response units are demonstration records. Simulated movement never changes the incident status.

* **Routing:** OSRM, using the public demo server unless `OSRM_URL` is set. Only the start and destination coordinates are sent. Use a self-hosted OSRM for real deployment.
* **Sessions:** one per incident, held in server memory and polled once a second. They are cleared when the server restarts.
* **Access control:** the application has no sign-in, and incident status is held in the browser, so the server cannot enforce who may track or confirm that an incident is Responding.

### Future GPS device or Android app

`POST /api/tracking/locations` with `Authorization: Bearer <TRACKING_INGEST_TOKEN>`:

```json
{ "incidentId": "PRISM-0025", "vehicleId": "DEMO-FT-01", "latitude": 14.7, "longitude": 121.087, "timestamp": "2026-12-11T08:00:00Z", "speed": 24, "heading": 90 }
```

`speed` (km/h) and `heading` (degrees) are optional. The endpoint is disabled unless the token is set. Accepted positions are marked `device`, kept in server memory and **not yet shown on the dashboard**. Keep the server on the station's local network and do not expose it to the public internet.

## System Architecture and Deployment

The planned deployment uses a locally hosted backend and database at the BFP Commonwealth Fire Substation.

### Planned Architecture
1. Household ESP32 devices collect sensor readings.
2. The devices transmit their readings through the selected communication method.
3. The backend receives and processes the incoming sensor data.
4. The system evaluates the readings using predefined thresholds and conditions.
5. Warning and Critical conditions trigger the configured notification process.
6. The backend stores sensor readings and incident information in the SQLite database.
7. Authorized BFP personnel access the React dashboard through a web browser connected to the local network.

### Planned Deployment Environment
- **Host Computer:** Designated computer at BFP Commonwealth Fire Substation.
- **Backend:** Node.js with TypeScript.
- **Database:** Locally stored SQLite database.
- **Frontend:** React web dashboard.
- **Access:** Authorized devices connected to the local network.

The dashboard communicates with the backend through API endpoints. It does not directly access the SQLite database.

---

## Project Scope and Limitations

- The prototype focuses on selected participating households within Barangay Commonwealth, Quezon City.
- Monitoring is limited to temperature, smoke, combustible gas, and flame detection.
- SMS notifications are intended for registered household members and designated BFP contacts.
- Notification delivery depends on the availability of the required cellular network and hardware.
- Household locations are based on registered address and recorded coordinates, not continuous GPS tracking.
- Fire hydrant information is based on available recorded data and is not a live measurement of hydrant conditions.
- Incident classifications are based on configured sensor thresholds and system conditions.
- The system is intended to support early warning and pre-arrival information gathering, not replace official BFP procedures or decisions.
- AI assistance, vehicle tracking, and route guidance remain proposed enhancements until implemented and validated.

---

## Development Principles

- Keep the dashboard clean, professional, and easy to navigate.
- Prioritize important information and make Warning and Critical conditions visually noticeable.
- Use consistent color coding across dashboard pages.
- Keep hazard types separate from risk classifications.
- Maintain accurate and organized incident logs.
- Use responsive layouts for different screen sizes.
- Protect household information and restrict dashboard access to authorized personnel.
- Use actual recorded or connected data when presenting system information.
- Clearly identify fictional demonstration data.
- Avoid presenting unimplemented integrations as working features.
- Preserve the distinction between system-generated recommendations and official BFP decisions.

---

## Project Beneficiary

**Bureau of Fire Protection – Commonwealth Fire Substation**  
Barangay Commonwealth, Quezon City, Philippines

BFP-PRISM is intended to provide a centralized platform for household hazard monitoring, incident recording, and pre-arrival information support within the selected project area.