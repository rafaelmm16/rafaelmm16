#!/usr/bin/env node
/**
 * Sincroniza continuamente descrições (em português) e tags (topics) de todos os
 * repositórios próprios da conta no GitHub usando análise estática (sem IA).
 *
 * Por padrão roda em modo somente leitura (dry-run). Passe --apply para gravar no GitHub.
 *
 * Uso:
 *   node scripts/sync-repo-metadata.mjs
 *   node scripts/sync-repo-metadata.mjs --apply
 *   node scripts/sync-repo-metadata.mjs --apply --force --repos InfraDesk,Florescer
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { REQUEST_TIMEOUT_MS, USERNAME, writeFileIfChanged } from "./lib/config.mjs";
import {
  COMMON_SUBPROJECT_DIRS,
  DEFAULT_MAX_TOPICS,
  buildStepSummaryMarkdown,
  computeRepoMetadataPlan,
  shouldInspectRepo,
} from "./lib/repo-metadata.mjs";

const DEFAULT_CONFIG_PATH = path.resolve(
  process.cwd(),
  "data",
  "repo-metadata-config.json"
);
const DEFAULT_STATE_PATH = path.resolve(
  process.cwd(),
  "data",
  "repo-metadata-state.json"
);

const MANIFEST_FILENAMES = new Set([
  "package.json",
  "requirements.txt",
  "pyproject.toml",
  "go.mod",
  "cargo.toml",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
]);

function getToken() {
  if (process.env.REPO_METADATA_TOKEN) return process.env.REPO_METADATA_TOKEN.trim();
  if (process.env.PROFILE_TOKEN) return process.env.PROFILE_TOKEN.trim();
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN.trim();

  try {
    return execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

export function parseArgs(argv) {
  const args = {
    apply: false,
    force: false,
    overwriteDescriptions: false,
    preferCurated: false,
    publicOnly: false,
    includeForks: null,
    includeArchived: null,
    repos: null,
    configPath: DEFAULT_CONFIG_PATH,
    statePath: DEFAULT_STATE_PATH,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--apply") {
      args.apply = true;
    } else if (token === "--force") {
      args.force = true;
    } else if (token === "--overwrite-descriptions") {
      args.overwriteDescriptions = true;
    } else if (token === "--prefer-curated") {
      args.preferCurated = true;
    } else if (token === "--public-only") {
      args.publicOnly = true;
    } else if (token === "--include-forks") {
      args.includeForks = true;
    } else if (token === "--include-archived") {
      args.includeArchived = true;
    } else if (token === "--repos" && argv[i + 1]) {
      args.repos = new Set(
        argv[i + 1]
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      );
      i += 1;
    } else if (token === "--config" && argv[i + 1]) {
      args.configPath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (token === "--state" && argv[i + 1]) {
      args.statePath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (token === "--help" || token === "-h") {
      console.log(`Uso: node scripts/sync-repo-metadata.mjs [opções]

Opções:
  --apply                    Aplica as alterações de descrição e tags no GitHub e atualiza o estado
  --force                    Reanalisa todos os repositórios mesmo sem novos commits
  --overwrite-descriptions   Permite atualizar descrições manuais existentes com a versão gerada
  --prefer-curated           Prioriza descrições de CURATED_PROJECTS (scripts/lib/config.mjs)
  --public-only              Processa apenas repositórios públicos
  --repos a,b,c              Filtra para repositórios específicos (separados por vírgula)
  --config <caminho>         Caminho para arquivo JSON de configuração
  --state <caminho>          Caminho para arquivo JSON de estado da sincronização
  -h, --help                 Exibe esta ajuda

Variáveis de ambiente:
  REPO_METADATA_TOKEN / PROFILE_TOKEN / GITHUB_TOKEN   Token do GitHub (PAT para editar todos os repos)
  GITHUB_USERNAME                                      Usuário alvo (padrão: ${USERNAME})`);
      process.exit(0);
    }
  }

  return args;
}

function readJsonFile(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    console.warn(`Aviso: falha ao ler ${filePath} (${err.message}); usando padrão.`);
    return fallback;
  }
}

function normalizeConfig(raw = {}) {
  return {
    includePrivate: raw.includePrivate !== false,
    ignoreForks: raw.ignoreForks !== false,
    ignoreArchived: raw.ignoreArchived !== false,
    maxTopics: Number(raw.maxTopics) || DEFAULT_MAX_TOPICS,
    ignoredRepos: Array.isArray(raw.ignoredRepos)
      ? raw.ignoredRepos.map((r) => String(r).toLowerCase())
      : [],
    ignoredTopics: Array.isArray(raw.ignoredTopics) ? raw.ignoredTopics : [],
    extraRepos: Array.isArray(raw.extraRepos) ? raw.extraRepos : [],
    overrides: raw.overrides && typeof raw.overrides === "object" ? raw.overrides : {},
  };
}

async function githubRequest(url, token, options = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": `${USERNAME}-repo-metadata-sync`,
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers,
  });
}

async function fetchPaginatedRepos(baseUrl, token) {
  const repos = [];
  let page = 1;

  while (page <= 20) {
    const separator = baseUrl.includes("?") ? "&" : "?";
    const res = await githubRequest(
      `${baseUrl}${separator}per_page=100&page=${page}`,
      token
    );
    if (!res.ok) {
      return { ok: false, status: res.status, repos: [] };
    }
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
    page += 1;
  }

  return { ok: true, status: 200, repos };
}

async function fetchAllOwnedRepos(username, token, includePrivate) {
  // Tenta /user/repos para incluir repositórios privados quando autenticado com PAT do dono
  if (token && includePrivate) {
    const authed = await fetchPaginatedRepos(
      "https://api.github.com/user/repos?affiliation=owner&sort=pushed",
      token
    );
    if (authed.ok) {
      const ownerLower = username.toLowerCase();
      const owned = authed.repos.filter(
        (r) => (r.owner?.login || "").toLowerCase() === ownerLower
      );
      if (owned.length > 0) {
        return { repos: owned, includesPrivate: true };
      }
    } else if (authed.status === 401 || authed.status === 403) {
      console.warn(
        `Aviso: o token atual não permite listar repositórios privados via /user/repos (HTTP ${authed.status}). Usando listagem pública de ${username}.`
      );
    }
  }

  const publicResult = await fetchPaginatedRepos(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?type=owner&sort=pushed`,
    token
  );
  if (!publicResult.ok) {
    throw new Error(
      `Falha ao listar repositórios de ${username} (HTTP ${publicResult.status}).`
    );
  }

  return { repos: publicResult.repos, includesPrivate: false };
}

async function fetchExtraReposByFullName(fullNames, token) {
  const results = [];
  for (const fullName of fullNames || []) {
    if (!fullName || !String(fullName).includes("/")) continue;
    try {
      const res = await githubRequest(
        `https://api.github.com/repos/${fullName}`,
        token
      );
      if (res.ok) {
        results.push(await res.json());
      } else {
        console.warn(`Aviso: não foi possível ler ${fullName} (HTTP ${res.status}).`);
      }
    } catch (err) {
      console.warn(`Aviso: falha ao consultar ${fullName}: ${err.message}`);
    }
  }
  return results;
}

async function fetchFileText(owner, repoName, filePath, token) {
  try {
    const res = await githubRequest(
      `https://api.github.com/repos/${owner}/${repoName}/contents/${filePath}`,
      token
    );
    if (!res.ok) return "";
    const data = await res.json();
    if (data?.encoding === "base64" && typeof data.content === "string") {
      return Buffer.from(data.content, "base64").toString("utf8");
    }
    return "";
  } catch {
    return "";
  }
}

async function fetchReadmeText(owner, repoName, token) {
  try {
    const res = await githubRequest(
      `https://api.github.com/repos/${owner}/${repoName}/readme`,
      token
    );
    if (!res.ok) return "";
    const data = await res.json();
    if (data?.encoding === "base64" && typeof data.content === "string") {
      return Buffer.from(data.content, "base64").toString("utf8");
    }
    return "";
  } catch {
    return "";
  }
}

async function fetchDirEntries(owner, repoName, dirPath, token) {
  const endpoint = dirPath
    ? `https://api.github.com/repos/${owner}/${repoName}/contents/${dirPath}`
    : `https://api.github.com/repos/${owner}/${repoName}/contents`;
  try {
    const res = await githubRequest(endpoint, token);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function collectRepoSignals(repo, token) {
  const owner = repo.owner?.login || USERNAME;
  const repoName = repo.name;

  const [languages, rootEntries, readmeContent, workflowEntries] =
    await Promise.all([
      (async () => {
        try {
          const res = await githubRequest(
            `https://api.github.com/repos/${owner}/${repoName}/languages`,
            token
          );
          return res.ok ? res.json() : {};
        } catch {
          return {};
        }
      })(),
      fetchDirEntries(owner, repoName, "", token),
      fetchReadmeText(owner, repoName, token),
      fetchDirEntries(owner, repoName, ".github/workflows", token),
    ]);

  const rootFiles = rootEntries.map((item) => item.name);
  const workflowFiles = workflowEntries.map((item) => item.name);

  // Localiza manifestos na raiz e em até 4 subdiretórios comuns (full-stack / monorepos)
  const manifestPaths = [];
  for (const item of rootEntries) {
    if (item.type === "file" && MANIFEST_FILENAMES.has(item.name.toLowerCase())) {
      manifestPaths.push(item.path);
    }
  }

  const candidateDirs = rootEntries
    .filter(
      (item) =>
        item.type === "dir" &&
        COMMON_SUBPROJECT_DIRS.includes(item.name.toLowerCase())
    )
    .slice(0, 4);

  if (candidateDirs.length > 0) {
    const subResults = await Promise.all(
      candidateDirs.map((dir) => fetchDirEntries(owner, repoName, dir.path, token))
    );
    for (const entries of subResults) {
      for (const item of entries) {
        if (item.type === "file" && MANIFEST_FILENAMES.has(item.name.toLowerCase())) {
          manifestPaths.push(item.path);
        }
      }
    }
  }

  const manifestTexts = await Promise.all(
    manifestPaths.slice(0, 10).map(async (filePath) => ({
      path: filePath,
      content: await fetchFileText(owner, repoName, filePath, token),
    }))
  );

  const manifests = {
    packageJsons: [],
    pythonManifests: [],
    goMods: [],
    cargoTomls: [],
    javaManifests: [],
  };

  for (const { path: filePath, content } of manifestTexts) {
    if (!content) continue;
    const base = path.basename(filePath).toLowerCase();
    if (base === "package.json") manifests.packageJsons.push(content);
    else if (base === "requirements.txt" || base === "pyproject.toml") {
      manifests.pythonManifests.push(content);
    } else if (base === "go.mod") manifests.goMods.push(content);
    else if (base === "cargo.toml") manifests.cargoTomls.push(content);
    else if (
      base === "pom.xml" ||
      base === "build.gradle" ||
      base === "build.gradle.kts"
    ) {
      manifests.javaManifests.push(content);
    }
  }

  return { languages, rootFiles, workflowFiles, manifests, readmeContent };
}

async function applyRepoMetadata(plan, token) {
  const [owner, repoName] = plan.fullName.split("/");

  if (plan.descriptionChanged) {
    const res = await githubRequest(
      `https://api.github.com/repos/${owner}/${repoName}`,
      token,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plan.targetDescription }),
      }
    );
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Falha ao atualizar descrição (HTTP ${res.status}): ${body.slice(0, 160)}`);
    }
  }

  if (plan.topicsChanged) {
    const res = await githubRequest(
      `https://api.github.com/repos/${owner}/${repoName}/topics`,
      token,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names: plan.targetTopics }),
      }
    );
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Falha ao atualizar tags (HTTP ${res.status}): ${body.slice(0, 160)}`);
    }
  }
}

function buildSortedState(stateMap) {
  const repos = {};
  for (const key of Object.keys(stateMap).sort((a, b) => a.localeCompare(b))) {
    repos[key] = stateMap[key];
  }
  return {
    schemaVersion: 1,
    username: USERNAME,
    repos,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const config = normalizeConfig(readJsonFile(options.configPath, {}));
  const prevState = readJsonFile(options.statePath, { schemaVersion: 1, repos: {} });
  const nextStateRepos = { ...(prevState.repos || {}) };

  const token = getToken();
  if (options.apply && !token) {
    console.error(
      "Erro: --apply exige REPO_METADATA_TOKEN (PAT com Administration: write e Contents: read) ou GITHUB_TOKEN."
    );
    process.exit(1);
  }

  const includePrivate = options.publicOnly ? false : config.includePrivate;
  const ignoreForks = options.includeForks === true ? false : config.ignoreForks;
  const ignoreArchived =
    options.includeArchived === true ? false : config.ignoreArchived;

  const { repos: ownedRepos, includesPrivate } = await fetchAllOwnedRepos(
    USERNAME,
    token,
    includePrivate
  );
  const extraRepos = await fetchExtraReposByFullName(config.extraRepos, token);

  const mergedByFullName = new Map();
  for (const repo of [...ownedRepos, ...extraRepos]) {
    if (!repo?.full_name) continue;
    mergedByFullName.set(repo.full_name.toLowerCase(), repo);
  }

  const ignoredSet = new Set(config.ignoredRepos);
  const targetRepos = Array.from(mergedByFullName.values()).filter((repo) => {
    const lowerName = repo.name.toLowerCase();
    const lowerFull = repo.full_name.toLowerCase();
    if (ignoreForks && repo.fork) return false;
    if (ignoreArchived && repo.archived) return false;
    if (!includePrivate && repo.private) return false;
    if (ignoredSet.has(lowerName) || ignoredSet.has(lowerFull)) return false;
    const override = config.overrides?.[repo.name] || config.overrides?.[lowerName];
    if (override?.ignore) return false;
    if (
      options.repos &&
      !options.repos.has(lowerName) &&
      !options.repos.has(lowerFull)
    ) {
      return false;
    }
    return true;
  });

  console.log(
    `Sincronizando metadados de ${targetRepos.length} repositórios de ${USERNAME} ` +
      `(${options.apply ? "modo --apply" : "modo dry-run"}${
        includesPrivate ? ", públicos + privados" : ", apenas públicos"
      })...\n`
  );

  const stats = {
    total: targetRepos.length,
    inspected: 0,
    skipped: 0,
    updated: 0,
    unchanged: 0,
    failed: 0,
  };
  const results = [];

  for (const repo of targetRepos) {
    const stateKey = repo.full_name.toLowerCase();
    const prevEntry = nextStateRepos[stateKey] || null;
    const override =
      config.overrides?.[repo.name] ||
      config.overrides?.[repo.name.toLowerCase()] ||
      {};

    const decision = shouldInspectRepo(repo, prevEntry, override, options);
    if (!decision.inspect) {
      stats.skipped += 1;
      console.log(`  ⏭️  ${repo.name.padEnd(36)} em dia (${decision.reason})`);
      continue;
    }

    stats.inspected += 1;

    try {
      const signals = await collectRepoSignals(repo, token);
      const plan = computeRepoMetadataPlan({
        repo,
        username: USERNAME,
        ...signals,
        prevStateEntry: prevEntry,
        config,
        options,
      });

      if (!plan.hasChanges) {
        stats.unchanged += 1;
        console.log(
          `  ✅ ${repo.name.padEnd(36)} sem alterações necessárias (${decision.reason})`
        );
        if (options.apply) {
          nextStateRepos[stateKey] = {
            fullName: plan.fullName,
            pushedAt: plan.pushedAt,
            description: plan.targetDescription,
            descriptionManaged: plan.descriptionManaged,
            topics: plan.targetTopics,
          };
        }
        results.push({ repoName: repo.name, plan });
        continue;
      }

      if (options.apply) {
        await applyRepoMetadata(plan, token);
        nextStateRepos[stateKey] = {
          fullName: plan.fullName,
          pushedAt: plan.pushedAt,
          description: plan.targetDescription,
          descriptionManaged: plan.descriptionManaged,
          topics: plan.targetTopics,
        };
      }

      stats.updated += 1;
      const badge = options.apply ? "🚀" : "📝";
      console.log(
        `  ${badge} ${repo.name.padEnd(36)} ${
          options.apply ? "atualizado" : "atualização prevista"
        } (${decision.reason})`
      );
      if (plan.descriptionChanged) {
        console.log(
          `      Descrição (${plan.descriptionSource}): "${plan.targetDescription}"`
        );
      }
      if (plan.topicsChanged) {
        console.log(`      Tags antes : [${plan.currentTopics.join(", ")}]`);
        console.log(`      Tags depois: [${plan.targetTopics.join(", ")}]`);
      }

      results.push({ repoName: repo.name, plan });
    } catch (err) {
      stats.failed += 1;
      console.error(`  ❌ ${repo.name.padEnd(36)} erro: ${err.message}`);
      results.push({ repoName: repo.name, error: err.message });
    }
  }

  if (options.apply) {
    const activeKeys = new Set(
      targetRepos.map((r) => r.full_name.toLowerCase())
    );
    // Remove entradas antigas apenas quando não estamos filtrando por --repos
    if (!options.repos) {
      for (const key of Object.keys(nextStateRepos)) {
        if (!activeKeys.has(key)) {
          delete nextStateRepos[key];
        }
      }
    }

    const serialized = `${JSON.stringify(buildSortedState(nextStateRepos), null, 2)}\n`;
    const stateWritten = writeFileIfChanged(options.statePath, serialized);
    if (stateWritten) {
      console.log(`\n💾 Estado salvo em ${path.relative(process.cwd(), options.statePath)}.`);
    }
  }

  console.log(
    `\nResumo: ${stats.total} repositórios ativos | ${stats.inspected} analisados | ` +
      `${stats.skipped} em dia | ${stats.updated} ${
        options.apply ? "atualizados" : "com mudanças previstas"
      } | ${stats.failed} erros.`
  );

  if (!options.apply && stats.updated > 0) {
    console.log(
      "\nDica: rode com --apply para aplicar as alterações no GitHub."
    );
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const markdown = buildStepSummaryMarkdown({
      results,
      stats,
      dryRun: !options.apply,
    });
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown, "utf8");
  }

  if (stats.failed > 0) {
    process.exitCode = 1;
  }
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith("sync-repo-metadata.mjs")
) {
  main().catch((err) => {
    console.error("Erro inesperado ao sincronizar metadados:", err);
    process.exit(1);
  });
}
