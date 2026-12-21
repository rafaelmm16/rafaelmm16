import fs from "node:fs";
import path from "node:path";
import {
  ACTIVITY_END_MARKER,
  ACTIVITY_START_MARKER,
  CURRENT_FOCUS_END_MARKER,
  CURRENT_FOCUS_START_MARKER,
  LAST_UPDATED_END_MARKER,
  LAST_UPDATED_START_MARKER,
  PROJECTS_END_MARKER,
  PROJECTS_START_MARKER,
  writeFileIfChanged,
} from "./lib/config.mjs";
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
import {
  buildCurrentFocusSection,
  buildLastUpdatedFooter,
  buildProjectsTable,
  buildRecentActivityTable,
  replaceSection,
  resolveCurrentFocus,
  selectFeaturedRepos,
} from "./lib/readme.mjs";
import {
  buildActivityGraphSvg,
  buildCodingRhythmSvg,
  buildGitHubStatsSvg,
  buildGitHubStreakSvg,
  buildTopLangsSvg,
} from "./lib/svg-cards.mjs";

async function main() {
  const readmePath = path.resolve(process.cwd(), "README.md");
  const assetsDir = path.resolve(process.cwd(), "assets");
  const dataPath = path.resolve(process.cwd(), "data", "profile-data.json");
  const currentContent = fs.readFileSync(readmePath, "utf8");
  const eol = currentContent.includes("\r\n") ? "\r\n" : "\n";

  // Fase 1: perfil, repositórios, repos extras de orgs, GraphQL base e atividade recente em paralelo
  const [user, repos, extraRepos, graphqlData, recentActivity] =
    await Promise.all([
      fetchUserProfile(),
      fetchRepos(),
      fetchExtraRepos(),
      fetchGraphQLStats(),
      collectRecentActivity(),
    ]);

  // Fase 2: estatísticas/linguagens e streak de contribuições em paralelo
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

  const statsUpdated = stats.statsComplete
    ? [
        writeFileIfChanged(
          path.join(assetsDir, "github-stats.svg"),
          buildGitHubStatsSvg(stats, "dark")
        ),
        writeFileIfChanged(
          path.join(assetsDir, "github-stats-light.svg"),
          buildGitHubStatsSvg(stats, "light")
        ),
      ].some(Boolean)
    : (console.warn(
        "Aviso: mantendo github-stats*.svg atuais por dados parciais."
      ),
      false);

  const langsUpdated = stats.languagesComplete
    ? [
        writeFileIfChanged(
          path.join(assetsDir, "top-langs.svg"),
          buildTopLangsSvg(stats, "dark")
        ),
        writeFileIfChanged(
          path.join(assetsDir, "top-langs-light.svg"),
          buildTopLangsSvg(stats, "light")
        ),
      ].some(Boolean)
    : (console.warn(
        "Aviso: mantendo top-langs*.svg atuais por dados parciais."
      ),
      false);

  const streakUpdated = streak.ok
    ? [
        writeFileIfChanged(
          path.join(assetsDir, "github-streak.svg"),
          buildGitHubStreakSvg(streak, "dark")
        ),
        writeFileIfChanged(
          path.join(assetsDir, "github-streak-light.svg"),
          buildGitHubStreakSvg(streak, "light")
        ),
      ].some(Boolean)
    : (console.warn(
        "Aviso: mantendo github-streak*.svg atuais por dados indisponíveis."
      ),
      false);

  const activityGraphUpdated =
    streak.ok && streak.recentDays?.length > 0
      ? [
          writeFileIfChanged(
            path.join(assetsDir, "activity-graph.svg"),
            buildActivityGraphSvg(streak, "dark")
          ),
          writeFileIfChanged(
            path.join(assetsDir, "activity-graph-light.svg"),
            buildActivityGraphSvg(streak, "light")
          ),
        ].some(Boolean)
      : (console.warn(
          "Aviso: mantendo activity-graph*.svg atuais por dados indisponíveis."
        ),
        false);

  const rhythmUpdated = rhythm.ok
    ? [
        writeFileIfChanged(
          path.join(assetsDir, "coding-rhythm.svg"),
          buildCodingRhythmSvg(rhythm, "dark")
        ),
        writeFileIfChanged(
          path.join(assetsDir, "coding-rhythm-light.svg"),
          buildCodingRhythmSvg(rhythm, "light")
        ),
      ].some(Boolean)
    : (console.warn(
        "Aviso: mantendo coding-rhythm*.svg atuais por commits insuficientes."
      ),
      false);

  const seenFullNames = new Set();
  const projectRepos = [...repos, ...extraRepos].filter((repo) => {
    const key = (repo.full_name || repo.name || "").toLowerCase();
    if (!key || seenFullNames.has(key)) return false;
    seenFullNames.add(key);
    return true;
  });

  const featuredRepos = selectFeaturedRepos(projectRepos);
  const deployStatusMap = await checkDeploysForRepos(featuredRepos);
  const currentFocus = resolveCurrentFocus(
    recentActivity.rawCommits,
    projectRepos,
    deployStatusMap
  );

  // Exporta JSON estruturado para consumo pelo portfólio (rafaelmm16.github.io)
  const portfolioPayload = buildPortfolioData({
    user,
    stats,
    streak,
    rhythm,
    featuredRepos,
    deployStatusMap,
    recentActivity,
    currentFocus,
  });
  const portfolioDataUpdated = writeFileIfChanged(
    dataPath,
    `${JSON.stringify(portfolioPayload, null, 2)}\n`
  );

  let nextContent = replaceSection(
    currentContent,
    PROJECTS_START_MARKER,
    PROJECTS_END_MARKER,
    buildProjectsTable(featuredRepos, deployStatusMap),
    eol
  );

  if (
    nextContent.includes(CURRENT_FOCUS_START_MARKER) &&
    nextContent.includes(CURRENT_FOCUS_END_MARKER)
  ) {
    const focusBody = buildCurrentFocusSection(
      recentActivity.rawCommits,
      projectRepos,
      deployStatusMap
    );
    if (focusBody) {
      nextContent = replaceSection(
        nextContent,
        CURRENT_FOCUS_START_MARKER,
        CURRENT_FOCUS_END_MARKER,
        focusBody,
        eol
      );
    }
  }

  if (recentActivity.ok && recentActivity.items.length > 0) {
    nextContent = replaceSection(
      nextContent,
      ACTIVITY_START_MARKER,
      ACTIVITY_END_MARKER,
      buildRecentActivityTable(recentActivity.items),
      eol
    );
  } else {
    console.warn(
      "Aviso: mantendo bloco de atividade recente atual por dados indisponíveis."
    );
  }

  const contentChanged = nextContent !== currentContent;
  const anyAssetUpdated =
    statsUpdated ||
    langsUpdated ||
    streakUpdated ||
    activityGraphUpdated ||
    rhythmUpdated ||
    portfolioDataUpdated;

  if (!contentChanged && !anyAssetUpdated) {
    console.log(
      "Nenhuma novidade detectada — README.md, cards SVG e profile-data.json preservados."
    );
    return;
  }

  // Atualiza LAST_UPDATED somente quando houve alteração real em projetos, atividade, SVGs ou JSON
  nextContent = replaceSection(
    nextContent,
    LAST_UPDATED_START_MARKER,
    LAST_UPDATED_END_MARKER,
    buildLastUpdatedFooter(),
    eol
  );

  const readmeUpdated = writeFileIfChanged(readmePath, nextContent);

  console.log(
    `Atualização concluída! (README: ${readmeUpdated}, stats SVG: ${statsUpdated}, langs SVG: ${langsUpdated}, streak SVG: ${streakUpdated}, activity graph SVG: ${activityGraphUpdated}, coding rhythm SVG: ${rhythmUpdated}, profile-data.json: ${portfolioDataUpdated})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
