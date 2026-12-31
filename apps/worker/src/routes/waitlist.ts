import { Hono } from "hono";
import { securityHeaders } from "@cartbase/security";
import type { AppContext } from "../env";

const PROCESSOR = "https://forms.re.doctor/submit.php";
const TURNSTILE = "https://challenges.cloudflare.com";

const interests = [["longevity", "Longevity"], ["vitality", "Vitality"], ["bodybalance", "BodyBalance"], ["herhealth", "HerHealth"], ["hishealth", "HisHealth"]]
  .map(([key, label]) => `<label class="chk"><input name="interest_${key}" type="checkbox" value="yes"> ${label}</label>`)
  .join("");

const form = `<form id="waitlist-form" action="/waitlist" method="post">
<input name="subject" type="hidden" value="New RAVCARE waitlist signup"><input name="from_name" type="hidden" value="RAVCARE website">
<label>Name <input name="name" type="text" autocomplete="name" required></label>
<label>Email address <input name="email" type="email" autocomplete="email" required></label>
<fieldset><legend>I am interested in</legend>${interests}</fieldset>
<label class="chk"><input name="privacy" type="checkbox" value="yes" required> I have read the <a href="/pages/privacy-policy" target="_blank">Privacy Notice</a> and <a href="/pages/terms-of-service" target="_blank">Terms</a>.</label>
<label class="chk"><input name="marketing" type="checkbox" value="yes"> Send me product news. Optional. I can unsubscribe at any time.</label>
<div class="cf-turnstile" data-sitekey="0x4AAAAAAED_hY3jejxHqHgE"></div>
<p><button type="submit">Join the waitlist</button></p>
<p><small>This form is protected by Cloudflare Turnstile to block spam.</small></p>
</form><p id="status" role="status"></p>`;

const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Join the RAVCARE waitlist</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
body{margin:0;font:16px/1.6 system-ui,sans-serif;color:#17231f;background:#f2f7f4}
main{max-width:620px;margin:32px auto;padding:28px;background:#fff;border-radius:12px}
input[type=text],input[type=email]{display:block;width:100%;box-sizing:border-box;padding:10px;margin-bottom:14px;border:1px solid #dbe6e0;border-radius:8px;font:inherit}
fieldset{border:0;padding:0;margin:0 0 14px}.chk{display:block;margin:4px 0}
button{background:#1f6f5b;color:#fff;border:0;border-radius:999px;padding:12px 28px;font:700 1rem system-ui;cursor:pointer}
</style>
<script src="${TURNSTILE}/turnstile/v0/api.js" async defer></script><script src="/waitlist.js" defer></script></head><body><main>
<p><a href="/">← Back to the store</a></p>
<p>Be among the first to hear</p><h1>Join the RAVCARE waitlist</h1>
<p>Tell us where to reach you and which programs interest you. We ask only for your contact details here. Any consent to use health-related data is requested separately, inside the service, before that information is used.</p>
${form}</main></body></html>`;

const script = `const form = document.getElementById("waitlist-form");
const status = document.getElementById("status");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  if (!data.get("cf-turnstile-response")) { status.textContent = "Please complete the security check, then try again."; return; }
  const button = form.querySelector("button");
  button.disabled = true;
  status.textContent = "Sending...";
  try {
    const res = await fetch("/waitlist", { method: "POST", body: data });
    if (!(await res.json()).success) throw new Error("failed");
    form.hidden = true;
    status.textContent = "Thank you. You are on the RAVCARE waitlist. We will email you when your program opens.";
  } catch {
    status.textContent = "We could not send your details. Please try again in a moment.";
  }
  button.disabled = false;
  window.turnstile?.reset();
});`;

const csp = `default-src 'self'; script-src 'self' ${TURNSTILE}; style-src 'unsafe-inline'; frame-src ${TURNSTILE}; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`;

export const waitlistRoutes = new Hono<AppContext>();

const embed = `<section class="tk-section"><div class="tk-container" style="max-width:620px">
<style>#waitlist-form input[type=text],#waitlist-form input[type=email]{display:block;width:100%;box-sizing:border-box;padding:10px;margin-bottom:14px;border:1px solid #dbe6e0;border-radius:8px;font:inherit}#waitlist-form fieldset{border:0;padding:0;margin:0 0 14px}#waitlist-form .chk{display:block;margin:4px 0}#waitlist-form button{background:#1f6f5b;color:#fff;border:0;border-radius:999px;padding:12px 28px;font:inherit;font-weight:700;cursor:pointer}</style>
<h2>Join the RAVCARE waitlist</h2>${form}<p id="status" role="status"></p></div></section>
<script src="${TURNSTILE}/turnstile/v0/api.js" async defer></script><script src="/waitlist.js" defer></script>`;

// Adds the form below the Contact page's own text, in whichever theme is active.
waitlistRoutes.use("/pages/contact-us", async (c, next) => {
  await next();
  if (c.res.status !== 200) return;
  const html = await c.res.text();
  const headers = new Headers(c.res.headers);
  headers.delete("Content-Length");
  const policy = headers.get("Content-Security-Policy") ?? securityHeaders({ allowInlineScripts: false })["Content-Security-Policy"]!;
  headers.set("Content-Security-Policy", policy
    .replace("script-src ", `script-src ${TURNSTILE} `)
    .replace("frame-src ", `frame-src ${TURNSTILE} `));
  c.res = undefined;
  c.res = new Response(html.replace("</main>", () => `${embed}</main>`), { status: 200, headers });
});

waitlistRoutes.get("/waitlist", (c) => c.html(page, 200, { "Content-Security-Policy": csp }));

waitlistRoutes.get("/waitlist.js", (c) => c.body(script, 200, { "Content-Type": "text/javascript; charset=utf-8" }));

waitlistRoutes.post("/waitlist", async (c) => {
  try {
    const res = await fetch(PROCESSOR, { method: "POST", body: await c.req.formData(), headers: { Accept: "application/json" } });
    const result = (await res.json().catch(() => ({}))) as { success?: boolean };
    if (!res.ok || result.success === false) {
      console.error(JSON.stringify({ level: "error", path: "/waitlist", status: res.status }));
      return c.json({ success: false }, 502);
    }
    return c.json({ success: true });
  } catch {
    return c.json({ success: false }, 502);
  }
});
