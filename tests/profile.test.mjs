import assert from "node:assert/strict";
import test from "node:test";
import {
  escapeMarkdownCell,
  escapeXml,
  formatDateRangeBR,
  formatShortIsoDateBR,
  getRepoShortTitle,
  isLowSignalCommitMessage,
  normalizeTechLabel,
  normalizeTechs,
  truncateText,
} from "../scripts/lib/format.mjs";
import {
  computeCodingRhythm,
  computeStreakMetrics,
  selectDiverseActivity,
} from "../scripts/lib/github.mjs";
import { buildPortfolioData } from "../scripts/lib/portfolio-data.mjs";
import {
  buildCurrentFocusSection,
  buildProjectsTable,
  replaceSection,
  resolveCurrentFocus,
  selectFeaturedRepos,
} from "../scripts/lib/readme.mjs";
import {
  buildActivityGraphSvg,
  buildCodingRhythmSvg,
  buildGitHubStatsSvg,
  buildGitHubStreakSvg,
  buildTopLangsSvg,
} from "../scripts/lib/svg-cards.mjs";
import { buildNotifyWorkflowYaml } from "../scripts/setup-notify-workflows.mjs";
import { validateSvgContent } from "../scripts/validate-profile.mjs";

test("format helpers escape XML, Markdown and normalize tech labels", () => {
  assert.equal(escapeXml(`<a & "b">`), "&lt;a &amp; &quot;b&quot;&gt;");
  assert.equal(escapeMarkdownCell("a | b\nc <d>"), "a \\| b c &lt;d&gt;");
  assert.equal(truncateText("abcdef", 4), "abc…");
  assert.equal(formatShortIsoDateBR("2026-12-21", true), "21 dez. 2026");
  assert.equal(
    formatDateRangeBR("2026-12-10", "2026-12-21"),
    "10 dez. – 21 dez. 2026"
  );
  assert.equal(normalizeTechLabel("tailwindcss"), "Tailwind CSS");
  assert.equal(normalizeTechLabel("FastAPI"), "FastAPI");
  assert.deepEqual(
    normalizeTechs({ language: "TypeScript", topics: ["nextjs", "ts", "zod"] }),
    ["TypeScript", "Next.js", "Zod"]
  );
});

test("computeStreakMetrics computes current, longest and recentDays", () => {
  const map = new Map([
    ["2026-12-10", 2],
    ["2026-12-11", 5],
    ["2026-12-12", 1],
    ["2026-12-13", 0],
    ["2026-12-20", 3],
    ["2026-12-21", 4],
  ]);

  const metrics = computeStreakMetrics(
    map,
    15,
    "2020-01-15T00:00:00Z",
    new Date("2026-12-21T15:00:00Z")
  );

  assert.equal(metrics.totalContributions, 15);
  assert.equal(metrics.currentStreak, 2);
  assert.equal(metrics.longestStreak, 3);
  assert.equal(metrics.recentDays.length, 30);
});

test("computeCodingRhythm buckets commits by BRT period and weekday", () => {
  // 2026-12-21 é segunda-feira. Em BRT (UTC-3):
  // 12:00 UTC = 09:00 BRT (Manhã)
  // 18:00 UTC = 15:00 BRT (Tarde)
  // 23:00 UTC = 20:00 BRT (Noite)
  // 01:00 UTC do dia seguinte = 22:00 BRT (Noite)
  const commits = [
    { timestamp: Date.parse("2026-12-21T12:00:00Z") },
    { timestamp: Date.parse("2026-12-21T18:00:00Z") },
    { timestamp: Date.parse("2026-12-21T23:00:00Z") },
    { timestamp: Date.parse("2026-12-22T01:00:00Z") },
  ];

  const rhythm = computeCodingRhythm(commits, "rafaelmm16");
  assert.equal(rhythm.ok, true);
  assert.equal(rhythm.sampleSize, 4);
  assert.equal(rhythm.peakPeriod.id, "evening");
  assert.equal(rhythm.peakWeekday.id, "mon");
  assert.equal(rhythm.periods.find((p) => p.id === "evening").count, 2);
});

