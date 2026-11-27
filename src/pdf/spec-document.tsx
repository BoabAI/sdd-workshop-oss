import { BRAND_NAME } from "@/lib/brand";
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  Document,
  Font,
  Image,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { create, type Font as FontFile } from "fontkit";
import { lexer, type Token, type Tokens } from "marked";
import type { ReactNode } from "react";
import { specCounts, summariseSpec } from "@/lib/spec-summary";

const INK = "#061b31";
const MUTED = "#64748d";
const LIGHT = "#8898aa";
const VIOLET = "#7a22ff";
const SUBTLE = "#f6f9fc";
const MARGIN = 48;
const SCENARIO_WORD = /^(Given|When|Then|And|But)$/;
const WEIGHTS = [400, 500, 600] as const;
const LONG_TITLE = 28;
const KEEP_TOGETHER = 600;

const font = (weight: number) =>
  join(process.cwd(), `assets/fonts/Manrope-${weight}.ttf`);

Font.register({
  family: "Manrope",
  fonts: WEIGHTS.map((weight) => ({ src: font(weight), fontWeight: weight })),
});

const FACES = WEIGHTS.map(
  (weight) => create(readFileSync(font(weight))) as FontFile,
);
const drawable = new Map<number, boolean>();

function printable(text: string) {
  let out = "";
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    let ok = drawable.get(code);
    if (ok === undefined) {
      ok =
        /\s/.test(char) ||
        FACES.every((face) => face.hasGlyphForCodePoint(code));
      drawable.set(code, ok);
    }
    if (ok) out += char;
  }
  return out.replace(/[ \t]+$/gm, "");
}
Font.registerHyphenationCallback((word) => [word]);

const LOGO = readFileSync(join(process.cwd(), "assets/email/mark.png"));

const s = StyleSheet.create({
  page: {
    fontFamily: "Manrope",
    fontFeatureSettings: { liga: false, calt: false },
    fontSize: 10.5,
    color: INK,
    paddingTop: 40,
    paddingBottom: 48,
    paddingHorizontal: MARGIN,
  },
  content: { lineHeight: "16pt" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },
  brand: { flexDirection: "row", alignItems: "center" },
  pageNumber: { fontSize: 8.5, color: LIGHT },
  brandName: {
    marginLeft: 8,
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: -0.2,
  },
  title: {
    marginTop: 36,
    fontSize: 44,
    lineHeight: 1.05,
    fontWeight: 600,
    letterSpacing: -1.5,
  },
  titleLong: { fontSize: 30, letterSpacing: -0.9 },
  lede: { marginTop: 14, fontSize: 13, lineHeight: 1.5, maxWidth: 400 },
  field: {
    marginTop: 32,
    marginHorizontal: -MARGIN,
    paddingHorizontal: MARGIN,
    paddingVertical: 32,
    backgroundColor: VIOLET,
    color: "#ffffff",
  },
  statement: { fontSize: 17, lineHeight: 1.45, letterSpacing: -0.2 },
  counts: { marginTop: 18, fontSize: 11, fontWeight: 500 },
  h2: {
    marginTop: 34,
    marginBottom: 12,
    fontSize: 20,
    lineHeight: 1.2,
    fontWeight: 600,
    letterSpacing: -0.4,
  },
  p: { marginBottom: 8 },
  pair: {
    marginBottom: 6,
    padding: 12,
    borderRadius: 6,
    backgroundColor: SUBTLE,
  },
  pairQuestion: { fontWeight: 600 },
  storyHead: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 6,
  },
  storyTitle: {
    fontSize: 14,
    lineHeight: 1.3,
    fontWeight: 600,
    letterSpacing: -0.2,
    maxWidth: 400,
  },
  priority: { fontSize: 10, fontWeight: 600, color: VIOLET },
  label: { marginTop: 4, marginBottom: 6, fontWeight: 600, color: MUTED },
  scenario: {
    marginBottom: 5,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: SUBTLE,
  },
  requirement: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  requirementId: { width: 56, fontWeight: 600, color: VIOLET },
  requirementText: { flex: 1 },
  bullet: { flexDirection: "row", marginBottom: 6 },
  bulletMark: { width: 14, color: VIOLET, fontWeight: 600 },
  bulletText: { flex: 1 },
  strong: { fontWeight: 600 },
  scenarioWord: { fontWeight: 600, color: VIOLET },
});

