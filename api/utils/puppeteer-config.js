/**
 * Puppeteer/Chromium removed from this project to stay within Vercel Hobby
 * Fluid Active CPU + Functions Storage limits.
 * Scraping runs on Supabase edge function refresh-commodity-cache.
 */
export async function getBrowser() {
  throw new Error("Puppeteer disabled on Vercel");
}

export async function setupPage() {
  throw new Error("Puppeteer disabled on Vercel");
}

export async function smartWait() {
  throw new Error("Puppeteer disabled on Vercel");
}

export function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}
