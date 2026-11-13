/**
 * Deprecated Vercel entrypoint.
 * Cache refresh now runs on Supabase: refresh-rate-explorer-cache (+ pg_cron / GitHub Actions).
 */
export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(200).end();
  return res.status(410).json({
    error: "Gone",
    message:
      "Moved to Supabase edge function refresh-rate-explorer-cache. Do not invoke this Vercel route.",
  });
}
