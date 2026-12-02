Technology Stack
- React – Frontend library for building the dashboard and reusable UI components.
- TypeScript – Provides type safety and structured data models.
- Tailwind CSS – Handles styling, responsive layouts, spacing, and colors.
- Lucide React – Provides consistent outline icons throughout the interface.
- React Router – Manages navigation between dashboard pages.
- Leaflet – Provides interactive GIS maps, markers, and popups.
- OpenStreetMap – Supplies map tiles for displaying household locations, incidents, and fire hydrants.
- Recharts – Creates charts and graphical representations for Response Analytics.
Development Rules
- Use reusable React components.
- Use TypeScript interfaces for incidents, households, devices, and hydrants.
- Keep API communication separate from UI components.
- Preserve existing routes and functionality.
- Maintain responsive desktop, tablet, and mobile layouts.
- Avoid unnecessary dependencies.
- Include loading, error, and empty states.
- Never expose API keys or credentials in frontend code.
BFP-PRISM System Rules
- Keep hazard types separate from risk classifications.
- Hazard types: Fire, Smoke, Combustible Gas, High Temperature.
- Risk classifications: Normal, Warning, Critical.
- Maintain the incident workflow: Detected → Received → Responding → Resolved.
- Keep incident outcomes separate from response statuses.
- Preserve incident history and timestamps.
- Do not present simulated data as real sensor readings or operational statistics.
Planned Backend Architecture
- Node.js + TypeScript – Planned backend.
- SQLite – Planned local database.
- ESP32 – Household sensor-node microcontroller.
- Local Network – Connects authorized dashboard users to the backend.
- SMS Integration – Provides notifications through the selected GSM hardware or service.
The intended deployment remains a designated computer at the BFP Commonwealth Fire Substation hosting the backend and local database.