// Photo tools settings.
// LIVE = false keeps every visitor on the "launching soon" state. A browser opened with
// #test-on on any photo tool can still scan, for testing before launch (#test-off to leave).
// Set LIVE = true only after a full test of scanning and both payments.
export const LIVE = false;
export const WORKER_URL = 'https://velvet-vision.bob-haddad-33.workers.dev';   // no trailing slash
export const SCAN_LINK = 'https://buy.stripe.com/cNibIVaPDfor6VLem51ZS0f';    // $2 one-time, redirects to /tools/photo/unlock/?session_id={CHECKOUT_SESSION_ID}
export const PLAN_LINK = 'https://buy.stripe.com/8x214h5vja473Jzem51ZS0g';    // $9.99/month, redirects to /tools/photo/member/?session_id={CHECKOUT_SESSION_ID}
export const SCAN_PRICE = '$2';
export const PLAN_PRICE = '$9.99 a month';
export const PLAN_SCANS = 100;
