// =============================================================
// T-REX Car Wash — site config
//
// Edit this file on deploy to point the contact form at the live
// AB Gateway "Web Service" lead intake endpoint.
// =============================================================
window.TRX_CONFIG = {
  // Full URL of the Gateway lead intake API (no trailing slash on the base).
  // Set this once you know the Gateway host.
  // Example: "https://gateway.abgroup.co.th/api/web-service/leads"
  LEADS_ENDPOINT: "https://gateway.abgroup.co.th/api/web-service/leads",

  // Identifier that matches the row in `ws_sites.domain` on Gateway.
  // Must be lowercase, no protocol, no www.
  SITE: "trxcarwash.com",

  // Fallback mailbox the form falls back to via mailto: when the API
  // is unreachable or returns a non-2xx response.
  FALLBACK_EMAIL: "trx@abgroup.co.th"
};
