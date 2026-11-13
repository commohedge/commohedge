/**
 * Invoke Supabase refresh-rate-explorer-cache (no Vercel).
 *
 *   node scripts/seed-rate-explorer-cache.mjs
 *   node scripts/seed-rate-explorer-cache.mjs rates
 *   node scripts/seed-rate-explorer-cache.mjs irs
 *   node scripts/seed-rate-explorer-cache.mjs bonds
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

async function invoke(category) {
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  const url = `${SUPABASE_URL}/functions/v1/refresh-rate-explorer-cache${qs}`;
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

async function main() {
  if (!SECRET) {
    console.error("Missing CRON_SECRET or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }
  const arg = process.argv[2];
  if (!arg) {
    for (const category of ["rates", "irs", "bonds"]) {
      await invoke(category);
    }
    return;
  }
  await invoke(arg);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