function inline(tokens: Token[] | undefined): ReactNode[] {
  return (tokens ?? []).map((token, index) => {
    const key = `${token.type}-${index}`;
    switch (token.type) {
      case "strong":
        return (
          <Text
            key={key}
            style={SCENARIO_WORD.test(token.text) ? s.scenarioWord : s.strong}
          >
            {inline((token as Tokens.Strong).tokens)}
          </Text>
        );
      case "em":
      case "link":
      case "del":
        return inline((token as Tokens.Em).tokens);
      case "codespan":
        return (token as Tokens.Codespan).text;
      case "br":
        return "\n";
      case "text":
        return (token as Tokens.Text).tokens
          ? inline((token as Tokens.Text).tokens)
          : decodeEntities(token.text);
      default:
        return "raw" in token ? decodeEntities(token.raw) : "";
    }
  });
}

function keep(text: string) {
  return text.length < KEEP_TOGETHER;
}

function decodeEntities(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function itemTokens(item: Tokens.ListItem) {
  return item.tokens.flatMap((token) =>
    "tokens" in token && token.tokens ? token.tokens : [token],
  );
}

function plainText(tokens: Token[]) {
  return tokens.map((token) => token.raw).join("");
}

function Bullets({ list }: { list: Tokens.List }) {
  return list.items.map((item, index) => (
    <View key={`${index}-${item.raw}`} style={s.bullet} wrap={!keep(item.raw)}>
      <Text style={s.bulletMark}>{list.ordered ? `${index + 1}.` : "•"}</Text>
      <Text style={s.bulletText}>{inline(itemTokens(item))}</Text>
    </View>
  ));
}

function Clarifications({ list }: { list: Tokens.List }) {
  return list.items.map((item) => {
    const [question, answer] = item.text.split(/\s*→\s*/);
    return (
      <View key={item.raw} style={s.pair} wrap={!keep(item.raw)}>
        <Text style={s.pairQuestion}>{question.replace(/^Q:\s*/, "")}</Text>
        {answer && <Text>{answer.replace(/^A:\s*/, "")}</Text>}
      </View>
    );
  });
}

function Requirements({ list }: { list: Tokens.List }) {
  return list.items.map((item, index) => {
    const tokens = itemTokens(item);
    const [first, ...rest] = tokens;
    const id = first?.type === "strong" ? first.text : null;
    const body = id ? rest : tokens;
    return (
      <View
        key={item.raw}
        style={[
          s.requirement,
          index % 2 === 0 ? { backgroundColor: SUBTLE } : {},
        ]}
        wrap={!keep(item.raw)}
      >
        {id && <Text style={s.requirementId}>{id}</Text>}
        <Text style={s.requirementText}>
          {plainText(body).replace(/^:\s*/, "")}
        </Text>
      </View>
    );
  });
}

function Scenarios({ list }: { list: Tokens.List }) {
  return list.items.map((item) => (
    <View key={item.raw} style={s.scenario} wrap={!keep(item.raw)}>
      <Text>{inline(itemTokens(item))}</Text>
    </View>
  ));
}

function StoryTitle({ text }: { text: string }) {
  const match = text.match(/^(?:US\d+:\s*)?(.+?)\s*\(P(\d+)\)\s*$/);
  return (
    <View style={s.storyHead} minPresenceAhead={60}>
      <Text style={s.storyTitle}>{match?.[1] ?? text}</Text>
      {match && <Text style={s.priority}>Priority {match[2]}</Text>}
    </View>
  );
}

function Body({ tokens }: { tokens: Token[] }) {
  let section = "";
  let afterLabel = false;
  return tokens.map((token, index) => {
    const key = `${token.type}-${index}`;
    if (token.type === "heading" && token.depth === 2) {
      section = token.text.toLowerCase();
      afterLabel = false;
      return (
        <Text key={key} style={s.h2} minPresenceAhead={80}>
          {token.text}
        </Text>
      );
    }
    if (token.type === "heading") {
      afterLabel = false;
      return <StoryTitle key={key} text={token.text} />;
    }
    if (token.type === "paragraph") {
      const only = token.tokens?.length === 1 ? token.tokens[0] : null;
      if (only?.type === "strong") {
        afterLabel = true;
        return (
          <Text key={key} style={s.label} minPresenceAhead={40}>
            {only.text}
          </Text>
        );
      }
      return (
        <Text key={key} style={s.p}>
          {inline(token.tokens)}
        </Text>
      );
    }
    if (token.type === "list") {
      const list = token as Tokens.List;
      if (section.startsWith("clarification"))
        return <Clarifications key={key} list={list} />;
      if (section.startsWith("requirement"))
        return <Requirements key={key} list={list} />;
      if (afterLabel) return <Scenarios key={key} list={list} />;
      return <Bullets key={key} list={list} />;
    }
    return null;
  });
}

function sections(markdown: string) {
  const tokens = lexer(markdown).filter(
    (token) => token.type !== "space" && token.type !== "hr",
  );
  const start = tokens.findIndex(
    (token) => token.type === "heading" && token.depth === 1,
  );
  const rest = tokens.slice(start + 1);
  const overviewAt = rest.findIndex(
    (token) =>
      token.type === "heading" &&
      token.depth === 2 &&
      /^overview$/i.test(token.text.trim()),
  );
  if (overviewAt === -1) return { overview: [], body: rest };
  const nextAt = rest.findIndex(
    (token, index) =>
      index > overviewAt && token.type === "heading" && token.depth === 2,
  );
  const end = nextAt === -1 ? rest.length : nextAt;
  return {
    overview: rest.slice(overviewAt + 1, end),
    body: [...rest.slice(0, overviewAt), ...rest.slice(end)],
  };
}

function longDate(date: Date) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Australia/Sydney",
  }).format(date);
}

