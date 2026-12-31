// The form and the API share one rule, so the form never sends an address the
// API refuses; that refusal would look like a delivery failure to the visitor.
export const CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
