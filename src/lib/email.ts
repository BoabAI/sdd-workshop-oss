import { BRAND_NAME, BRAND_URL } from "@/lib/brand";
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "react-email";
import { Resend } from "resend";
import { SpecEmail } from "@/emails/spec-email";
import { specFileName, summariseSpec } from "@/lib/spec-summary";
import { renderSpecPdf } from "@/pdf/spec-document";

const COURSE_URL = BRAND_URL;
const LOGO_ID = "mark";
const LOGO = readFileSync(join(process.cwd(), "assets/email/mark.png"));
const MIN_PDF_BYTES = 10_000;
const MIN_HTML_BYTES = 4_000;
const SEND_ATTEMPTS = 6;

let client: Resend | null = null;

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}

function sender() {
  const from = process.env.RESEND_FROM_EMAIL?.trim() ?? "";
  return from.includes("<") ? from : `${BRAND_NAME} <${from}>`;
}

function isCompletePdf(pdf: Buffer) {
  return (
    pdf.length >= MIN_PDF_BYTES &&
    pdf.subarray(0, 5).toString("latin1") === "%PDF-" &&
    pdf.subarray(-32).toString("latin1").includes("%%EOF")
  );
}

export type SpecRequest = { id: string; at: Date };

export async function sendSpecEmail(
  to: string,
  markdown: string,
  request: SpecRequest,
) {
  const spec = summariseSpec(markdown);
  const fileName = specFileName(spec.appName);
  const email = SpecEmail({
    spec,
    fileName,
    logoSrc: `cid:${LOGO_ID}`,
    ctaUrl: COURSE_URL,
  });
  const [html, text, pdf] = await Promise.all([
    render(email),
    render(email, { plainText: true }),
    renderSpecPdf(markdown, request.at),
  ]);

  if (!isCompletePdf(pdf)) {
    throw new Error(`Spec PDF failed its checks (${pdf.length} bytes)`);
  }
  if (html.length < MIN_HTML_BYTES || !text.includes(spec.appName)) {
    throw new Error(`Spec email body failed its checks (${html.length} bytes)`);
  }

  client ??= new Resend(process.env.RESEND_API_KEY);
  const resend = client;
  const send = () =>
    resend.emails.send(
      {
        from: sender(),
        to: [to],
        subject: `Your spec for ${spec.appName}`,
        html,
        text,
        attachments: [
          {
            filename: "mark.png",
            content: LOGO,
            contentType: "image/png",
            contentId: LOGO_ID,
          },
          { filename: fileName, content: pdf, contentType: "application/pdf" },
        ],
        tags: [{ name: "category", value: "spec" }],
      },
      { idempotencyKey: `spec-pdf/${request.id}` },
    );

  for (let attempt = 1; ; attempt++) {
    const result = await send();
    const busy =
      result.error?.name === "rate_limit_exceeded" ||
      result.error?.name === "concurrent_idempotent_requests";
    if (!busy || attempt >= SEND_ATTEMPTS) return result;
    const retryAfter = Number(result.headers?.["retry-after"]) || attempt;
    await new Promise((resolve) =>
      setTimeout(resolve, retryAfter * 1000 + Math.random() * 1000),
    );
  }
}
