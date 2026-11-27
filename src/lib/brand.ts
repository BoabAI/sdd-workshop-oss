// Branding and contact details, configurable through env vars.
// NEXT_PUBLIC_* values are inlined at build time and safe to use in client components.
export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME ?? "Spec Builder";
export const BRAND_URL = process.env.NEXT_PUBLIC_BRAND_URL ?? "https://example.com";
export const PRIVACY_URL =
  process.env.NEXT_PUBLIC_PRIVACY_URL ?? `${BRAND_URL}/privacy-policy`;
export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contact@example.com";
