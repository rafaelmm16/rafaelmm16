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
  RELEASES_END_MARKER,
  RELEASES_START_MARKER,
  WAKATIME_END_MARKER,
  WAKATIME_START_MARKER,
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
  fetchLatestReleases,
  fetchRepos,
  fetchUserProfile,
} from "./lib/github.mjs";
import {
  buildJobSummaryMarkdown,
  computeMetricsDelta,
  loadMetricsHistory,
  updateMetricsHistory,
} from "./lib/metrics-history.mjs";
import { buildPortfolioData } from "./lib/portfolio-data.mjs";
import {
  buildCurrentFocusSection,
  buildLastUpdatedFooter,
  buildProjectsTable,
  buildRecentActivityTable,
  buildReleasesTable,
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
import { buildWakaTimeMarkdown, fetchWakaTimeStats } from "./lib/wakatime.mjs";

async function main() {
  const readmePath = path.resolve(process.cwd(), "README.md");
  const assetsDir = path.resolve(process.cwd(), "assets");
  const dataPath = path.resolve(process.cwd(), "data", "profile-data.json");
  const historyPath = path.resolve(process.cwd(), "data", "metrics-history.json");
  const currentContent = fs.readFileSync(readmePath, "utf8");
  const eol = currentContent.includes("\r\n") ? "\r\n" : "\n";

  // Fase 1: perfil, repositórios, repos extras de orgs, GraphQL base, atividade recente e WakaTime em paralelo
  const [user, repos, extraRepos, graphqlData, recentActivity, wakatime] =
    await Promise.all([
      fetchUserProfile(),
      fetchRepos(),
      fetchExtraRepos(),
      fetchGraphQLStats(),
      collectRecentActivity(),
      fetchWakaTimeStats(),
    ]);

  // Fase 2: estatísticas/linguagens, streak de contribuições e últimas releases em paralelo
  const [stats, streak, latestReleases] = await Promise.all([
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
    fetchLatestReleases([...repos, ...extraRepos]),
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

  // Atualiza histórico mensal de métricas somente quando os dados completos estiverem disponíveis
  const existingHistory = loadMetricsHistory(historyPath);
  const canPersistHistory = stats.statsComplete && (!streak.ok || streak.exactDailyCounts);
  const historyUpdate = canPersistHistory
    ? updateMetricsHistory(existingHistory, { stats, streak })
    : { changed: false, history: existingHistory };
  const historyUpdated = historyUpdate.changed
    ? writeFileIfChanged(
        historyPath,
        `${JSON.stringify(historyUpdate.history, null, 2)}\n`
      )
    : false;
  const metricsDelta = computeMetricsDelta(historyUpdate.history);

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
    latestReleases,
    metricsHistory: historyUpdate.history,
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
    nextContent.includes(RELEASES_START_MARKER) &&
    nextContent.includes(RELEASES_END_MARKER)
  ) {
    if (latestReleases.ok && latestReleases.items.length > 0) {
      nextContent = replaceSection(
        nextContent,
        RELEASES_START_MARKER,
        RELEASES_END_MARKER,
        buildReleasesTable(latestReleases.items),
        eol
      );
    } else {
      console.warn(
        "Aviso: mantendo bloco de releases atual por dados indisponíveis."
      );
    }
  }

  if (
    nextContent.includes(WAKATIME_START_MARKER) &&
    nextContent.includes(WAKATIME_END_MARKER)
  ) {
    if (wakatime.ok) {
      nextContent = replaceSection(
        nextContent,
        WAKATIME_START_MARKER,
        WAKATIME_END_MARKER,
        buildWakaTimeMarkdown(wakatime),
        eol
      );
    } else if (!wakatime.enabled) {
      console.log(
        "Info: WAKATIME_API_KEY não configurado — seção WakaTime opcional inativa."
      );
    } else {
      console.log(`Info: WakaTime — ${wakatime.statusLabel}.`);
    }
  }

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
    portfolioDataUpdated ||
    historyUpdated;

  const changedFiles = [];
  if (contentChanged) changedFiles.push("README.md");
  if (statsUpdated) changedFiles.push("assets/github-stats*.svg");
  if (langsUpdated) changedFiles.push("assets/top-langs*.svg");
  if (streakUpdated) changedFiles.push("assets/github-streak*.svg");
  if (activityGraphUpdated) changedFiles.push("assets/activity-graph*.svg");
  if (rhythmUpdated) changedFiles.push("assets/coding-rhythm*.svg");
  if (portfolioDataUpdated) changedFiles.push("data/profile-data.json");
  if (historyUpdated) changedFiles.push("data/metrics-history.json");

  if (process.env.GITHUB_STEP_SUMMARY) {
    const summaryMd = buildJobSummaryMarkdown({
      stats,
      streak,
      releasesCount: latestReleases.items.length,
      wakatimeStatus: wakatime.statusLabel,
      wakatimeEnabled: wakatime.ok,
      delta: metricsDelta,
      changedFiles,
    });
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMd, "utf8");
  }

  if (!contentChanged && !anyAssetUpdated) {
    console.log(
      "Nenhuma novidade detectada — README.md, cards SVG e JSONs preservados."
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
    `Atualização concluída! (README: ${readmeUpdated}, stats SVG: ${statsUpdated}, langs SVG: ${langsUpdated}, streak SVG: ${streakUpdated}, activity graph SVG: ${activityGraphUpdated}, coding rhythm SVG: ${rhythmUpdated}, profile-data.json: ${portfolioDataUpdated}, metrics-history.json: ${historyUpdated})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
