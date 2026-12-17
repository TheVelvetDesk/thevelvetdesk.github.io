# velvet-vision

The Cloudflare Worker behind The Velvet Desk photo tools (resale check, dish cost, fridge scan, car damage, home fix, plant doctor, outfit finder, label reader).

The site sends a resized photo and the tool name. The Worker adds the Anthropic API key, asks the model for a structured answer, and sends JSON back. Photos are not stored.

## How paying works

- Every scan gives a free **preview**: what the photo shows (for example "Pyrex mixing bowl set, good condition") with the prices and tips blurred. The preview costs the visitor nothing.
- **$2 unlocks that scan.** The site sends the visitor to a Stripe Payment Link with the scan's ID attached. Stripe sends them back, and the Worker checks with Stripe that the checkout was paid, was at least $2, and belongs to that scan before it opens the result. The full result travels with the visitor's browser in sealed (encrypted) form, so the Worker keeps no database for single scans.
- **$9.99 a month for 100 scans.** Members get full results right away. Scans are counted per member per billing month in Cloudflare KV. Only a completed Stripe checkout gives a member pass, never an email address alone. Each member scan checks with Stripe that the plan is still active. After subscribing, the member page shows a private member link for using the plan on another device; anyone who loses it emails support with their Stripe receipt.
- A photo the tool can't use (blurry, wrong subject) is answered free, with what photo to take instead.

## Set it up

Already done: the Worker `velvet-vision` exists, the `SCANS` KV namespace is bound, `TOKEN_SECRET` and `ANTHROPIC_API_KEY` are set, and both Stripe Payment Links exist. The KV ID, account ID and plan price ID are in `wrangler.toml`.

Still to do, without recreating anything that exists:

1. **Deploy access for GitHub:** in Cloudflare, My Profile > API Tokens > Create Token, template **Edit Cloudflare Workers**, account: the Velvet Desk account. Copy the token and add it in GitHub at `TheVelvetDesk/thevelvetdesk.github.io` > Settings > Secrets and variables > Actions > New repository secret, named `CLOUDFLARE_API_TOKEN`. Then run the **Deploy the velvet-vision Worker** workflow from the Actions tab (Run workflow). Every later change to this folder deploys by itself.
   - Not with Cloudflare's own "connect to GitHub" builds as well, or two systems would deploy the same Worker.
2. **Stripe restricted key:** Developers > API keys > Create restricted key, named `velvet-vision`, with **Read** on **Checkout Sessions** and **Subscriptions**, everything else None. Add it to the Worker in Cloudflare (Workers & Pages > velvet-vision > Settings > Variables and Secrets > Add, type **Secret**) as `STRIPE_SECRET_KEY`.
3. **Stripe redirects:** on each Payment Link, After payment > don't show confirmation page, redirect to:
   - $2 link: `https://thevelvetdesk.org/tools/photo/unlock/?session_id={CHECKOUT_SESSION_ID}`
   - $9.99/month link: `https://thevelvetdesk.org/tools/photo/member/?session_id={CHECKOUT_SESSION_ID}`
4. **Anthropic billing:** credits in place, with a monthly spending limit.

Check it: open the Worker address. You should see `"scanning":true,"payments":true,"plan":true`, not Hello World.

Then test before launch: open any photo tool with `#test-on` at the end of its address. That browser can scan while everyone else still sees "launching soon". When scanning, a $2 unlock and the monthly plan all work, set `LIVE = true` in `projects/the-velvet-desk/public/tools/photo/config.mjs`.

## Settings

| Name | Kind | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | Secret | Required. |
| `STRIPE_SECRET_KEY` | Secret | Required for payments. Restricted key with Read on Checkout Sessions and Subscriptions. |
| `TOKEN_SECRET` | Secret | Required. Seals previews and signs member passes. Changing it voids unpaid previews and member links. |
| `SCANS` | KV binding | Required for the monthly plan. |
| `MODEL` | Variable | Optional. Model for every tool, e.g. `claude-haiku-5-5` to cut cost. Default `claude-sonnet-5-5`. |
| `SCAN_AMOUNT_CENTS` | Variable | Optional. Smallest checkout that unlocks a scan. Default 200. |
| `PLAN_PRICE_ID` | Variable | Set in `wrangler.toml`. Only this Stripe price counts as the monthly plan. |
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