export function SpecDocument({
  markdown: raw,
  writtenAt,
}: {
  markdown: string;
  writtenAt: Date;
}) {
  const markdown = printable(raw);
  const summary = summariseSpec(markdown);
  const { overview, body } = sections(markdown);
  const counts = specCounts(summary);

  return (
    <Document
      creationDate={writtenAt}
      modificationDate={writtenAt}
      title={`${summary.appName}: Spec`}
      author={BRAND_NAME}
      subject="Spec-driven development workshop"
      creator={BRAND_NAME}
      producer={BRAND_NAME}
      language="en-AU"
    >
      <Page size="A4" style={s.page}>
        <View style={s.header} fixed>
          <View style={s.brand}>
            <Image
              src={{ data: LOGO, format: "png" }}
              style={{ width: 17, height: 22 }}
            />
            <Text style={s.brandName}>{BRAND_NAME}</Text>
          </View>
          <Text
            style={s.pageNumber}
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>

        <View style={s.content}>
          <Text
            style={[
              s.title,
              summary.appName.length > LONG_TITLE ? s.titleLong : {},
            ]}
          >
            {summary.appName}
          </Text>
          <Text style={s.lede}>
            The spec: what the app must do and why, not how. Written at the {BRAND_NAME} spec-driven development workshop on {longDate(writtenAt)}.
          </Text>

          {(overview.length > 0 || counts.length > 0) && (
            <View
              style={s.field}
              wrap={!keep(overview.map((token) => token.raw).join(""))}
            >
              {overview.map((token, index) =>
                token.type === "paragraph" ? (
                  <Text key={`${index}-${token.raw}`} style={s.statement}>
                    {inline(token.tokens)}
                  </Text>
                ) : null,
              )}
              {counts.length > 0 && (
                <Text style={s.counts}>{counts.join("  ·  ")}</Text>
              )}
            </View>
          )}

          <Body tokens={body} />
        </View>
      </Page>
    </Document>
  );
}

export function renderSpecPdf(markdown: string, writtenAt: Date) {
  return renderToBuffer(
    <SpecDocument markdown={markdown} writtenAt={writtenAt} />,
  );
}
