#!/usr/bin/env node
/**
 * Exporta os dados estruturados do perfil (projetos curados, status de deploy,
 * métricas, streak e ritmo de codificação) para JSON, permitindo que o portfólio
 * (rafaelmm16.github.io) consuma uma única fonte de verdade.
 *
 * Uso:
 *   node scripts/export-portfolio-data.mjs
 *   node scripts/export-portfolio-data.mjs --out data/profile-data.json --no-deploy-check
 */

import path from "node:path";
import { writeFileIfChanged } from "./lib/config.mjs";
import {
  checkDeploysForRepos,
  collectContributionStreak,
  collectGitHubStats,
  collectRecentActivity,
  computeCodingRhythm,
  fetchExtraRepos,
  fetchGraphQLStats,
  fetchRepos,
  fetchUserProfile,
} from "./lib/github.mjs";
import { buildPortfolioData } from "./lib/portfolio-data.mjs";
import { resolveCurrentFocus, selectFeaturedRepos } from "./lib/readme.mjs";

function parseArgs(argv) {
  const args = {
    out: path.resolve(process.cwd(), "data", "profile-data.json"),
    checkDeploys: true,
    stdout: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--out" && argv[i + 1]) {
      args.out = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (token === "--no-deploy-check") {
      args.checkDeploys = false;
    } else if (token === "--stdout") {
      args.stdout = true;
    } else if (token === "--help" || token === "-h") {
      console.log(`Uso: node scripts/export-portfolio-data.mjs [opções]

Opções:
  --out <caminho>      Caminho do JSON de saída (padrão: data/profile-data.json)
  --no-deploy-check    Pula a verificação HTTP dos links de deploy
  --stdout             Imprime o JSON no stdout em vez de salvar em arquivo
  -h, --help           Exibe esta ajuda`);
      process.exit(0);
    }
  }

  return args;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  const [user, repos, extraRepos, graphqlData, recentActivity] =
    await Promise.all([
      fetchUserProfile(),
      fetchRepos(),
      fetchExtraRepos(),
      fetchGraphQLStats(),
      collectRecentActivity(),
    ]);

  const [stats, streak] = await Promise.all([
    collectGitHubStats(
      user,
      repos,
      graphqlData,
      recentActivity.totalCommitsCount
    ),
    collectContributionStreak(
      user,
      graphqlData?.contributionsCollection?.contributionYears || null
    ),
  ]);

  const rhythm = computeCodingRhythm(
    recentActivity.rawCommits,
    user.login || stats.username
  );

  const seenFullNames = new Set();
  const projectRepos = [...repos, ...extraRepos].filter((repo) => {
    const key = (repo.full_name || repo.name || "").toLowerCase();
    if (!key || seenFullNames.has(key)) return false;
    seenFullNames.add(key);
    return true;
  });

  const featuredRepos = selectFeaturedRepos(projectRepos);
  const deployStatusMap = options.checkDeploys
    ? await checkDeploysForRepos(featuredRepos)
    : null;
  const currentFocus = resolveCurrentFocus(
    recentActivity.rawCommits,
    projectRepos,
    deployStatusMap
  );

  const payload = buildPortfolioData({
    user,
    stats,
    streak,
    rhythm,
    featuredRepos,
    deployStatusMap,
    recentActivity,
    currentFocus,
  });

  const json = `${JSON.stringify(payload, null, 2)}\n`;

  if (options.stdout) {
    process.stdout.write(json);
    return;
  }

  const changed = writeFileIfChanged(options.out, json);
  console.log(
    changed
      ? `Exportado com sucesso para ${path.relative(process.cwd(), options.out)} (${payload.featuredProjects.length} projetos).`
      : `Sem alterações em ${path.relative(process.cwd(), options.out)}.`
  );
}

main().catch((err) => {
  console.error("Erro ao exportar dados do portfólio:", err.message);
  process.exit(1);
});
