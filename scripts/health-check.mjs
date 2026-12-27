#!/usr/bin/env node
/**
 * Monitora links externos, deploys dos projetos em destaque e integridade dos SVGs.
 * Quando executado no GitHub Actions, abre/atualiza uma única Issue em caso de falha
 * e a fecha automaticamente quando tudo voltar ao normal.
 *
 * Uso:
 *   node scripts/health-check.mjs --dry-run
 *   GITHUB_TOKEN=xxx GITHUB_REPOSITORY=rafaelmm16/rafaelmm16 node scripts/health-check.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { REQUEST_TIMEOUT_MS, TOKEN, USERNAME } from "./lib/config.mjs";
import { formatDateTimeBR } from "./lib/format.mjs";
import { checkDeployStatus } from "./lib/github.mjs";
import { runValidation } from "./validate-profile.mjs";

export const MONITOR_ISSUE_TITLE = "[Monitor] Links ou deploys com falha";

function parseArgs(argv) {
  return {
    dryRun: argv.includes("--dry-run"),
  };
}

export function buildHealthIssueBody({
  errors = [],
  warnings = [],
  offlineDeploys = [],
  checkedAssets = 0,
  checkedLinks = 0,
  checkedAt = formatDateTimeBR(new Date()),
}) {
  const lines = [
    `⚠️ O monitoramento automático detectou falhas no perfil em **${checkedAt}**.`,
    "",
    `- Assets SVG verificados: **${checkedAssets}**`,
    `- Links externos testados: **${checkedLinks}**`,
    "",
  ];

  if (offlineDeploys.length > 0) {
    lines.push("### 🌐 Deploys fora do ar");
    for (const deploy of offlineDeploys) {
      lines.push(`- **${deploy.title}**: ${deploy.url}`);
    }
    lines.push("");
  }

  if (errors.length > 0) {
    lines.push("### ❌ Erros de integridade");
    for (const err of errors) {
      lines.push(`- ${err}`);
    }
    lines.push("");
  }

  if (warnings.length > 0) {
    lines.push("### ⚠️ Avisos / Links inacessíveis");
    for (const warn of warnings) {
      lines.push(`- ${warn}`);
    }
    lines.push("");
  }

  lines.push(
    "_Esta Issue será fechada automaticamente assim que todos os links e deploys voltarem a responder._"
  );

  return lines.join("\n");
}

export function buildRecoveryComment(checkedAt = formatDateTimeBR(new Date())) {
  return `✅ Todos os links, SVGs e deploys voltaram a responder normalmente na verificação de **${checkedAt}**. Fechando esta Issue automaticamente.`;
}

async function githubIssuesFetch(repoFullName, endpoint, options = {}) {
  const res = await fetch(
    `https://api.github.com/repos/${repoFullName}${endpoint}`,
    {
      ...options,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${TOKEN}`,
        "User-Agent": `${USERNAME}-health-monitor`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `GitHub Issues API retornou HTTP ${res.status} em ${endpoint}: ${text}`
    );
  }

  return res.json();
}

async function checkFeaturedDeploys(rootDir) {
  const dataPath = path.join(rootDir, "data", "profile-data.json");
  if (!fs.existsSync(dataPath)) return [];

  try {
    const parsed = JSON.parse(fs.readFileSync(dataPath, "utf8"));
    const projects = Array.isArray(parsed?.featuredProjects)
      ? parsed.featuredProjects
      : [];
    const targets = projects.filter(
      (p) => p?.homepage && /^https?:\/\//i.test(p.homepage)
    );

    const results = await Promise.all(
      targets.map(async (project) => ({
        title: project.title || project.name,
        url: project.homepage,
        status: await checkDeployStatus(project.homepage),
      }))
    );

    return results.filter((r) => r.status === "offline");
  } catch (err) {
    console.warn("Aviso: falha ao ler deploys de profile-data.json:", err.message);
    return [];
  }
}

async function syncMonitorIssue({
  repoFullName,
  hasProblems,
  issueBody,
  checkedAt,
}) {
  const openIssues = await githubIssuesFetch(
    repoFullName,
    "/issues?state=open&per_page=30"
  );

  const existing = (openIssues || []).find(
    (issue) => !issue.pull_request && issue.title === MONITOR_ISSUE_TITLE
  );

  if (hasProblems) {
    if (existing) {
      await githubIssuesFetch(repoFullName, `/issues/${existing.number}`, {
        method: "PATCH",
        body: JSON.stringify({ body: issueBody }),
      });
      await githubIssuesFetch(
        repoFullName,
        `/issues/${existing.number}/comments`,
        {
          method: "POST",
          body: JSON.stringify({
            body: `🔄 Nova verificação em **${checkedAt}**: problemas ainda presentes (detalhes atualizados na descrição da Issue).`,
          }),
        }
      );
      console.log(`Issue #${existing.number} atualizada com novas falhas.`);
    } else {
      const created = await githubIssuesFetch(repoFullName, "/issues", {
        method: "POST",
        body: JSON.stringify({
          title: MONITOR_ISSUE_TITLE,
          body: issueBody,
        }),
      });
      console.log(`Issue de alerta #${created.number} aberta automaticamente.`);
    }
  } else if (existing) {
    await githubIssuesFetch(
      repoFullName,
      `/issues/${existing.number}/comments`,
      {
        method: "POST",
        body: JSON.stringify({ body: buildRecoveryComment(checkedAt) }),
      }
    );
    await githubIssuesFetch(repoFullName, `/issues/${existing.number}`, {
      method: "PATCH",
      body: JSON.stringify({ state: "closed", state_reason: "completed" }),
    });
    console.log(`Issue #${existing.number} fechada automaticamente após recuperação.`);
  }
}

async function main() {
  const { dryRun } = parseArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const checkedAt = formatDateTimeBR(new Date());

  const [validation, offlineDeploys] = await Promise.all([
    runValidation(rootDir, { checkLinks: true }),
    checkFeaturedDeploys(rootDir),
  ]);

  const hasProblems =
    validation.errors.length > 0 ||
    validation.warnings.length > 0 ||
    offlineDeploys.length > 0;

  const summaryLines = [
    "## 🩺 Health Check do Perfil",
    "",
    `- **Data:** ${checkedAt}`,
    `- **Assets SVG verificados:** ${validation.checkedAssets}`,
    `- **Links externos testados:** ${validation.checkedLinks}`,
    `- **Deploys offline:** ${offlineDeploys.length}`,
    `- **Status:** ${hasProblems ? "⚠️ Problemas encontrados" : "✅ Tudo saudável"}`,
    "",
  ];

  const issueBody = hasProblems
    ? buildHealthIssueBody({
        errors: validation.errors,
        warnings: validation.warnings,
        offlineDeploys,
        checkedAssets: validation.checkedAssets,
        checkedLinks: validation.checkedLinks,
        checkedAt,
      })
    : "";

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `${summaryLines.join("\n")}${hasProblems ? `\n${issueBody}\n` : ""}`,
      "utf8"
    );
  }

  console.log(summaryLines.join("\n"));
  if (hasProblems) {
    console.warn(issueBody);
  }

  const repoFullName =
    process.env.GITHUB_REPOSITORY || `${USERNAME}/${USERNAME}`;
  if (!dryRun && TOKEN && repoFullName) {
    await syncMonitorIssue({
      repoFullName,
      hasProblems,
      issueBody,
      checkedAt,
    });
  } else if (dryRun) {
    console.log("Modo --dry-run ativo: nenhuma Issue foi criada ou alterada.");
  }
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith("health-check.mjs")
) {
  main().catch((err) => {
    console.error("Erro no monitoramento de saúde do perfil:", err);
    process.exit(1);
  });
}
