import { BRAND_NAME, BRAND_URL, PRIVACY_URL } from "@/lib/brand";
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "react-email";
import { type SpecSummary, specCounts } from "@/lib/spec-summary";

const INK = "#061b31";
const MUTED = "#64748d";
const VIOLET = "#7a22ff";
const NAVY = "#0d2539";
const SHEET = "#ffffff";
const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const GUTTER = "28px";
const SHEET_REQUIREMENTS = 3;

const USES = [
  {
    lead: "Keep it.",
    text: "Open the PDF on your phone or computer, or print it for your desk.",
  },
  {
    lead: "Build from it.",
    text: "Give it to an AI builder such as Claude Code. It builds the app from the spec.",
  },
  {
    lead: "Change it first.",
    text: "When you want the app to change, change the spec. Then build again.",
  },
];

export type SpecEmailProps = {
  spec: SpecSummary;
  fileName: string;
  logoSrc: string;
  ctaUrl: string;
};

function count(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export function SpecEmail({ spec, fileName, logoSrc, ctaUrl }: SpecEmailProps) {
  const counts = specCounts(spec);

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light only" />
      </Head>
      <Body style={{ margin: 0, backgroundColor: SHEET, fontFamily: FONT }}>
        <Preview>{`Your spec for ${spec.appName} is attached.`}</Preview>
        <Container style={{ maxWidth: 600, margin: "0 auto" }}>
          <Section style={{ padding: `32px ${GUTTER} 0` }}>
            <Row>
              <Column style={{ width: 22, verticalAlign: "middle" }}>
                <Img src={logoSrc} width="22" height="28" alt={BRAND_NAME} />
              </Column>
              <Column style={{ verticalAlign: "middle", paddingLeft: 10 }}>
                <Text
                  style={{
                    margin: 0,
                    fontSize: 17,
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                    color: INK,
                  }}
                >
                  {BRAND_NAME}
                </Text>
              </Column>
            </Row>
          </Section>

          <Section style={{ padding: `48px ${GUTTER} 40px` }}>
            <Heading
              as="h1"
              style={{
                margin: 0,
                fontSize: 42,
                lineHeight: 1.05,
                fontWeight: 600,
                letterSpacing: "-0.035em",
                color: INK,
              }}
            >
              Your spec is attached.
            </Heading>
            <Text
              style={{
                margin: "20px 0 0",
                fontSize: 18,
                lineHeight: 1.5,
                color: INK,
              }}
            >
              It says what {spec.appName} must do, not how. Any AI builder can
              build the same app from it.
            </Text>
          </Section>

          <Section
            style={{
              backgroundColor: VIOLET,
              padding: `28px ${GUTTER} 0`,
            }}
          >
            <Text
              style={{
                margin: 0,
                fontSize: 16,
                lineHeight: 1.4,
                fontWeight: 600,
                color: "#ffffff",
              }}
            >
              {fileName}
            </Text>
            <Text
              style={{
                margin: "2px 0 24px",
                fontSize: 15,
                lineHeight: 1.4,
                color: "#ffffff",
              }}
            >
              {[...counts, "PDF attached"].join(" · ")}
            </Text>

            <Section
              style={{
                backgroundColor: SHEET,
                borderRadius: "6px 6px 0 0",
                padding: "28px 24px 32px",
              }}
            >
              <Text
                style={{
                  margin: 0,
                  fontSize: 22,
                  lineHeight: 1.25,
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  color: INK,
                }}
              >
                {spec.appName}: Spec
              </Text>
              {spec.overview && (
                <>
                  <Text
                    style={{
                      margin: "22px 0 0",
                      fontSize: 16,
                      fontWeight: 600,
                      color: INK,
                    }}
                  >
                    Overview
                  </Text>
                  <Text
                    style={{
                      margin: "6px 0 0",
                      fontSize: 15,
                      lineHeight: 1.6,
                      color: INK,
                    }}
                  >
                    {spec.overview}
                  </Text>
                </>
              )}
              {spec.requirements.length > 0 && (
                <>
                  <Text
                    style={{
                      margin: "22px 0 0",
                      fontSize: 16,
                      fontWeight: 600,
                      color: INK,
                    }}
                  >
                    Requirements
                  </Text>
                  {spec.requirements
                    .slice(0, SHEET_REQUIREMENTS)
                    .map((requirement) => (
                      <Text
                        key={requirement.id}
                        style={{
                          margin: "8px 0 0",
                          fontSize: 15,
                          lineHeight: 1.55,
                          color: INK,
                        }}
                      >
                        <span style={{ fontWeight: 600, color: VIOLET }}>
                          {requirement.id}
                        </span>{" "}
                        {requirement.text}
                      </Text>
                    ))}
                  {spec.requirementCount > SHEET_REQUIREMENTS && (
                    <Text
                      style={{
                        margin: "14px 0 0",
                        fontSize: 15,
                        lineHeight: 1.55,
                        color: MUTED,
                      }}
                    >
                      {count(
                        spec.requirementCount - SHEET_REQUIREMENTS,
                        "more requirement",
                        "more requirements",
                      )}{" "}
                      in the attached file.
                    </Text>
                  )}
                </>
              )}
            </Section>
          </Section>

          <Section style={{ padding: `48px ${GUTTER} 48px` }}>
            <Heading
              as="h2"
              style={{
                margin: 0,
                fontSize: 26,
                lineHeight: 1.15,
                fontWeight: 600,
                letterSpacing: "-0.025em",
                color: INK,
              }}
            >
              What to do with it
            </Heading>
            {USES.map((use) => (
              <Text
                key={use.lead}
                style={{
                  margin: "16px 0 0",
                  fontSize: 17,
                  lineHeight: 1.5,
                  color: INK,
                }}
              >
                <strong style={{ fontWeight: 600 }}>{use.lead}</strong>{" "}
                {use.text}
              </Text>
            ))}
          </Section>

          <Section
            style={{ backgroundColor: NAVY, padding: `44px ${GUTTER} 48px` }}
          >
            <Heading
              as="h2"
              style={{
                margin: 0,
                fontSize: 26,
                lineHeight: 1.15,
                fontWeight: 600,
                letterSpacing: "-0.025em",
                color: "#ffffff",
              }}
            >
              Take it from MVP to production
            </Heading>
            <Text
              style={{
                margin: "14px 0 28px",
                fontSize: 17,
                lineHeight: 1.5,
                color: "rgba(255, 255, 250, 0.78)",
              }}
            >
              Your app works today. The {BRAND_NAME} course shows you how to make it
              ready for real users.
            </Text>
            <Button
              href={ctaUrl}
              style={{
                boxSizing: "border-box",
                backgroundColor: VIOLET,
                color: "#ffffff",
                fontSize: 16,
                fontWeight: 600,
                textDecoration: "none",
                borderRadius: 999,
                padding: "15px 26px",
              }}
            >
              See the course
            </Button>
          </Section>

          <Section style={{ padding: `32px ${GUTTER} 40px` }}>
            <Text
              style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: MUTED }}
            >
              You asked for this email at the {BRAND_NAME} spec-driven development
              workshop.{" "}
              <Link
                href={BRAND_URL}
                style={{ color: MUTED, textDecoration: "underline" }}
              >
                {BRAND_URL.replace(/^https?:\/\/(www\.)?/, "")}
              </Link>
              {" · "}
              <Link
                href={PRIVACY_URL}
                style={{ color: MUTED, textDecoration: "underline" }}
              >
                Privacy policy
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
