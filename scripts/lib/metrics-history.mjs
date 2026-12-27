import fs from "node:fs";
import { TIME_ZONE } from "./config.mjs";

const MAX_HISTORY_MONTHS = 24;

export function getMonthPeriodKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value || "1970";
  const month = parts.find((p) => p.type === "month")?.value || "01";
  const day = parts.find((p) => p.type === "day")?.value || "01";

  return {
    period: `${year}-${month}`,
    isoDate: `${year}-${month}-${day}`,
  };
}

export function loadMetricsHistory(filePath) {
  if (!fs.existsSync(filePath)) {
    return { schemaVersion: 1, snapshots: [] };
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return {
      schemaVersion: 1,
      snapshots: Array.isArray(parsed?.snapshots) ? parsed.snapshots : [],
    };
  } catch (err) {
    console.warn(
      `Aviso: falha ao ler ${filePath}, iniciando histórico limpo:`,
      err.message
    );
    return { schemaVersion: 1, snapshots: [] };
  }
}

export function buildMetricsSnapshot({ stats, streak, date = new Date() }) {
  const { period, isoDate } = getMonthPeriodKey(date);

  return {
    period,
    date: isoDate,
    totalCommits: stats?.totalCommits ?? 0,
    totalContributions: streak?.ok ? streak.totalContributions : null,
    currentStreak: streak?.ok ? streak.currentStreak : null,
    longestStreak: streak?.ok ? streak.longestStreak : null,
    publicRepos: stats?.publicRepos ?? 0,
    ownRepos: stats?.ownRepos ?? 0,
    totalPRs: stats?.totalPRs ?? 0,
    totalStars: stats?.totalStars ?? 0,
    followers: stats?.followers ?? 0,
    topLanguages: (stats?.topLanguages || []).slice(0, 5).map((lang) => ({
      name: lang.name,
      percent: Number(lang.percent.toFixed(1)),
    })),
  };
}

function sameMetricValues(a, b) {
  if (!a || !b) return false;
  return (
    a.period === b.period &&
    a.totalCommits === b.totalCommits &&
    a.totalContributions === b.totalContributions &&
    a.currentStreak === b.currentStreak &&
    a.longestStreak === b.longestStreak &&
    a.publicRepos === b.publicRepos &&
    a.ownRepos === b.ownRepos &&
    a.totalPRs === b.totalPRs &&
    a.totalStars === b.totalStars &&
    a.followers === b.followers &&
    JSON.stringify(a.topLanguages) === JSON.stringify(b.topLanguages)
  );
}

export function updateMetricsHistory(
  existingHistory,
  { stats, streak, date = new Date() }
) {
  const snapshots = Array.isArray(existingHistory?.snapshots)
    ? existingHistory.snapshots.map((item) => ({ ...item }))
    : [];

  const nextSnapshot = buildMetricsSnapshot({ stats, streak, date });
  const existingIdx = snapshots.findIndex(
    (item) => item.period === nextSnapshot.period
  );

  let changed = false;
  if (existingIdx !== -1) {
    if (!sameMetricValues(snapshots[existingIdx], nextSnapshot)) {
      snapshots[existingIdx] = nextSnapshot;
      changed = true;
    }
  } else {
    snapshots.push(nextSnapshot);
    changed = true;
  }

  snapshots.sort((a, b) => String(a.period).localeCompare(String(b.period)));
  const trimmed = snapshots.slice(-MAX_HISTORY_MONTHS);

  return {
    changed,
    history: {
      schemaVersion: 1,
      snapshots: trimmed,
    },
  };
}

export function computeMetricsDelta(history) {
  const snapshots = history?.snapshots || [];
  if (snapshots.length === 0) return null;

  const latest = snapshots[snapshots.length - 1];
  const previous = snapshots.length >= 2 ? snapshots[snapshots.length - 2] : null;

  const diff = (curr, prev) =>
    typeof curr === "number" && typeof prev === "number" ? curr - prev : null;

  return {
    period: latest.period,
    previousPeriod: previous?.period || null,
    latest,
    deltas: previous
      ? {
          totalCommits: diff(latest.totalCommits, previous.totalCommits),
          totalContributions: diff(
            latest.totalContributions,
            previous.totalContributions
          ),
          publicRepos: diff(latest.publicRepos, previous.publicRepos),
          totalPRs: diff(latest.totalPRs, previous.totalPRs),
          followers: diff(latest.followers, previous.followers),
        }
      : null,
  };
}

export function formatSignedDelta(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return "—";
  if (value > 0) return `+${value}`;
  return String(value);
}

export function buildJobSummaryMarkdown({
  stats,
  streak,
  releasesCount = 0,
  wakatimeStatus = null,
  wakatimeEnabled = false,
  delta = null,
  changedFiles = [],
}) {
  const wakatimeLabel =
    wakatimeStatus || (wakatimeEnabled ? "Ativo" : "Não configurado");

  const lines = [
    "## 🤖 Resumo da Sincronização do Perfil",
    "",
    "| Métrica | Valor Atual | Variação Mensal |",
    "| :--- | :---: | :---: |",
    `| Commits | **${stats?.totalCommits ?? "—"}** | ${formatSignedDelta(delta?.deltas?.totalCommits)} |`,
    `| Contribuições | **${streak?.ok ? streak.totalContributions : "—"}** | ${formatSignedDelta(delta?.deltas?.totalContributions)} |`,
    `| Streak Atual / Recorde | **${streak?.ok ? `${streak.currentStreak}d / ${streak.longestStreak}d` : "—"}** | — |`,
    `| Repositórios Públicos | **${stats?.publicRepos ?? "—"}** | ${formatSignedDelta(delta?.deltas?.publicRepos)} |`,
    `| Pull Requests | **${stats?.totalPRs ?? "—"}** | ${formatSignedDelta(delta?.deltas?.totalPRs)} |`,
    `| Seguidores | **${stats?.followers ?? "—"}** | ${formatSignedDelta(delta?.deltas?.followers)} |`,
    `| Releases Recentes | **${releasesCount}** | — |`,
    `| WakaTime | **${wakatimeLabel}** | — |`,
    "",
  ];

  if (changedFiles.length > 0) {
    lines.push(`**Arquivos atualizados:** ${changedFiles.map((f) => `\`${f}\``).join(", ")}`);
  } else {
    lines.push("_Nenhuma alteração necessária nesta execução._");
  }

  return `${lines.join("\n")}\n`;
}
