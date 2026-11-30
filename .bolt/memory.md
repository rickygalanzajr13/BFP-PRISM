# Project memory

## Product intent & audience

- BFP-PRISM is a fire incident monitoring and management administrative dashboard (BFP likely = Bureau of Fire Protection).
- Audience: fire protection personnel and administrators tracking incidents, devices, analytics, households, and hydrants.
- Core pages: Dashboard, Active Incidents, Map, Incident History, Devices, Response Analytics, Household Registry, Fire Hydrants.

## Brand personality & voice

- Professional, clean, modern administrative tool.
- Polished but utilitarian; favors clarity over decoration.
- Terminology and content are domain-specific and must be preserved verbatim.

## Visual design & UX direction

- Framework: Vite + React.
- Typography: Inter preferred; consistent sans-serif weights; prominent page titles, medium-weight section headings, smaller secondary labels. No decorative or oversized text.
- Colors: navy blue primary, bright blue accent, very light gray/off-white background, white cards, subtle light-gray borders.
- Status palette: red=critical, amber/orange=warning, green=normal/resolved, gray=offline.
- Sidebar: light background, BFP-PRISM branding at top, outline icons, comfortable spacing, subtle blue active indicator, user profile at bottom, subtle divider from main content.
- Top nav: white background, subtle bottom border, preserved search/notifications/date/user controls.
- Cards/panels: white, subtle borders, soft shadows, consistent corner radius, proper internal padding, clear title/value/description hierarchy.
- Buttons: professional blue primary, subtle secondary; compact readable status badges with consistent incident-classification colors.
- Layout: consistent page margins, balanced section spacing, aligned panels, no visual clutter.
- Responsive across desktop, tablet, mobile.
- App centralizes styling in shared theme, shell, and panel/table primitives — prefer extending these over page-specific styles.

## Decisions, constraints & rationale

- This engagement is strictly visual redesign; no features, functionality, database, routes, records, sample data, maps, tables, filters, or buttons may be changed.
- Reference screenshot inspired layout/aesthetic only; its disaster-management content was not copied.
- Build passes; browser/preview visual QA could not run due to unavailable verification environment — still pending.

## Open questions & assumptions

- BFP expansion and locale assumptions are inferred; no authoritative `.bolt/prompt` exists yet.
- Map provider and marker implementation details not yet documented — confirm if future work touches map styling.
- Any existing custom page-level styles bypassing shared primitives may need review if found.