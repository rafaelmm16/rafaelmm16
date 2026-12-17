#!/usr/bin/env node
/**
 * Dispara imediatamente o workflow "Update Profile README" via repository_dispatch.
 *
 * Uso:
 *   GITHUB_TOKEN=ghp_xxx node scripts/trigger-sync.mjs
 *   ou, se tiver o GitHub CLI (gh) autenticado:
 *   node scripts/trigger-sync.mjs
 */

import { execFileSync } from "node:child_process";

const OWNER = process.env.GITHUB_USERNAME || "rafaelmm16";
const REPO = process.env.GITHUB_PROFILE_REPO || OWNER;
const TOKEN = process.env.PROFILE_DISPATCH_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
const SOURCE = process.argv[2] || "local-cli";

async function dispatchViaFetch() {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/dispatches`;
  const res = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": `${OWNER}-readme-dispatcher`,
    },
    body: JSON.stringify({
      event_type: "update-readme",
      client_payload: { source: SOURCE },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GitHub API retornou ${res.status} ${res.statusText}: ${body}`);
  }
}

function dispatchViaGhCli() {
  execFileSync(
    "gh",
    [
      "api",
      "--method",
      "POST",
      `repos/${OWNER}/${REPO}/dispatches`,
      "-f",
      "event_type=update-readme",
      "-f",
      `client_payload[source]=${SOURCE}`,
    ],
    { stdio: "inherit" }
  );
}

async function main() {
  if (TOKEN) {
    await dispatchViaFetch();
  } else {
    try {
      dispatchViaGhCli();
    } catch {
      console.error(
        "Erro: defina GITHUB_TOKEN (ou PROFILE_DISPATCH_TOKEN) ou autentique-se com `gh auth login`."
      );
      process.exit(1);
    }
  }

  console.log(
    `Evento "update-readme" enviado com sucesso para ${OWNER}/${REPO} (source: ${SOURCE}).`
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
