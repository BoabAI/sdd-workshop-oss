import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { APIError, Sandbox } from "@vercel/sandbox";
import { AGENT_GUIDE, BUILD_PROMPT } from "./prompts/build";
import { CONSTITUTION } from "./prompts/constitution";

const TEMPLATE_DIR = path.join(process.cwd(), "template");
const PORT = 3000;
const SEPARATOR = "@@SDD-SEPARATOR@@";
const MAX_LOG_CHUNK = 256 * 1024;
const APP_TAG = { app: "sdd-workshop" };
const MAX_ACTIVE_BUILDS = Number(process.env.MAX_ACTIVE_BUILDS ?? 40);
const STALE_CLAIM_SECONDS = 90;
const MAX_BUILD_USD = 5;

export class BuildCapacityError extends Error {}
export class BuildStartingError extends Error {}

async function activeBuilds() {
  let count = 0;
  for await (const sandbox of await Sandbox.list({ tags: APP_TAG })) {
    if (sandbox.status === "running" || sandbox.status === "pending") count++;
  }
  return count;
}

async function existing(name: string) {
  try {
    return await Sandbox.get({ name, resume: false });
  } catch (error) {
    if (isStatus(error, 404)) return null;
    throw error;
  }
}

const RUN_SCRIPT = `#!/bin/bash
cd "$(dirname "$0")/app" || exit 1
echo installing > ../state
if ! pnpm install --reporter=silent > ../install.log 2>&1; then
  echo failed > ../state
  exit 1
fi
touch ../installed
echo building > ../state
claude -p "$(cat ../prompt.md)" --model claude-opus-5-5 --max-budget-usd ${MAX_BUILD_USD} --output-format stream-json --verbose --dangerously-skip-permissions > ../agent.jsonl 2> ../agent.err
if [ $? -eq 0 ]; then echo done > ../state; else echo failed > ../state; fi
`;

const DEV_SCRIPT = `#!/bin/bash
cd "$(dirname "$0")/app" || exit 1
until [ -f ../installed ]; do sleep 0.5; done
exec pnpm dev
`;

async function templateFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? templateFiles(full) : [full];
    }),
  );
  return nested.flat();
}

export type BuildDocs = { spec: string; plan: string; tasks: string };

function isStatus(error: unknown, status: number) {
  return error instanceof APIError && error.response.status === status;
}

async function createOrReuse(name: string, key: string) {
  const found = await existing(name);
  if (found) return found;
  if ((await activeBuilds()) >= MAX_ACTIVE_BUILDS) {
    throw new BuildCapacityError();
  }
  try {
    return await createSandbox(name, key);
  } catch (error) {
    if (!isStatus(error, 400)) throw error;
    return await Sandbox.get({ name, resume: false });
  }
}

const CLAIM_SCRIPT = `cd "$1" || exit 1
if mkdir launch.lock 2>/dev/null; then echo claimed; exit 0; fi
if [ -f state ]; then echo started; exit 0; fi
if [ $(( $(date +%s) - $(stat -c %Y launch.lock) )) -gt ${STALE_CLAIM_SECONDS} ] && rmdir launch.lock 2>/dev/null && mkdir launch.lock 2>/dev/null; then echo claimed; exit 0; fi
echo pending
`;

async function claimLaunch(sandbox: Sandbox) {
  const check = await sandbox.runCommand("bash", [
    "-c",
    CLAIM_SCRIPT,
    "claim",
    sandbox.cwd,
  ]);
  const outcome = (await check.stdout()).trim();
  if (outcome === "pending") throw new BuildStartingError();
  return outcome === "claimed";
}

async function releaseLaunch(sandbox: Sandbox) {
  await sandbox
    .runCommand("rmdir", [`${sandbox.cwd}/launch.lock`])
    .catch(() => {});
}

export async function startBuild(id: string, docs: BuildDocs) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY is not set");

  const sandbox = await createOrReuse(`build-${id}`, key);
  if (!(await claimLaunch(sandbox))) return sandbox.name;
  try {
    await launch(sandbox, docs);
  } catch (error) {
    await releaseLaunch(sandbox);
    throw error;
  }
  return sandbox.name;
}

function createSandbox(name: string, key: string) {
  return Sandbox.create({
    name,
    tags: APP_TAG,
    region: "syd1",
    resources: { vcpus: 2 },
    ports: [PORT],
    timeout: 45 * 60 * 1000,
    persistent: false,
    networkPolicy: {
      allow: {
        "api.anthropic.com": [
          { transform: [{ headers: { "x-api-key": key } }] },
        ],
        "registry.npmjs.org": [],
      },
    },
    env: {
      ANTHROPIC_API_KEY: "sk-ant-brokered-by-sandbox-firewall",
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
      DISABLE_AUTOUPDATER: "1",
    },
  });
}

async function launch(sandbox: Sandbox, docs: BuildDocs) {
  const root = sandbox.cwd;
  const app = `${root}/app`;
  const template = await Promise.all(
    (await templateFiles(TEMPLATE_DIR)).map(async (file) => ({
      path: `${app}/${path.relative(TEMPLATE_DIR, file)}`,
      content: await readFile(file),
    })),
  );
  const text = (filePath: string, content: string, mode?: number) => ({
    path: filePath,
    content: Buffer.from(content),
    mode,
  });

  await sandbox.writeFiles([
    ...template,
    text(`${app}/CLAUDE.md`, AGENT_GUIDE),
    text(`${app}/specs/constitution.md`, CONSTITUTION),
    text(`${app}/specs/spec.md`, docs.spec),
    text(`${app}/specs/plan.md`, docs.plan),
    text(`${app}/specs/tasks.md`, docs.tasks),
    text(`${root}/prompt.md`, BUILD_PROMPT),
    text(`${root}/run.sh`, RUN_SCRIPT, 0o755),
    text(`${root}/dev.sh`, DEV_SCRIPT, 0o755),
  ]);

  await Promise.all([
    sandbox.runCommand({
      cmd: "bash",
      args: [`${root}/run.sh`],
      detached: true,
    }),
    sandbox.runCommand({
      cmd: "bash",
      args: [`${root}/dev.sh`],
      detached: true,
    }),
  ]);
}

export type BuildSnapshot =
  | { running: false }
  | {
      running: true;
      state: string;
      tasks: string;
      previewUrl: string | null;
      log: string;
    };

export async function readBuild(
  name: string,
  offset: number,
): Promise<BuildSnapshot> {
  let sandbox: Sandbox;
  try {
    sandbox = await Sandbox.get({ name, resume: false });
  } catch (error) {
    if (isStatus(error, 404)) return { running: false };
    throw error;
  }
  if (sandbox.status !== "running") return { running: false };

  const script = [
    "cat state 2>/dev/null || echo starting",
    `echo ${SEPARATOR}`,
    "cat app/specs/tasks.md 2>/dev/null",
    `echo ${SEPARATOR}`,
    `curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://localhost:${PORT} 2>/dev/null || true`,
    `echo ${SEPARATOR}`,
    `tail -c +${offset + 1} agent.jsonl 2>/dev/null | head -c ${MAX_LOG_CHUNK}`,
  ].join("\n");
  const result = await sandbox.runCommand("bash", ["-c", script], {
    timeoutMs: 20_000,
  });
  const [state = "", tasks = "", http = "", log = ""] = (
    await result.stdout()
  ).split(`${SEPARATOR}\n`);

  return {
    running: true,
    state: state.trim(),
    tasks,
    previewUrl: http.trim() === "200" ? sandbox.domain(PORT) : null,
    log,
  };
}
