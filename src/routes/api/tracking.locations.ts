// POST /api/tracking/locations — for a future GPS device or Android tracking app.
// Disabled unless TRACKING_INGEST_TOKEN is set. Keep this server on the station's local network.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/tracking/locations")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const { handleLocationPost } = await import("@/lib/tracking/ingest.server");
        return handleLocationPost(request);
      },
    },
  },
});
