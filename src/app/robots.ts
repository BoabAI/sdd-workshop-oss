import type { MetadataRoute } from "next";

const LINK_PREVIEW_BOTS = [
  "facebookexternalhit",
  "Facebot",
  "LinkedInBot",
  "Twitterbot",
  "Slackbot-LinkExpanding",
  "Slackbot",
  "WhatsApp",
  "TelegramBot",
  "Discordbot",
  "Applebot",
  "redditbot",
  "SkypeUriPreview",
  "Microsoft Preview",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: LINK_PREVIEW_BOTS, allow: "/" },
      { userAgent: "*", disallow: "/" },
    ],
  };
}
