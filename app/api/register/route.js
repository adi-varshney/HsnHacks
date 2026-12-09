import { NextResponse } from "next/server";
import { validateRegistration } from "../../../lib/registration.mjs";
export const runtime = "nodejs";
const json = (data, status) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Please submit from the HSN Hacks website." }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "Invalid request format." }, 415);
  let input;
  try {
    const raw = await request.text();
    if (raw.length > 10000) return json({ error: "Registration is too large." }, 413);
    input = JSON.parse(raw);
  } catch { return json({ error: "Please check your form and try again." }, 400); }
  if (input?.website) return json({ error: "Unable to submit this registration." }, 400);
  const { data, error } = validateRegistration(input);
  if (error) return json({ error }, 400);
  const url = process.env.REGISTRATION_SCRIPT_URL;
  const secret = process.env.REGISTRATION_SECRET;
  if (!url || !secret) return json({ error: "Registration is not open yet. Please check back soon or contact the organizers below." }, 503);
  try {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) throw new Error("Invalid storage configuration");
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret, registration: data }), signal: AbortSignal.timeout(20000), cache: "no-store", redirect: "follow" });
    const result = await response.json();
    if (!response.ok || result.ok !== true) {
      if (result.code === "RATE_LIMIT") return json({ error: "Too many attempts. Please wait a few minutes and try again." }, 429);
      throw new Error("Storage did not confirm registration");
    }
    return json({ ok: true }, 200);
  } catch {
    return json({ error: "We couldn't confirm that your registration was saved. Your answers are still here. Trying again with the same school email won't create another signup." }, 502);
  }
}
