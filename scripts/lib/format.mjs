import {
  ACTIVITY_REPO_LABELS,
  CURATED_PROJECTS,
  TIME_ZONE,
  TOPIC_LABELS,
} from "./config.mjs";

export function escapeXml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function escapeMarkdownCell(text) {
  return String(text || "")
    .replace(/\r?\n+/g, " ")
    .replace(/\|/g, "\\|")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .trim();
}

export function truncateText(text, maxLength = 72) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

export function formatDateBR(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeBR(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const datePart = formatDateBR(date);
  const timePart = new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${datePart} às ${timePart} BRT`;
}

export function formatShortIsoDateBR(isoDate, includeYear = true) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const months = [
    "jan.",
    "fev.",
    "mar.",
    "abr.",
    "mai.",
    "jun.",
    "jul.",
    "ago.",
    "set.",
    "out.",
    "nov.",
    "dez.",
  ];
  const monthLabel = months[m - 1] || "";
  return includeYear ? `${d} ${monthLabel} ${y}` : `${d} ${monthLabel}`;
}

export function formatDateRangeBR(startIso, endIso) {
  if (!startIso || !endIso) return "Sem sequência ativa";
  if (startIso === endIso) return formatShortIsoDateBR(startIso, true);
  const sameYear = startIso.slice(0, 4) === endIso.slice(0, 4);
  return `${formatShortIsoDateBR(startIso, !sameYear)} – ${formatShortIsoDateBR(endIso, true)}`;
}

export function getRepoShortTitle(repoName) {
  const key = String(repoName || "").toLowerCase();
  if (ACTIVITY_REPO_LABELS[key]) {
    return ACTIVITY_REPO_LABELS[key];
  }
  const curated = CURATED_PROJECTS[key];
  if (curated?.title) {
    return curated.title.split(" — ")[0].trim();
  }
  return repoName;
}

export function isLowSignalCommitMessage(message) {
  const firstLine = String(message || "").split(/\r?\n/)[0].trim();
  if (!firstLine) return true;
  return (
    /^docs:\s*(daily\s+)?auto-update/i.test(firstLine) ||
    /^chore:\s*(update repo metadata sync state|sync github portfolio data)/i.test(
      firstLine
    ) ||
    /^merge\s+(branch|pull request|remote-tracking)/i.test(firstLine) ||
    /^update\s+(readme|contributing|license|changelog)(\.md)?$/i.test(
      firstLine
    )
  );
}

export function formatNumber(value) {
  return new Intl.NumberFormat("pt-BR").format(Number(value) || 0);
}

export function formatRepoTitle(name) {
  return String(name || "").replace(/[-_]+/g, " ");
}

export function normalizeTechLabel(raw) {
  const cleaned = String(raw || "").trim();
  if (!cleaned) return "";
  const key = cleaned.toLowerCase();
  if (TOPIC_LABELS[key]) {
    return TOPIC_LABELS[key];
  }
  // Preserva capitalização se já tiver maiúsculas intencionais (ex: FastAPI)
  if (/[A-Z]/.test(cleaned)) {
    return cleaned;
  }
  return cleaned
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function normalizeTechs(repo, curated) {
  if (curated?.technologies?.length) {
    return curated.technologies;
  }

  const seen = new Set();
  const techs = [];
  const raw = [repo.language, ...(repo.topics || [])].filter(Boolean);

  for (const item of raw) {
    const label = normalizeTechLabel(item);
    const key = label.toLowerCase();
    if (label && !seen.has(key)) {
      seen.add(key);
      techs.push(label);
    }
  }

  return techs.length > 0 ? techs.slice(0, 5) : ["GitHub"];
}
