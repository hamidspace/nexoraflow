import { Badge } from "@/components/ui";

/**
 * Honest provenance label. The workspace previously had a hardcoded "Demo
 * data" chip; now the same chip reflects whether the API answered or the
 * seeded fallback dataset is being rendered.
 */
export function DataSourceBadge({ live, failure }: { live: boolean; failure?: string }) {
  if (live) {
    return (
      <Badge tone="success" dot>
        Live API
      </Badge>
    );
  }

  return (
    <Badge tone="warning" dot>
      {failure === "api_unreachable" || failure === "no_session" ? "Demo fallback" : "Demo data"}
    </Badge>
  );
}
