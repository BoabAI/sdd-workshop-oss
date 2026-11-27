"use server";

import { CONTACT_EMAIL } from "@/lib/brand";

import { z } from "zod";
import { hasAccess } from "@/lib/access";
import { emailConfigured, sendSpecEmail } from "@/lib/email";
import { leadsConfigured, saveLead } from "@/lib/leads";
import { summariseSpec } from "@/lib/spec-summary";

const DAY_MS = 24 * 60 * 60 * 1000;
const EmailSchema = z.email().max(254);
const SpecSchema = z.string().min(1).max(30000);
const RequestSchema = z.object({ id: z.uuid(), at: z.number().int() });

export type CourseResult =
  | { ok: true; news: "joined" | "closed" | "declined" }
  | { ok: false; error: string; locked?: true };

function requestTime(at: number) {
  const now = Date.now();
  if (Math.abs(now - at) < DAY_MS) return new Date(at);
  return new Date(now - (now % DAY_MS));
}

export async function sendSpec(
  rawEmail: string,
  rawSpec: string,
  wantsNews: boolean,
  rawRequest: { id: string; at: number },
): Promise<CourseResult> {
  if (!(await hasAccess())) {
    return {
      ok: false,
      error: "Enter the workshop code to continue.",
      locked: true,
    };
  }
  const email = EmailSchema.safeParse(rawEmail.trim().toLowerCase());
  if (!email.success) {
    return { ok: false, error: "Write a correct email address." };
  }
  const spec = SpecSchema.safeParse(rawSpec);
  const summary = spec.success ? summariseSpec(spec.data) : null;
  if (!spec.success || !summary?.requirementCount) {
    return { ok: false, error: "The spec is not complete. Write it again." };
  }
  const request = RequestSchema.safeParse(rawRequest);
  if (!request.success) {
    return { ok: false, error: "Reload the page and try again." };
  }
  if (!emailConfigured()) {
    return {
      ok: false,
      error: `Email is not set up yet. Email ${CONTACT_EMAIL}.`,
    };
  }

  try {
    const { error } = await sendSpecEmail(email.data, spec.data, {
      id: request.data.id,
      at: requestTime(request.data.at),
    });
    if (error) {
      console.error("spec email", error.name, error.message);
      if (
        error.name === "daily_quota_exceeded" ||
        error.name === "monthly_quota_exceeded"
      ) {
        return {
          ok: false,
          error:
            "The app cannot send more emails today. Tell the workshop host.",
        };
      }
      return { ok: false, error: "The app did not send the email. Try again." };
    }
  } catch (error) {
    console.error("spec email", error);
    return { ok: false, error: "The app did not send the email. Try again." };
  }

  if (!wantsNews) return { ok: true, news: "declined" };
  if (!leadsConfigured()) return { ok: true, news: "closed" };
  try {
    await saveLead(email.data, summary.appName.slice(0, 120));
    return { ok: true, news: "joined" };
  } catch (error) {
    console.error("course list", error);
    return { ok: true, news: "closed" };
  }
}