test("all SVG builders produce valid dark and light SVGs without NaN/undefined", () => {
  const stats = {
    username: "rafaelmm16",
    createdYear: 2018,
    totalCommits: 420,
    publicRepos: 20,
    ownRepos: 15,
    totalPRs: 30,
    totalStars: 50,
    followers: 25,
    topLanguages: [
      { name: "TypeScript", percent: 55.4, count: 10, fallbackColor: "#3178C6" },
      { name: "Go", percent: 24.6, count: 3, fallbackColor: "#00ADD8" },
      { name: "Python", percent: 20.0, count: 2, fallbackColor: "#3572A5" },
    ],
  };

  const streak = {
    ok: true,
    exactDailyCounts: true,
    username: "rafaelmm16",
    totalContributions: 1200,
    totalRange: "2 jun. 2018 – Presente",
    currentStreak: 5,
    currentRange: "17 dez. – 21 dez. 2026",
    longestStreak: 14,
    longestRange: "1 nov. – 14 nov. 2026",
    recentDays: Array.from({ length: 30 }, (_, i) => ({
      date: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`,
      count: i % 5,
    })),
  };

  const rhythm = computeCodingRhythm(
    [
      { timestamp: Date.parse("2026-12-21T23:00:00Z") },
      { timestamp: Date.parse("2026-12-21T17:00:00Z") },
    ],
    "rafaelmm16"
  );

  const generators = [
    ["github-stats", (theme) => buildGitHubStatsSvg(stats, theme)],
    ["top-langs", (theme) => buildTopLangsSvg(stats, theme)],
    ["github-streak", (theme) => buildGitHubStreakSvg(streak, theme)],
    ["activity-graph", (theme) => buildActivityGraphSvg(streak, theme)],
    ["coding-rhythm", (theme) => buildCodingRhythmSvg(rhythm, theme)],
  ];

  for (const [name, fn] of generators) {
    for (const theme of ["dark", "light"]) {
      const svg = fn(theme);
      const errors = validateSvgContent(`${name}-${theme}.svg`, svg);
      assert.deepEqual(errors, [], `Erros em ${name}-${theme}.svg`);
    }
  }
});

test("README builders and portfolio JSON exporter stay consistent", () => {
  const repos = [
    {
      name: "rafaelmm16.github.io",
      full_name: "rafaelmm16/rafaelmm16.github.io",
      fork: false,
      archived: false,
      private: false,
      pushed_at: "2026-12-10T10:00:00Z",
      html_url: "https://github.com/rafaelmm16/rafaelmm16.github.io",
      homepage: "https://rafaelmm16.github.io/",
      stargazers_count: 5,
      forks_count: 1,
      language: "TypeScript",
    },
    {
      name: "Finance-OS",
      full_name: "Finance-SOS/Finance-OS",
      fork: false,
      archived: false,
      private: false,
      pushed_at: "2026-12-20T10:00:00Z",
      html_url: "https://github.com/Finance-SOS/Finance-OS",
      homepage: "https://www.osfinance.com.br/",
      stargazers_count: 3,
      forks_count: 0,
      language: "TypeScript",
    },
  ];

  const featured = selectFeaturedRepos(repos);
  assert.equal(featured[0].name, "rafaelmm16.github.io");

  const statusMap = new Map([
    ["rafaelmm16.github.io", "online"],
    ["finance-os", "online"],
  ]);

  const table = buildProjectsTable(featured, statusMap);
  assert.match(table, /\[Deploy\]\(https:\/\/rafaelmm16\.github\.io\/\)/);
  assert.doesNotMatch(table, /🟢|🔴/);

  const commits = [
    {
      repoName: "Finance-OS",
      repoUrl: "https://github.com/Finance-SOS/Finance-OS",
      shortSha: "abc1234",
      message: "feat: test",
      commitUrl: "https://github.com/Finance-SOS/Finance-OS/commit/abc1234",
      timestamp: Date.now() - 3600_000,
      date: "21/12/2026",
      details: "[`abc1234`](https://example.com) — feat: test",
    },
  ];

  const focusMd = buildCurrentFocusSection(commits, repos, statusMap);
  assert.match(focusMd, /Finance OS/);

  const replaced = replaceSection(
    "A\n<!-- X:START -->\nold\n<!-- X:END -->\nB",
    "<!-- X:START -->",
    "<!-- X:END -->",
    "new",
    "\n"
  );
  assert.equal(replaced, "A\n<!-- X:START -->\nnew\n<!-- X:END -->\nB");

  const portfolio = buildPortfolioData({
    user: { login: "rafaelmm16", name: "Rafael Merlo Mendes" },
    stats: null,
    streak: null,
    rhythm: null,
    featuredRepos: featured,
    deployStatusMap: statusMap,
    recentActivity: { items: [] },
    currentFocus: resolveCurrentFocus(commits, repos, statusMap),
  });

  assert.equal(portfolio.schemaVersion, 1);
  assert.equal(portfolio.featuredProjects.length, 2);
  assert.equal(portfolio.currentFocus.repoName, "Finance-OS");
});

test("activity helpers filter low-signal commits, label repos and deduplicate releases", () => {
  assert.equal(isLowSignalCommitMessage("docs: auto-update README"), true);
  assert.equal(isLowSignalCommitMessage("Update README.md"), true);
  assert.equal(
    isLowSignalCommitMessage("chore: update repo metadata sync state [skip ci]"),
    true
  );
  assert.equal(
    isLowSignalCommitMessage("chore: sync GitHub portfolio data (2026-12-27T13:28:09Z)"),
    true
  );
  assert.equal(isLowSignalCommitMessage("feat: add Android APK build"), false);

  assert.equal(getRepoShortTitle("Finance-OS-Releases"), "Finance OS Releases");
  assert.equal(getRepoShortTitle("Finance-OS-Docs"), "Finance OS Docs");
  assert.equal(getRepoShortTitle("InfraDesk"), "InfraDesk");

  const selected = selectDiverseActivity(
    [
      { key: "release:Finance-OS-Releases:v3.0.5", repoName: "Finance-OS-Releases", timestamp: 500 },
      { key: "release:Finance-OS-Releases:v3.0.4", repoName: "Finance-OS-Releases", timestamp: 400 },
      { key: "commit:1", repoName: "Finance-OS", timestamp: 450 },
      { key: "commit:2", repoName: "Finance-OS", timestamp: 350 },
      { key: "commit:3", repoName: "Finance-OS", timestamp: 250 },
      { key: "commit:4", repoName: "InfraDesk", timestamp: 300 },
    ],
    4,
    2
  );

  assert.deepEqual(
    selected.map((i) => i.key),
    [
      "release:Finance-OS-Releases:v3.0.5",
      "commit:1",
      "commit:2",
      "commit:4",
    ]
  );
});

test("buildNotifyWorkflowYaml generates valid reusable workflow call", () => {
  const yaml = buildNotifyWorkflowYaml("main", "rafaelmm16");
  assert.match(yaml, /branches: \[main\]/);
  assert.match(
    yaml,
    /uses: rafaelmm16\/rafaelmm16\/\.github\/workflows\/trigger-readme-update\.yml@main/
  );
});
