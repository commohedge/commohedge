/**
 * Deprecated: Puppeteer scrape burned Vercel Hobby Fluid Active CPU.
 */
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();

  return res.status(410).json({
    error: "Gone",
    message:
      "TradingView symbol Puppeteer scrape moved off Vercel. Use Supabase commodity / futures edge functions.",
  });
}
