/**
 * Invoke Supabase refresh-commodity-cache (no Vercel Puppeteer).
 *
 *   node scripts/seed-commodity-cache.mjs
 *   node scripts/seed-commodity-cache.mjs freight
 *
 * Requires CRON_SECRET (or SUPABASE_SERVICE_ROLE_KEY) + VITE_SUPABASE_URL / SUPABASE_URL.
 */
const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  "https://iflnsckduohrcafafcpj.supabase.co"
).replace(/\/$/, "");

const SECRET =
  process.env.CRON_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

async function main() {
  const category = process.argv[2] || null;
  if (!SECRET) {
    console.error("Missing CRON_SECRET or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  const url = category
    ? `${SUPABASE_URL}/functions/v1/refresh-commodity-cache?category=${encodeURIComponent(category)}`
    : `${SUPABASE_URL}/functions/v1/refresh-commodity-cache`;

  console.log(`POST ${url}`);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(category ? { category } : {}),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    console.error(res.status, text.slice(0, 500));
    process.exit(1);
  }
  console.log(JSON.stringify(json, null, 2));
  if (!res.ok || !json.ok) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
