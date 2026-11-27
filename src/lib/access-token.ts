import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE = "sdd_access";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

function sameText(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function settings() {
  const code = process.env.WORKSHOP_CODE?.trim();
  const secret = process.env.ACCESS_SECRET;
  if (!code || !secret) return null;
  return { code, secret };
}

function sign(secret: string, code: string, expires: number) {
  return createHmac("sha256", secret)
    .update(`${code}.${expires}`)
    .digest("base64url");
}

export function codeMatches(input: string) {
  const config = settings();
  return config !== null && sameText(input, config.code);
}

export function issueToken(now = Date.now()) {
  const config = settings();
  if (!config) return null;
  const expires = now + MAX_AGE_MS;
  return {
    value: `${expires}.${sign(config.secret, config.code, expires)}`,
    expires: new Date(expires),
  };
}

export function validToken(token: string | undefined, now = Date.now()) {
  const config = settings();
  if (!config || !token) return false;
  const [rawExpires, signature] = token.split(".");
  const expires = Number(rawExpires);
  if (!Number.isSafeInteger(expires) || !signature || now >= expires) {
    return false;
  }
  return sameText(signature, sign(config.secret, config.code, expires));
}
