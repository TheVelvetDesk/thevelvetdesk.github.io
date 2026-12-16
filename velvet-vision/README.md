# velvet-vision

The Cloudflare Worker behind The Velvet Desk photo tools (resale check, dish cost, fridge scan, car damage, home fix, plant doctor, outfit finder, label reader).

The site sends a resized photo and the tool name. The Worker adds the Anthropic API key, asks the model for a structured answer, and sends JSON back. Photos are not stored.

## How paying works

- Every scan gives a free **preview**: what the photo shows (for example "Pyrex mixing bowl set, good condition") with the prices and tips blurred. The preview costs the visitor nothing.
- **$2 unlocks that scan.** The site sends the visitor to a Stripe Payment Link with the scan's ID attached. Stripe sends them back, and the Worker checks with Stripe that the checkout was paid, was at least $2, and belongs to that scan before it opens the result. The full result travels with the visitor's browser in sealed (encrypted) form, so the Worker keeps no database for single scans.
- **$9.99 a month for 100 scans.** Members get full results right away. Scans are counted per member per billing month in Cloudflare KV. Members on another browser unlock with the email they paid with.
- A photo the tool can't use (blurry, wrong subject) is answered free, with what photo to take instead.

## Set it up (one time)

1. **Anthropic:** at console.anthropic.com add billing, set a monthly spending limit (for example $50), and create an API key.
2. **Cloudflare Worker:** in Workers & Pages, create a Worker named `velvet-vision` and connect it to the GitHub repo `TheVelvetDesk/thevelvetdesk.github.io`.
   - Production branch: `main`. Root directory: `velvet-vision`
   - Build command: leave empty. Deploy command: `npx wrangler deploy`
3. **Cloudflare KV:** in Storage & Databases > KV, create a namespace named `velvet-vision-scans`. Send back its **ID** (not secret); it goes in `wrangler.toml`.
4. **Stripe links:**
   - $2 one-time Payment Link, product "Photo scan". After payment: **don't show confirmation page**, redirect to `https://thevelvetdesk.org/tools/photo/unlock/?session_id={CHECKOUT_SESSION_ID}`
   - $9.99/month subscription Payment Link, product "Photo tools monthly, 100 scans". Redirect to `https://thevelvetdesk.org/tools/photo/member/?session_id={CHECKOUT_SESSION_ID}`
5. **Stripe restricted key:** Developers > API keys > Create restricted key, with **Read** on Checkout Sessions, Customers and Subscriptions, nothing else.
6. **Secrets** in the Worker (Settings > Variables and Secrets, type **Secret**):
   - `ANTHROPIC_API_KEY`
   - `STRIPE_SECRET_KEY` (the restricted key)
   - `TOKEN_SECRET`: any long random string, 40+ characters
7. **Send back:** the Worker's address (like `https://velvet-vision.<subdomain>.workers.dev`), the KV namespace ID, and both Stripe Payment Links. They go in `projects/the-velvet-desk/public/tools/photo/config.mjs` and `wrangler.toml`.

Check it: open the Worker address. You should see `"scanning":true,"payments":true,"plan":true`.

## Settings

| Name | Kind | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | Secret | Required. |
| `STRIPE_SECRET_KEY` | Secret | Required for payments. Read-only restricted key. |
| `TOKEN_SECRET` | Secret | Required. Seals previews and signs member passes. Changing it voids unpaid previews and member passes. |
| `SCANS` | KV binding | Required for the monthly plan. |
| `MODEL` | Variable | Optional. Model for every tool, e.g. `claude-haiku-5-5` to cut cost. Default `claude-sonnet-5-5`. |
| `SCAN_AMOUNT_CENTS` | Variable | Optional. Smallest checkout that unlocks a scan. Default 200. |
| `PLAN_AMOUNT_CENTS` / `PLAN_PRICE_ID` | Variable | Optional. Which subscription counts as the plan. Default: any $9.99 monthly price. |
| `PLAN_SCANS` | Variable | Optional. Scans per month on the plan. Default 100. |
| `ALLOWED_ORIGINS` | Variable | Optional. Extra sites allowed to call the Worker. |

## Protection

- Only thevelvetdesk.org (and `ALLOWED_ORIGINS`) can call it from a browser.
- Photos over 5 MB are refused; the site shrinks photos before sending.
- Per-IP limits (4 previews a minute, 30 a day; more for members) live in memory, so treat them as a speed bump. The Anthropic monthly spending limit is the hard ceiling.
- The preview never contains the figures, so they can't be read from the page code.
- A Stripe payment unlocks only the scan whose ID it carries.

## Local checks

```bash
cd velvet-vision
npm install
npm test
```
