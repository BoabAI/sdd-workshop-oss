export const BUILD_PROMPT = `Build the app described in the specs folder, using spec-driven development.

Read these first, in order:
1. specs/constitution.md: rules every decision must follow
2. specs/spec.md: what to build and why, with acceptance scenarios
3. specs/plan.md: the technical approach
4. specs/tasks.md: the ordered task list

Before the first task, use the design-taste-frontend skill. This app is a screen people work in, so follow its references/app-screens.md run, not the landing-page run:
- Name the screen's one question and its most frequent job.
- Deal a style with \`node .claude/skills/design-taste-frontend/scripts/draw.mjs --app --kind <kind> --brief "<one line>" --screens <screen> --options 3\`, choose one in a sentence, then deal it with \`--style <id>\`. Adopt its type, palette and house rules in every task.
- Keep this quick: the sandbox has no browser and no internet, so skip assets.mjs, inspect.mjs and scenes.mjs. Use no found photographs. Do not add sample data the spec does not ask for; design the empty state instead.

Use the emil-design-eng skill for interaction details (press feedback, transitions, empty and error states) and the mobile-native skill so the app feels right on a phone. Where they disagree with design-taste-frontend on the look, follow design-taste-frontend.

Then work through specs/tasks.md one task at a time, in order:
- Do the task, keeping the app working after every step. A non-technical audience watches the task list tick off live, so finish tasks one at a time rather than building several at once.
- As soon as the task is finished, edit specs/tasks.md and change that task's "- [ ]" to "- [x]". Do this before starting the next task.

When every task is ticked, run \`node .claude/skills/design-taste-frontend/scripts/lint.mjs src\` and fix every FAIL, then run \`pnpm build\` and fix any errors. Check the acceptance scenarios in specs/spec.md against what you built. End with a two-sentence summary of what was built.`;

export const AGENT_GUIDE = `# Working in this project

- This is a Vite + React + TypeScript + Tailwind CSS v4 app. The dev server is already running on port 3000 with hot reload. Never start, stop or restart it, and never run \`pnpm dev\`.
- Use pnpm for everything. Do not use npm or yarn.
- Do not edit vite.config.ts, tsconfig.json or the scripts in package.json.
- Do not add dependencies unless a task explicitly needs one.
- Put all code under src/. Keep components small and readable.
- All text people see in the app (labels, buttons, messages, empty states) follows ASD-STE100 Simplified Technical English: short sentences, common words, active voice, no contractions. Never use em dashes, en dashes or semicolons in that text.
- Design skills live in .claude/skills: design-taste-frontend (the look: style, type, colour, layout and its house rules), emil-design-eng (interaction polish), mobile-native (phones). design-taste-frontend leads on the look. Most people will open the app on a phone.
- The taste skill writes its working files to .taste-skill/. Leave them there; they are not part of the app.
- Web fonts may be loaded from Google Fonts with a <link> in index.html; that is the only change allowed to index.html.
- The app is watched live inside an embedded preview on someone else's page. Never use autoFocus, call .focus() on load, or scroll the window programmatically: it scrolls the page around the preview.
- The specs/ folder is the source of truth. Do not edit specs/spec.md, specs/plan.md or specs/constitution.md. Only tick boxes in specs/tasks.md.
`;
