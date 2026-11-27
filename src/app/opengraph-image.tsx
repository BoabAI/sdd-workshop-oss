import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND_NAME } from "@/lib/brand";

export const alt =
  `${BRAND_NAME} spec-driven builder. Describe an app in plain English and see the app as the builder makes it.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#061b31";
const MUTED = "#64748d";
const VIOLET = "#7a22ff";
const BORDER = "#e5edf5";
const STEPS = ["Describe", "Questions", "Spec", "Plan", "Build"];

export default async function Image() {
  const [medium, semibold, logo] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Manrope-500.ttf")),
    readFile(join(process.cwd(), "assets/fonts/Manrope-600.ttf")),
    readFile(join(process.cwd(), "public/brand/logo.svg")),
  ]);
  const logoSrc = `data:image/svg+xml;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#ffffff",
        fontFamily: "Manrope",
        color: NAVY,
      }}
    >
      <div style={{ height: 10, background: VIOLET, display: "flex" }} />
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 80px 64px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img src={logoSrc} width={43} height={56} alt="" />
          <span style={{ fontSize: 34, fontWeight: 600, letterSpacing: -0.5 }}>
            {BRAND_NAME}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontSize: 76,
              fontWeight: 500,
              lineHeight: 1.04,
              letterSpacing: -3,
              maxWidth: 940,
            }}
          >
            From plain English to a working app.
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 500,
              lineHeight: 1.4,
              color: MUTED,
              maxWidth: 900,
            }}
          >
            Describe your idea. Answer some questions. Approve the spec. See
            your app as the builder makes it.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {STEPS.map((step, index) => {
            const last = index === STEPS.length - 1;
            return (
              <div
                key={step}
                style={{ display: "flex", alignItems: "center", gap: 14 }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 22px 12px 12px",
                    borderRadius: 40,
                    border: `2px solid ${last ? VIOLET : BORDER}`,
                    background: last ? VIOLET : "#ffffff",
                    color: last ? "#ffffff" : NAVY,
                    fontSize: 24,
                    fontWeight: 600,
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: last ? "#ffffff" : "#f3ebff",
                      color: VIOLET,
                      fontSize: 20,
                    }}
                  >
                    {index + 1}
                  </div>
                  {step}
                </div>
                {!last && (
                  <div
                    style={{
                      width: 22,
                      height: 2,
                      background: BORDER,
                      display: "flex",
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Manrope", data: medium, weight: 500, style: "normal" },
        { name: "Manrope", data: semibold, weight: 600, style: "normal" },
      ],
    },
  );
}
