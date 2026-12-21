#!/usr/bin/env node
/**
 * Audita (e opcionalmente instala) o workflow ".github/workflows/notify-profile.yml"
 * nos seus repositórios públicos ativos para disparar automaticamente a atualização
 * do README de perfil após push na branch padrão.
 *
 * Por padrão roda em modo somente leitura (auditoria / dry-run).
 *
 * Uso:
 *   node scripts/setup-notify-workflows.mjs
 *   GITHUB_TOKEN=ghp_xxx node scripts/setup-notify-workflows.mjs --apply --repos Repo1,Repo2
 */

import { execFileSync } from "node:child_process";
import { IGNORED_REPOS, REQUEST_TIMEOUT_MS, USERNAME } from "./lib/config.mjs";

const WORKFLOW_PATH = ".github/workflows/notify-profile.yml";

function getToken() {
  if (process.env.PROFILE_DISPATCH_TOKEN) return process.env.PROFILE_DISPATCH_TOKEN;
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;

  try {
    return execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function parseArgs(argv) {
  const args = {
    apply: false,
    repos: null,
    includeForks: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--apply") {
      args.apply = true;
    } else if (token === "--repos" && argv[i + 1]) {
      args.repos = new Set(
        argv[i + 1]
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      );
      i += 1;
    } else if (token === "--include-forks") {
      args.includeForks = true;
    } else if (token === "--help" || token === "-h") {
      console.log(`Uso: node scripts/setup-notify-workflows.mjs [opções]

Opções:
  --apply              Cria ${WORKFLOW_PATH} nos repositórios pendentes (sem isso, apenas audita)
  --repos a,b,c        Filtra para repositórios específicos (nomes separados por vírgula)
  --include-forks      Inclui forks na auditoria
  -h, --help           Exibe esta ajuda

Requer GITHUB_TOKEN (ou PROFILE_DISPATCH_TOKEN / gh auth login) para checar secrets e aplicar alterações.`);
      process.exit(0);
    }
  }

  return args;
}

export function buildNotifyWorkflowYaml(defaultBranch = "main", owner = USERNAME) {
  return `name: Notify Profile README

on:
  push:
    branches: [${defaultBranch}]

jobs:
  notify:
    uses: ${owner}/${owner}/.github/workflows/trigger-readme-update.yml@main
    secrets:
      PROFILE_DISPATCH_TOKEN: \${{ secrets.PROFILE_DISPATCH_TOKEN }}
`;
}

async function githubRequest(url, token, options = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": `${USERNAME}-notify-setup`,
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers,
  });
  return res;
}

async function hasNotifyWorkflow(owner, repo, token) {
  const res = await githubRequest(
    `https://api.github.com/repos/${owner}/${repo}/contents/${WORKFLOW_PATH}`,
    token
  );
  if (res.status === 200) return true;
  if (res.status === 404) return false;
  return null;
}

async function hasDispatchSecret(owner, repo, token) {
  if (!token) return null;
  const res = await githubRequest(
    `https://api.github.com/repos/${owner}/${repo}/actions/secrets/PROFILE_DISPATCH_TOKEN`,
    token
  );
  if (res.status === 200) return true;
  if (res.status === 404) return false;
  return null;
}

async function createNotifyWorkflow(owner, repo, defaultBranch, token) {
  const content = Buffer.from(
    buildNotifyWorkflowYaml(defaultBranch, owner),
    "utf8"
  ).toString("base64");

  const res = await githubRequest(
    `https://api.github.com/repos/${owner}/${repo}/contents/${WORKFLOW_PATH}`,
    token,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "ci: add profile README auto-sync workflow",
        content,
        branch: defaultBranch,
      }),
    }
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${body}`);
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const token = getToken();

  if (options.apply && !token) {
    console.error(
      "Erro: --apply exige GITHUB_TOKEN (com escopo repo/workflow) ou `gh auth login`."
    );
    process.exit(1);
  }

  const reposRes = await githubRequest(
    `https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=pushed`,
    token
  );
  if (!reposRes.ok) {
    throw new Error(`Falha ao listar repositórios (HTTP ${reposRes.status}).`);
  }

  const allRepos = await reposRes.json();
  const targetRepos = allRepos.filter((repo) => {
    if (repo.archived || repo.private) return false;
    if (!options.includeForks && repo.fork) return false;
    if (IGNORED_REPOS.has(repo.name.toLowerCase())) return false;
    if (options.repos && !options.repos.has(repo.name.toLowerCase())) {
      return false;
    }
    return true;
  });

  console.log(
    `Auditando ${targetRepos.length} repositórios ativos de ${USERNAME}${
      options.apply ? " (modo --apply)" : " (modo dry-run)"
    }...\n`
  );

  const summary = { configured: 0, missing: 0, installed: 0, failed: 0 };

  for (const repo of targetRepos) {
    const [hasWf, hasSecret] = await Promise.all([
      hasNotifyWorkflow(USERNAME, repo.name, token),
      hasDispatchSecret(USERNAME, repo.name, token),
    ]);

    const wfIcon = hasWf === true ? "✅" : hasWf === false ? "❌" : "❓";
    const secIcon =
      hasSecret === true ? "🔑 OK" : hasSecret === false ? "⚠️ sem secret" : "—";

    if (hasWf) {
      summary.configured += 1;
      console.log(`  ${wfIcon} ${repo.name.padEnd(36)} workflow OK  | secret: ${secIcon}`);
      continue;
    }

    summary.missing += 1;
    if (!options.apply) {
      console.log(
        `  ${wfIcon} ${repo.name.padEnd(36)} pendente     | secret: ${secIcon}`
      );
      continue;
    }

    try {
      await createNotifyWorkflow(
        USERNAME,
        repo.name,
        repo.default_branch || "main",
        token
      );
      summary.installed += 1;
      console.log(
        `  🚀 ${repo.name.padEnd(36)} instalado!   | secret: ${secIcon}`
      );
    } catch (err) {
      summary.failed += 1;
      console.error(
        `  💥 ${repo.name.padEnd(36)} erro: ${err.message}`
      );
    }
  }

  console.log(
    `\nResumo: ${summary.configured} configurados, ${summary.missing} pendentes${
      options.apply
        ? `, ${summary.installed} instalados, ${summary.failed} falhas`
        : ""
    }.`
  );

  if (!options.apply && summary.missing > 0) {
    console.log(
      `\nDica: rode com --apply --repos NomeDoRepo para instalar o workflow automaticamente.`
    );
  }
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith("setup-notify-workflows.mjs")
) {
  main().catch((err) => {
    console.error("Erro:", err.message);
    process.exit(1);
  });
}
