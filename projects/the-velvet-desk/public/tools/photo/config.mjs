// Photo tools settings.
// Leave WORKER_URL empty to show the "launching soon" state.
// Leave a Stripe link empty to hide that way to pay.
export const WORKER_URL = '';   // e.g. 'https://velvet-vision.example.workers.dev' (no trailing slash)
export const SCAN_LINK = '';    // Stripe Payment Link, $2 one-time, redirects to /tools/photo/unlock/?session_id={CHECKOUT_SESSION_ID}
export const PLAN_LINK = '';    // Stripe Payment Link, $9.99/month, redirects to /tools/photo/member/?session_id={CHECKOUT_SESSION_ID}
export const SCAN_PRICE = '$2';
export const PLAN_PRICE = '$9.99 a month';
export const PLAN_SCANS = 100;
