import fs from "node:fs";
import path from "node:path";

const USERNAME = process.env.GITHUB_USERNAME || "rafaelmm16";
const TOKEN = process.env.GITHUB_TOKEN || "";
const MAX_PROJECTS = 7;
const MAX_ACTIVITY = 6;
const MAX_ACTIVITY_PER_REPO = 2;
const TOP_LANGS_COUNT = 6;
const TIME_ZONE = "America/Sao_Paulo";
const REQUEST_TIMEOUT_MS = 15_000;
const DEPLOY_CHECK_TIMEOUT_MS = 6_000;
const ACTIVITY_GRAPH_DAYS = 30;
const CURRENT_FOCUS_WINDOW_DAYS = 14;

// Repositórios públicos de organizações onde você colabora e deseja exibir nos destaques
const EXTRA_REPOS = ["Finance-SOS/Finance-OS"];

const CURRENT_FOCUS_START_MARKER = "<!-- CURRENT_FOCUS:START -->";
const CURRENT_FOCUS_END_MARKER = "<!-- CURRENT_FOCUS:END -->";
const PROJECTS_START_MARKER = "<!-- PROJECTS:START -->";
const PROJECTS_END_MARKER = "<!-- PROJECTS:END -->";
const ACTIVITY_START_MARKER = "<!-- ACTIVITY:START -->";
const ACTIVITY_END_MARKER = "<!-- ACTIVITY:END -->";
const LAST_UPDATED_START_MARKER = "<!-- LAST_UPDATED:START -->";
const LAST_UPDATED_END_MARKER = "<!-- LAST_UPDATED:END -->";

const IGNORED_REPOS = new Set([USERNAME.toLowerCase()]);

// Cores oficiais do GitHub Linguist (com variantes otimizadas para dark e light)
const LANGUAGE_COLORS = {
  TypeScript: { dark: "#3178C6", light: "#2563EB" },
  JavaScript: { dark: "#F1E05A", light: "#CA8A04" },
  Python: { dark: "#3572A5", light: "#2563EB" },
  C: { dark: "#7C8FA6", light: "#475569" },
  "C++": { dark: "#F34B7D", light: "#DB2777" },
  "C#": { dark: "#22C55E", light: "#15803D" },
  Go: { dark: "#00ADD8", light: "#0891B2" },
  Java: { dark: "#E07B39", light: "#C2410C" },
  HTML: { dark: "#E34C26", light: "#DC2626" },
  CSS: { dark: "#A855F7", light: "#7C3AED" },
  SCSS: { dark: "#C6538C", light: "#BE185D" },
  Shell: { dark: "#89E051", light: "#16A34A" },
  PowerShell: { dark: "#38BDF8", light: "#0284C7" },
  Dockerfile: { dark: "#2496ED", light: "#0284C7" },
  PHP: { dark: "#777BB4", light: "#4F46E5" },
  Ruby: { dark: "#CC342D", light: "#B91C1C" },
  Rust: { dark: "#DEA584", light: "#B45309" },
  Kotlin: { dark: "#A97BFF", light: "#7C3AED" },
  Swift: { dark: "#F05138", light: "#EA580C" },
  Dart: { dark: "#00B4AB", light: "#0D9488" },
  Vue: { dark: "#41B883", light: "#059669" },
  Svelte: { dark: "#FF3E00", light: "#EA580C" },
  SQL: { dark: "#E38C00", light: "#B45309" },
};

// Paletas dos cards SVG para Dark Mode e Light Mode (alinhadas ao banner.svg)
const SVG_THEMES = {
  dark: {
    bgStart: "#070B14",
    bgMid: "#0D1322",
    bgEnd: "#090D16",
    accentStart: "#38BDF8",
    accentMid: "#818CF8",
    accentEnd: "#C084FC",
    borderStart: "#38BDF8",
    borderMid: "#818CF8",
    borderEnd: "#C084FC",
    borderOpacityStart: "0.38",
    borderOpacityMid: "0.18",
    borderOpacityEnd: "0.35",
    glowPrimary: "#38BDF8",
    glowSecondary: "#818CF8",
    glowOpacity: "0.14",
    title: "#38BDF8",
    accentText: "#38BDF8",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    textLegend: "#E2E8F0",
    textMuted: "#94A3B8",
    textSubtle: "#64748B",
    divider: "#1E293B",
    trackBg: "#1E293B",
    ringFill: "#0F172A",
    ringFillOpacity: "0.55",
    iconColor: "#38BDF8",
    flameBg: "#0D1322",
  },
  light: {
    bgStart: "#F8FAFC",
    bgMid: "#F1F5F9",
    bgEnd: "#EEF2FF",
    accentStart: "#0284C7",
    accentMid: "#4F46E5",
    accentEnd: "#9333EA",
    borderStart: "#0284C7",
    borderMid: "#6366F1",
    borderEnd: "#9333EA",
    borderOpacityStart: "0.32",
    borderOpacityMid: "0.20",
    borderOpacityEnd: "0.30",
    glowPrimary: "#38BDF8",
    glowSecondary: "#818CF8",
    glowOpacity: "0.13",
    title: "#0369A1",
    accentText: "#0284C7",
    textPrimary: "#0F172A",
    textSecondary: "#334155",
    textLegend: "#1E293B",
    textMuted: "#475569",
    textSubtle: "#64748B",
    divider: "#CBD5E1",
    trackBg: "#E2E8F0",
    ringFill: "#FFFFFF",
    ringFillOpacity: "0.85",
    iconColor: "#0284C7",
    flameBg: "#F1F5F9",
  },
};

// Normalização de topics vindos do GitHub para exibição limpa
const TOPIC_LABELS = {
  ts: "TypeScript",
  typescript: "TypeScript",
  js: "JavaScript",
  javascript: "JavaScript",
  next: "Next.js",
  nextjs: "Next.js",
  "next-js": "Next.js",
  react: "React",
  reactjs: "React",
  "react-native": "React Native",
  expo: "Expo",
  vite: "Vite",
  css: "CSS",
  css3: "CSS3",
  html: "HTML",
  html5: "HTML5",
  tailwind: "Tailwind CSS",
  tailwindcss: "Tailwind CSS",
  "tailwindcss-v4": "Tailwind CSS",
  bootstrap: "Bootstrap",
  node: "Node.js",
  nodejs: "Node.js",
  express: "Express",
  fastify: "Fastify",
  sqlite: "SQLite",
  mongodb: "MongoDB",
  postgresql: "PostgreSQL",
  postgres: "PostgreSQL",
  typeorm: "TypeORM",
  prisma: "Prisma",
  python: "Python",
  powershell: "PowerShell",
  go: "Go",
  golang: "Go",
  java: "Java",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  docker: "Docker",
  kubernetes: "Kubernetes",
  linux: "Linux",
  android: "Android",
  capacitor: "Capacitor",
  pixijs: "PixiJS",
  zustand: "Zustand",
  vitest: "Vitest",
  zod: "Zod",
  websocket: "WebSocket",
  prometheus: "Prometheus",
  grafana: "Grafana",
  "rest-api": "REST API",
  api: "API",
  tui: "TUI",
  cli: "CLI",
  game: "Game",
  gamedev: "GameDev",
  roguelite: "Roguelite",
  canvas: "Canvas",
};

// Metadados curados para projetos conhecidos (mantém descrições e stacks ricas).
// Novos repositórios públicos são incluídos automaticamente usando os dados da API do GitHub.
const CURATED_PROJECTS = {
  "rafaelmm16.github.io": {
    icon: "🌐",
    title: "Portfólio Pessoal",
    pinned: true,
    description:
      "Portfólio interativo apresentando minha trajetória profissional, formação, certificações e vitrine integrada ao GitHub.",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS"],
  },
  "nightfall-survivors": {
    icon: "🌙",
    title: "Nightfall Survivors",
    description:
      "Jogo roguelite de sobrevivência gótica (estilo Vampire Survivors) com 12 caçadores, 6 mapas procedurais, co-op local, gamepad/APK Android e trilha multi-camada.",
    technologies: ["Next.js", "React", "TypeScript", "PixiJS", "Zustand"],
  },
  "finance-os": {
    icon: "💰",
    title: "Finance OS",
    description:
      "Plataforma full-stack de gestão financeira pessoal com dashboard de receitas e despesas, metas, relatórios e empacotamento Android.",
    technologies: ["React", "TypeScript", "Tailwind CSS", "Express", "MongoDB"],
  },
  infradesk: {
    icon: "🛠️",
    title: "InfraDesk",
    description:
      "Plataforma full-stack de inventário integrado ao Active Directory (CMDB), telemetria/ociosidade de estações e gestão de chamados com SLA, JWT, RBAC e auditoria.",
    technologies: ["Next.js", "TypeScript", "Fastify", "SQLite", "PowerShell"],
  },
  "monitor-de-rede-e-servicos-self-hosted": {
    icon: "📡",
    title: "NetPulse — Monitor de Rede & Serviços",
    description:
      "Monitor self-hosted de infraestrutura (HTTP/HTTPS, ICMP, TCP e SSL) com daemon em Go, dashboard em tempo real via WebSocket, Prometheus/Grafana e alertas via webhook.",
    technologies: ["Go", "Next.js", "TypeScript", "SQLite", "Docker"],
  },
  rocketseat: {
    icon: "🚀",
    title: "Rocketseat Hub",
    description:
      "Monorepositório e portal unificado reunindo 8 projetos de cursos e eventos da Rocketseat (pass.in, Cook App, My Goals, nivo.video, Orders, To-Do List API, Proffy e Ecoleta).",
    technologies: ["Next.js", "TypeScript", "React Native", "Node.js", "Java"],
  },
  college: {
    icon: "🎓",
    title: "College",
    description:
      "Monorepositório e vitrine interativa reunindo os códigos e projetos de 19 disciplinas da graduação em Sistemas de Informação (como SGBus, Recicla Capixaba e Delivery Web App).",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "C", "Python"],
  },
  florescer: {
    icon: "📱",
    title: "Florescer",
    description:
      "Aplicativo mobile offline-first para controle de hábitos diários com streaks, heatmap de constância estilo GitHub, notificações locais e sincronização em nuvem.",
    technologies: [
      "React Native",
      "Expo",
      "TypeScript",
      "Zustand",
      "Node.js",
      "MongoDB",
    ],
  },
  "idlewatch-agent-server": {
    icon: "🖥️",
    title: "Idlewatch Agent Server",
    description:
      "Sistema de monitoramento remoto em tempo real (CPU, memória, processos e tempo ocioso) integrado ao Active Directory (AD) via WinRM/PowerShell com exportação para Google Sheets.",
    technologies: ["Python", "PowerShell", "WinRM", "Active Directory"],
  },
  "web-development": {
    icon: "🎨",
    title: "Web Development",
    description:
      "Diretório interativo com 22 projetos front-end: clones de interfaces (Netflix, YouTube, Pinterest, Apple), landing pages, telas de login, componentes UI e laboratórios JS.",
    technologies: ["HTML5", "CSS3", "JavaScript", "Tailwind CSS", "Bootstrap"],
  },
  "clicker-project": {
    icon: "💻",
    title: "Clicker Project",
    description:
      "Jogo clicker em duas versões no mesmo repositório: versão web com estética Retro Terminal/Cyberpunk (upgrades, prestígio e conquistas) e versão original de terminal em C.",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "C"],
  },
  "go-lang": {
    icon: "🐹",
    title: "Go Lang",
    description:
      "Repositório progressivo de estudos em Go: fundamentos, structs, ponteiros, interfaces, consumo de APIs REST, arquitetura modular e jogo clicker interativo em terminal (TUI).",
    technologies: ["Go", "REST API", "TUI"],
  },
};

function getGitHubHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": `${USERNAME}-readme-updater`,
  };

  if (TOKEN) {
    headers.Authorization = `Bearer ${TOKEN}`;
  }

  return headers;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: options.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      ...getGitHubHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(
      `Falha ao consultar GitHub API (${response.status} ${response.statusText}) em ${url}`
    );
  }

  return response.json();
}

function escapeXml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeMarkdownCell(text) {
  return String(text || "")
    .replace(/\r?\n+/g, " ")
    .replace(/\|/g, "\\|")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .trim();
}

function truncateText(text, maxLength = 72) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

function formatDateBR(dateInput) {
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

function formatDateTimeBR(dateInput) {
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

function formatShortIsoDateBR(isoDate, includeYear = true) {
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

function formatDateRangeBR(startIso, endIso) {
  if (!startIso || !endIso) return "Sem sequência ativa";
  if (startIso === endIso) return formatShortIsoDateBR(startIso, true);
  const sameYear = startIso.slice(0, 4) === endIso.slice(0, 4);
  return `${formatShortIsoDateBR(startIso, !sameYear)} – ${formatShortIsoDateBR(endIso, true)}`;
}

function getRepoShortTitle(repoName) {
  const curated = CURATED_PROJECTS[String(repoName || "").toLowerCase()];
  if (curated?.title) {
    return curated.title.split(" — ")[0].trim();
  }
  return repoName;
}

function formatNumber(value) {
  return new Intl.NumberFormat("pt-BR").format(Number(value) || 0);
}

function formatRepoTitle(name) {
  return name.replace(/[-_]+/g, " ");
}

function normalizeTechLabel(raw) {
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

function normalizeTechs(repo, curated) {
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

function getLanguageColor(langName, themeName, fallback = "#38BDF8") {
  const entry = LANGUAGE_COLORS[langName];
  if (entry) {
    return entry[themeName] || entry.dark;
  }
  return fallback;
}

async function checkDeployStatus(url) {
  const tryRequest = async (method) => {
    const res = await fetch(url, {
      method,
      redirect: "follow",
      signal: AbortSignal.timeout(DEPLOY_CHECK_TIMEOUT_MS),
      headers: {
        "User-Agent": `${USERNAME}-readme-updater`,
      },
    });
    return res.status;
  };

  try {
    let status = await tryRequest("HEAD");
    if (status === 405 || status === 403 || status === 501) {
      status = await tryRequest("GET");
    }
    return status >= 200 && status < 400 ? "online" : "offline";
  } catch {
    return "offline";
  }
}

async function checkDeploysForRepos(repos) {
  const statusMap = new Map();
  const targets = repos.filter(
    (repo) => repo?.homepage && /^https?:\/\//i.test(repo.homepage.trim())
  );

  await Promise.all(
    targets.map(async (repo) => {
      const url = repo.homepage.trim();
      const status = await checkDeployStatus(url);
      statusMap.set(repo.name.toLowerCase(), status);
    })
  );

  return statusMap;
}

function buildLinks(repo, deployStatusMap = null) {
  const links = [];
  const homepage = repo.homepage?.trim();

  if (homepage && /^https?:\/\//i.test(homepage)) {
    const status = deployStatusMap?.get(repo.name.toLowerCase());
    const indicator = status === "online" ? "🟢 " : status === "offline" ? "🔴 " : "";
    links.push(`${indicator}[Deploy](${homepage})`);
  }

  links.push(`[Código](${repo.html_url})`);
  return links.join(" &bull; ");
}

async function fetchUserProfile() {
  return fetchJson(`https://api.github.com/users/${USERNAME}`);
}

async function fetchRepos() {
  return fetchJson(
    `https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=pushed`
  );
}

async function fetchExtraRepos() {
  if (!EXTRA_REPOS.length) return [];

  const results = await Promise.all(
    EXTRA_REPOS.map(async (fullName) => {
      try {
        return await fetchJson(`https://api.github.com/repos/${fullName}`);
      } catch (err) {
        console.warn(`Aviso: falha ao buscar repositório extra ${fullName}:`, err.message);
        return null;
      }
    })
  );

  return results.filter(Boolean);
}

async function fetchRecentCommits() {
  try {
    const data = await fetchJson(
      `https://api.github.com/search/commits?q=author:${encodeURIComponent(
        USERNAME
      )}&sort=author-date&order=desc&per_page=30`
    );

    const items = [];
    for (const entry of data.items || []) {
      const repo = entry.repository;
      const repoName = repo?.name || "";
      if (!repoName || repo?.private || IGNORED_REPOS.has(repoName.toLowerCase())) {
        continue;
      }

      const authorLogin = (entry.author?.login || "").toLowerCase();
      const authorName = (entry.commit?.author?.name || "").toLowerCase();
      if (authorLogin === "github-actions[bot]" || authorName === "github-actions[bot]") {
        continue;
      }

      const firstLine = (entry.commit?.message || "").split(/\r?\n/)[0].trim();
      if (
        !firstLine ||
        /^docs:\s*(daily\s+)?auto-update/i.test(firstLine) ||
        /^merge\s+(branch|pull request|remote-tracking)/i.test(firstLine)
      ) {
        continue;
      }

      const rawDate = entry.commit?.author?.date || entry.commit?.committer?.date;
      const timestamp = new Date(rawDate).getTime();
      if (Number.isNaN(timestamp)) {
        continue;
      }

      const shortSha = (entry.sha || "").slice(0, 7);
      const repoUrl = repo.html_url || `https://github.com/${repo.full_name}`;
      const commitUrl = entry.html_url || `${repoUrl}/commit/${entry.sha}`;

      items.push({
        key: `commit:${entry.sha}`,
        timestamp,
        date: formatDateBR(timestamp),
        action: "📝 Commit",
        repoName,
        repoUrl,
        details: `[\`${shortSha}\`](${commitUrl}) — ${escapeMarkdownCell(
          truncateText(firstLine, 72)
        )}`,
      });
    }

    const parsedTotal = Number(data.total_count);
    const totalCount = Number.isFinite(parsedTotal) ? parsedTotal : null;

    return { ok: true, items, totalCount };
  } catch (err) {
    console.warn("Aviso: falha ao buscar commits recentes:", err.message);
    return { ok: false, items: [], totalCount: null };
  }
}

async function fetchPublicEvents() {
  try {
    const events = await fetchJson(
      `https://api.github.com/users/${encodeURIComponent(
        USERNAME
      )}/events/public?per_page=50`
    );

    const items = [];
    const fallbackPushItems = [];

    for (const event of events || []) {
      const actorLogin = (event.actor?.login || "").toLowerCase();
      if (actorLogin === "github-actions[bot]") {
        continue;
      }

      const fullRepo = event.repo?.name || "";
      const repoName = fullRepo.includes("/") ? fullRepo.split("/")[1] : fullRepo;
      if (!repoName || IGNORED_REPOS.has(repoName.toLowerCase())) {
        continue;
      }

      const timestamp = new Date(event.created_at).getTime();
      if (Number.isNaN(timestamp)) {
        continue;
      }

      const repoUrl = `https://github.com/${fullRepo}`;
      const payload = event.payload || {};

      if (event.type === "PullRequestEvent" && payload.pull_request) {
        let pr = payload.pull_request;
        const prNumber = payload.number || pr.number;
        if (!prNumber) {
          continue;
        }

        const needsPrDetails =
          !pr.title ||
          !pr.html_url ||
          (payload.action === "closed" && typeof pr.merged !== "boolean");

        if (needsPrDetails) {
          try {
            const prApiUrl =
              pr.url || `https://api.github.com/repos/${fullRepo}/pulls/${prNumber}`;
            pr = await fetchJson(prApiUrl);
          } catch (err) {
            console.warn(
              `Aviso: falha ao detalhar PR #${prNumber} em ${fullRepo}:`,
              err.message
            );
          }
        }

        let actionLabel = null;
        if (payload.action === "opened") {
          actionLabel = "🔀 PR aberto";
        } else if (payload.action === "closed" && pr.merged) {
          actionLabel = "🟣 PR mesclado";
        }

        if (actionLabel) {
          const prUrl = pr.html_url || `${repoUrl}/pull/${prNumber}`;
          const prTitle = pr.title || `Pull Request #${prNumber}`;
          items.push({
            key: `pr:${fullRepo}#${prNumber}:${actionLabel}`,
            timestamp,
            date: formatDateBR(timestamp),
            action: actionLabel,
            repoName,
            repoUrl,
            details: `[#${prNumber}](${prUrl}) — ${escapeMarkdownCell(
              truncateText(prTitle, 72)
            )}`,
          });
        }
      } else if (
        event.type === "ReleaseEvent" &&
        payload.action === "published" &&
        payload.release
      ) {
        const release = payload.release;
        const tag = release.tag_name || release.name || "release";
        const releaseUrl =
          release.html_url || `${repoUrl}/releases/tag/${encodeURIComponent(tag)}`;
        items.push({
          key: `release:${fullRepo}:${tag}`,
          timestamp,
          date: formatDateBR(timestamp),
          action: "🏷️ Release",
          repoName,
          repoUrl,
          details: `[${escapeMarkdownCell(tag)}](${releaseUrl}) — ${escapeMarkdownCell(
            truncateText(release.name || `Publicada versão ${tag}`, 72)
          )}`,
        });
      } else if (
        event.type === "CreateEvent" &&
        payload.ref_type === "repository"
      ) {
        items.push({
          key: `create-repo:${fullRepo}`,
          timestamp,
          date: formatDateBR(timestamp),
          action: "✨ Novo repo",
          repoName,
          repoUrl,
          details: "Repositório público criado",
        });
      } else if (
        event.type === "IssuesEvent" &&
        payload.issue &&
        (payload.action === "opened" || payload.action === "closed")
      ) {
        const issue = payload.issue;
        const actionLabel =
          payload.action === "opened" ? "🐛 Issue aberta" : "✅ Issue fechada";
        const issueUrl = issue.html_url || `${repoUrl}/issues/${issue.number}`;
        const issueTitle = issue.title || `Issue #${issue.number}`;
        items.push({
          key: `issue:${fullRepo}#${issue.number}:${payload.action}`,
          timestamp,
          date: formatDateBR(timestamp),
          action: actionLabel,
          repoName,
          repoUrl,
          details: `[#${issue.number}](${issueUrl}) — ${escapeMarkdownCell(
            truncateText(issueTitle, 72)
          )}`,
        });
      } else if (event.type === "PushEvent") {
        const branch = (payload.ref || "").replace(/^refs\/heads\//, "") || "main";
        const commits = Array.isArray(payload.commits) ? payload.commits : [];
        const latestCommit = commits[commits.length - 1];
        const firstLine = (latestCommit?.message || "").split(/\r?\n/)[0].trim();

        if (latestCommit && firstLine && !/^docs:\s*(daily\s+)?auto-update/i.test(firstLine)) {
          const shortSha = (latestCommit.sha || "").slice(0, 7);
          fallbackPushItems.push({
            key: `commit:${latestCommit.sha}`,
            timestamp,
            date: formatDateBR(timestamp),
            action: "📝 Commit",
            repoName,
            repoUrl,
            details: `[\`${shortSha}\`](${repoUrl}/commit/${latestCommit.sha}) — ${escapeMarkdownCell(
              truncateText(firstLine, 72)
            )}`,
          });
        } else if (payload.head) {
          const shortSha = payload.head.slice(0, 7);
          fallbackPushItems.push({
            key: `push:${payload.head}`,
            timestamp,
            date: formatDateBR(timestamp),
            action: "📝 Push",
            repoName,
            repoUrl,
            details: `[\`${shortSha}\`](${repoUrl}/commit/${payload.head}) — Atualização na branch \`${escapeMarkdownCell(
              branch
            )}\``,
          });
        }
      }
    }

    return { ok: true, items, fallbackPushItems };
  } catch (err) {
    console.warn("Aviso: falha ao buscar eventos públicos:", err.message);
    return { ok: false, items: [], fallbackPushItems: [] };
  }
}

async function collectRecentActivity() {
  const [commitsResult, eventsResult] = await Promise.all([
    fetchRecentCommits(),
    fetchPublicEvents(),
  ]);

  const combined = [...eventsResult.items];
  if (commitsResult.items.length > 0) {
    combined.push(...commitsResult.items);
  } else if (eventsResult.fallbackPushItems.length > 0) {
    combined.push(...eventsResult.fallbackPushItems);
  }

  combined.sort((a, b) => b.timestamp - a.timestamp);

  // Remove duplicatas por chave
  const seen = new Set();
  const deduped = [];
  for (const item of combined) {
    if (seen.has(item.key)) continue;
    seen.add(item.key);
    deduped.push(item);
  }

  // Diversifica a lista limitando a MAX_ACTIVITY_PER_REPO itens por repositório,
  // e preenche eventuais vagas restantes caso poucos repositórios tenham atividade.
  const selected = [];
  const overflow = [];
  const perRepoCount = new Map();

  for (const item of deduped) {
    const repoKey = item.repoName.toLowerCase();
    const count = perRepoCount.get(repoKey) || 0;
    if (count < MAX_ACTIVITY_PER_REPO && selected.length < MAX_ACTIVITY) {
      perRepoCount.set(repoKey, count + 1);
      selected.push(item);
    } else {
      overflow.push(item);
    }
  }

  for (const item of overflow) {
    if (selected.length >= MAX_ACTIVITY) break;
    selected.push(item);
  }

  selected.sort((a, b) => b.timestamp - a.timestamp);

  return {
    ok: commitsResult.ok || eventsResult.ok,
    items: selected,
    rawCommits: commitsResult.items,
    totalCommitsCount: commitsResult.totalCount,
  };
}

function buildRecentActivityTable(activityItems) {
  if (!activityItems.length) {
    return "_Nenhuma atividade pública recente encontrada._";
  }

  const lines = [
    "| Data | Ação | Repositório | Detalhes |",
    "| :---: | :--- | :--- | :--- |",
  ];

  for (const item of activityItems) {
    const repoLabel = escapeMarkdownCell(getRepoShortTitle(item.repoName));
    lines.push(
      `| \`${item.date}\` | ${item.action} | [**${repoLabel}**](${item.repoUrl}) | ${item.details} |`
    );
  }

  return lines.join("\n");
}

function buildLastUpdatedFooter(date = new Date()) {
  const formattedDateTime = formatDateTimeBR(date);
  return [
    `<p align="center">`,
    `  <sub>🤖 Atualizado automaticamente via GitHub Actions &bull; Última sincronização: <strong>${formattedDateTime}</strong></sub>`,
    `</p>`,
  ].join("\n");
}

async function fetchGraphQLStats() {
  if (!TOKEN) return null;

  const query = `
    query ($login: String!) {
      user(login: $login) {
        followers { totalCount }
        pullRequests { totalCount }
        issues { totalCount }
        contributionsCollection {
          contributionYears
          totalCommitContributions
          restrictedContributionsCount
        }
        repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) {
          totalCount
          nodes {
            name
            stargazerCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
        }
      }
    }
  `;

  try {
    const payload = await fetchJson("https://api.github.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { login: USERNAME } }),
    });

    if (payload.errors?.length || !payload.data?.user) {
      return null;
    }

    return payload.data.user;
  } catch (err) {
    console.warn("Aviso: fallback para REST API (GraphQL indisponível):", err.message);
    return null;
  }
}

async function fetchRestSearchCount(endpoint) {
  try {
    const data = await fetchJson(endpoint);
    return Number(data.total_count);
  } catch (err) {
    console.warn(`Aviso: falha ao consultar ${endpoint}:`, err.message);
    return null;
  }
}

function computeStreakMetrics(dayCountsMap, totalContributions, createdAtIso) {
  const sortedDays = Array.from(dayCountsMap.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  );

  let longestStreak = 0;
  let longestStart = "";
  let longestEnd = "";
  let run = 0;
  let runStart = "";

  for (const [isoDay, count] of sortedDays) {
    if (count > 0) {
      if (run === 0) runStart = isoDay;
      run += 1;
      if (run >= longestStreak) {
        longestStreak = run;
        longestStart = runStart;
        longestEnd = isoDay;
      }
    } else {
      run = 0;
    }
  }

  const todayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
  }).format(new Date());
  const yesterdayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
  }).format(new Date(Date.now() - 86_400_000));
  // O calendário do GitHub usa UTC: entre 21h e 23h59 BRT já é o dia seguinte em UTC.
  const utcTodayIso = new Date().toISOString().slice(0, 10);

  let currentStreak = 0;
  let currentStart = "";
  let currentEnd = "";

  const anchor =
    utcTodayIso > todayIso && (dayCountsMap.get(utcTodayIso) || 0) > 0
      ? utcTodayIso
      : (dayCountsMap.get(todayIso) || 0) > 0
        ? todayIso
        : (dayCountsMap.get(yesterdayIso) || 0) > 0
          ? yesterdayIso
          : "";

  if (anchor) {
    currentEnd = anchor;
    let cursor = new Date(`${anchor}T12:00:00Z`);
    while ((dayCountsMap.get(cursor.toISOString().slice(0, 10)) || 0) > 0) {
      currentStart = cursor.toISOString().slice(0, 10);
      currentStreak += 1;
      cursor = new Date(cursor.getTime() - 86_400_000);
    }
  }

  const createdIso = createdAtIso
    ? new Date(createdAtIso).toISOString().slice(0, 10)
    : "2018-06-02";

  // Últimos ACTIVITY_GRAPH_DAYS dias para o gráfico de atividade SVG
  const graphEndIso =
    utcTodayIso > todayIso && (dayCountsMap.get(utcTodayIso) || 0) > 0
      ? utcTodayIso
      : todayIso;
  const recentDays = [];
  const endCursor = new Date(`${graphEndIso}T12:00:00Z`);
  for (let i = ACTIVITY_GRAPH_DAYS - 1; i >= 0; i -= 1) {
    const d = new Date(endCursor.getTime() - i * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    recentDays.push({
      date: iso,
      count: dayCountsMap.get(iso) || 0,
    });
  }

  return {
    totalContributions,
    totalRange: `${formatShortIsoDateBR(createdIso, true)} – Presente`,
    currentStreak,
    currentRange: formatDateRangeBR(currentStart, currentEnd),
    longestStreak,
    longestRange: formatDateRangeBR(longestStart, longestEnd),
    recentDays,
  };
}

async function collectContributionStreak(user, graphqlYears = null) {
  const createdYear = user.created_at
    ? new Date(user.created_at).getUTCFullYear()
    : 2018;
  const currentYear = new Date().getUTCFullYear();
  const years =
    Array.isArray(graphqlYears) && graphqlYears.length > 0
      ? [...graphqlYears].sort((a, b) => a - b)
      : Array.from(
          { length: currentYear - createdYear + 1 },
          (_, idx) => createdYear + idx
        );

  // 1) Tenta GraphQL (quando GITHUB_TOKEN está disponível no Actions)
  if (TOKEN) {
    try {
      const yearFields = years
        .map(
          (year) => `
        y${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }`
        )
        .join("\n");

      const query = `query ($login: String!) { user(login: $login) { ${yearFields} } }`;
      const payload = await fetchJson("https://api.github.com/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { login: USERNAME } }),
      });

      if (!payload.errors?.length && payload.data?.user) {
        let total = 0;
        const dayCounts = new Map();
        for (const year of years) {
          const cal = payload.data.user[`y${year}`]?.contributionCalendar;
          if (!cal) continue;
          total += cal.totalContributions || 0;
          for (const week of cal.weeks || []) {
            for (const day of week.contributionDays || []) {
              dayCounts.set(day.date, day.contributionCount || 0);
            }
          }
        }

        if (dayCounts.size > 0) {
          return {
            ok: true,
            exactDailyCounts: true,
            username: user.login || USERNAME,
            ...computeStreakMetrics(dayCounts, total, user.created_at),
          };
        }
      }
    } catch (err) {
      console.warn("Aviso: falha ao obter streak via GraphQL, usando fallback HTML:", err.message);
    }
  }

  // 2) Fallback público via calendário HTML de contribuições do GitHub
  try {
    const htmlResults = await Promise.all(
      years.map(async (year) => {
        const res = await fetch(
          `https://github.com/users/${encodeURIComponent(
            USERNAME
          )}/contributions?from=${year}-01-01&to=${year}-12-31`,
          {
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            headers: {
              "User-Agent": `${USERNAME}-readme-updater`,
              Accept: "text/html",
            },
          }
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} no calendário de ${year}`);
        }
        return res.text();
      })
    );

    let total = 0;
    const dayCounts = new Map();

    for (const html of htmlResults) {
      const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+\d{4}/i);
      if (totalMatch) {
        total += Number(totalMatch[1].replace(/,/g, "")) || 0;
      }
      for (const match of html.matchAll(
        /data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d+)"/g
      )) {
        dayCounts.set(match[1], Number(match[2]) || 0);
      }
    }

    if (dayCounts.size === 0) {
      return { ok: false };
    }

    return {
      ok: true,
      exactDailyCounts: false,
      username: user.login || USERNAME,
      ...computeStreakMetrics(dayCounts, total, user.created_at),
    };
  } catch (err) {
    console.warn("Aviso: falha ao coletar streak de contribuições:", err.message);
    return { ok: false };
  }
}

async function collectGitHubStats(
  user,
  repos,
  graphqlData,
  totalCommitsFromSearch = null
) {
  const ownPublicRepos = repos.filter((r) => !r.fork && !r.private);

  const totalCommitsRest =
    totalCommitsFromSearch !== null
      ? totalCommitsFromSearch
      : await fetchRestSearchCount(
          `https://api.github.com/search/commits?q=author:${encodeURIComponent(USERNAME)}`
        );

  let totalPRs = null;
  let totalStars = 0;
  let totalCommits = totalCommitsRest;
  let languagesComplete = true;
  const languageMap = new Map();

  if (graphqlData) {
    const yearCommits =
      (graphqlData.contributionsCollection?.totalCommitContributions || 0) +
      (graphqlData.contributionsCollection?.restrictedContributionsCount || 0);
    totalCommits = Math.max(totalCommitsRest ?? 0, yearCommits);
    totalPRs = graphqlData.pullRequests?.totalCount ?? 0;

    for (const repo of graphqlData.repositories?.nodes || []) {
      totalStars += repo.stargazerCount || 0;
      for (const edge of repo.languages?.edges || []) {
        const name = edge.node?.name;
        const size = edge.size || 0;
        if (!name || size <= 0) continue;
        const prev = languageMap.get(name) || {
          bytes: 0,
          count: 0,
          color: edge.node?.color || "#38BDF8",
        };
        prev.bytes += size;
        prev.count += 1;
        languageMap.set(name, prev);
      }
    }
  } else {
    totalStars = ownPublicRepos.reduce(
      (sum, r) => sum + (r.stargazers_count || 0),
      0
    );
    totalPRs = await fetchRestSearchCount(
      `https://api.github.com/search/issues?q=author:${encodeURIComponent(USERNAME)}+type:pr`
    );

    const langResults = await Promise.all(
      ownPublicRepos.map(async (repo) => {
        try {
          return { ok: true, data: await fetchJson(repo.languages_url) };
        } catch (err) {
          console.warn(
            `Aviso: falha ao obter linguagens de ${repo.name}:`,
            err.message
          );
          return { ok: false, data: {} };
        }
      })
    );

    languagesComplete = langResults.every((item) => item.ok);

    for (const { data: langs } of langResults) {
      for (const [name, size] of Object.entries(langs)) {
        if (!size || size <= 0) continue;
        const prev = languageMap.get(name) || {
          bytes: 0,
          count: 0,
          color: "#38BDF8",
        };
        prev.bytes += size;
        prev.count += 1;
        languageMap.set(name, prev);
      }
    }
  }

  // Ponderação balanceada (bytes^0.5 * repos^0.5), evitando que arquivos grandes
  // de um único repositório distorçam o ecossistema principal de linguagens.
  const rankedLangs = Array.from(languageMap.entries())
    .map(([name, info]) => ({
      name,
      bytes: info.bytes,
      count: info.count,
      fallbackColor: info.color || "#38BDF8",
      score: Math.sqrt(info.bytes * info.count),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_LANGS_COUNT);

  const totalScore =
    rankedLangs.reduce((sum, item) => sum + item.score, 0) || 1;

  const topLanguages = rankedLangs.map((item) => ({
    ...item,
    percent: (item.score / totalScore) * 100,
  }));

  const createdYear = user.created_at
    ? new Date(user.created_at).getUTCFullYear()
    : 2018;

  const statsComplete = totalCommits !== null && totalPRs !== null;

  return {
    username: user.login || USERNAME,
    createdYear,
    totalCommits: totalCommits ?? 0,
    publicRepos: user.public_repos ?? repos.length,
    ownRepos: ownPublicRepos.length,
    totalPRs: totalPRs ?? 0,
    totalStars,
    followers: user.followers ?? 0,
    topLanguages,
    statsComplete,
    languagesComplete: languagesComplete && topLanguages.length > 0,
  };
}

function buildGitHubStatsSvg(stats, themeName = "dark") {
  const t = SVG_THEMES[themeName] || SVG_THEMES.dark;
  const suffix = themeName === "light" ? "Light" : "";
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const activityRatio = Math.min(
    0.92,
    Math.max(0.35, Math.log10(Math.max(stats.totalCommits, 10) + 1) / 3.2)
  );
  const dashOffset = (circumference * (1 - activityRatio)).toFixed(2);

  const rows = [
    {
      label: "Repositórios Públicos",
      value: formatNumber(stats.publicRepos),
      icon: `<path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8Z"/>`,
    },
    {
      label: "Projetos Autorais",
      value: formatNumber(stats.ownRepos),
      icon: `<path d="M4.72 3.22a.75.75 0 0 1 1.06 0l3.5 3.5a.75.75 0 0 1 0 1.06l-3.5 3.5a.75.75 0 0 1-1.06-1.06L7.69 7.25 4.72 4.28a.75.75 0 0 1 0-1.06Zm5.53 8.03a.75.75 0 0 0 0 1.5h3.5a.75.75 0 0 0 0-1.5h-3.5Z"/>`,
    },
    {
      label: "Pull Requests",
      value: formatNumber(stats.totalPRs),
      icon: `<path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354Z"/>`,
    },
    {
      label: "Estrelas Recebidas",
      value: formatNumber(stats.totalStars),
      icon: `<path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>`,
    },
    {
      label: "Seguidores",
      value: formatNumber(stats.followers),
      icon: `<path d="M2 5.5a3.5 3.5 0 1 1 5.898 2.549 5.508 5.508 0 0 1 3.034 4.084.75.75 0 1 1-1.482.235 4 4 0 0 0-7.9 0 .75.75 0 0 1-1.482-.236A5.507 5.507 0 0 1 3.102 8.05 3.493 3.493 0 0 1 2 5.5ZM11 4a3.001 3.001 0 0 1 2.22 5.018 5.01 5.01 0 0 1 2.56 3.012.749.749 0 0 1-.885.954.752.752 0 0 1-.549-.514 3.507 3.507 0 0 0-2.522-2.372.75.75 0 0 1-.574-.73v-.352a.75.75 0 0 1 .416-.672A1.5 1.5 0 0 0 11 5.5.75.75 0 0 1 11 4Z"/>`,
    },
  ];

  const rowsMarkup = rows
    .map((row, idx) => {
      const y = 66 + idx * 25;
      return `
    <g transform="translate(24, ${y - 12})">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="${t.iconColor}">
        ${row.icon}
      </svg>
      <text x="24" y="11.5" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="500" fill="${t.textSecondary}">
        ${escapeXml(row.label)}
      </text>
      <text x="256" y="11.5" text-anchor="end" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="13.5" font-weight="700" fill="${t.textPrimary}">
        ${escapeXml(row.value)}
      </text>
    </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 195" width="460" height="195" role="img" aria-label="Estatísticas do GitHub de ${escapeXml(stats.username)}">
  <defs>
    <linearGradient id="statsBg${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgStart}" />
      <stop offset="55%" stop-color="${t.bgMid}" />
      <stop offset="100%" stop-color="${t.bgEnd}" />
    </linearGradient>
    <linearGradient id="statsAccent${suffix}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accentStart}" />
      <stop offset="55%" stop-color="${t.accentMid}" />
      <stop offset="100%" stop-color="${t.accentEnd}" />
    </linearGradient>
    <linearGradient id="statsBorder${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.borderStart}" stop-opacity="${t.borderOpacityStart}" />
      <stop offset="50%" stop-color="${t.borderMid}" stop-opacity="${t.borderOpacityMid}" />
      <stop offset="100%" stop-color="${t.borderEnd}" stop-opacity="${t.borderOpacityEnd}" />
    </linearGradient>
    <radialGradient id="statsGlow${suffix}" cx="84%" cy="55%" r="42%">
      <stop offset="0%" stop-color="${t.glowPrimary}" stop-opacity="${t.glowOpacity}" />
      <stop offset="100%" stop-color="${t.glowPrimary}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="460" height="195" rx="14" fill="url(#statsBg${suffix})" />
  <rect width="460" height="195" rx="14" fill="url(#statsGlow${suffix})" />
  <rect x="0.75" y="0.75" width="458.5" height="193.5" rx="13.25" fill="none" stroke="url(#statsBorder${suffix})" stroke-width="1.2" />
  <rect x="24" y="0" width="128" height="2.5" rx="1.25" fill="url(#statsAccent${suffix})" />

  <text x="24" y="34" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="${t.title}" letter-spacing="0.1">
    Estatísticas do GitHub
  </text>

  <line x1="306" y1="50" x2="306" y2="170" stroke="${t.divider}" stroke-width="1" />

  ${rowsMarkup}

  <!-- Commits Ring -->
  <g transform="translate(383, 102)">
    <circle cx="0" cy="0" r="${radius}" fill="${t.ringFill}" fill-opacity="${t.ringFillOpacity}" stroke="${t.trackBg}" stroke-width="6" />
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="url(#statsAccent${suffix})" stroke-width="6" stroke-linecap="round"
      stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)" />
    <text x="0" y="-4" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="${t.textPrimary}">
      ${escapeXml(formatNumber(stats.totalCommits))}
    </text>
    <text x="0" y="15" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="9.5" font-weight="700" fill="${t.accentText}" letter-spacing="1.1">
      COMMITS
    </text>
  </g>

  <text x="383" y="172" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="500" fill="${t.textSubtle}">
    no GitHub desde ${escapeXml(stats.createdYear)}
  </text>
</svg>
`;
}

function buildTopLangsSvg(stats, themeName = "dark") {
  const t = SVG_THEMES[themeName] || SVG_THEMES.dark;
  const suffix = themeName === "light" ? "Light" : "";
  const barX = 24;
  const barY = 54;
  const barWidth = 332;
  const barHeight = 10;

  let currentX = barX;
  const segmentsMarkup = stats.topLanguages
    .map((lang, idx) => {
      const color = getLanguageColor(lang.name, themeName, lang.fallbackColor);
      const isLast = idx === stats.topLanguages.length - 1;
      const segWidth = isLast
        ? Math.max(0, barX + barWidth - currentX)
        : (lang.percent / 100) * barWidth;
      const rect = `<rect x="${currentX.toFixed(2)}" y="${barY}" width="${segWidth.toFixed(2)}" height="${barHeight}" fill="${escapeXml(color)}" />`;
      currentX += segWidth;
      return rect;
    })
    .join("\n      ");

  const legendMarkup = stats.topLanguages
    .map((lang, idx) => {
      const color = getLanguageColor(lang.name, themeName, lang.fallbackColor);
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = col === 0 ? 24 : 198;
      const y = 95 + row * 31;
      const pctText = `${lang.percent.toFixed(1).replace(".", ",")}%`;

      return `
    <g transform="translate(${x}, ${y})">
      <circle cx="5" cy="-4.5" r="4.5" fill="${escapeXml(color)}" />
      <text x="16" y="0" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600" fill="${t.textLegend}">
        ${escapeXml(lang.name)}
      </text>
      <text x="156" y="0" text-anchor="end" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="500" fill="${t.textMuted}">
        ${escapeXml(pctText)}
      </text>
    </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 195" width="380" height="195" role="img" aria-label="Linguagens mais utilizadas por ${escapeXml(stats.username)}">
  <defs>
    <linearGradient id="langsBg${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgStart}" />
      <stop offset="55%" stop-color="${t.bgMid}" />
      <stop offset="100%" stop-color="${t.bgEnd}" />
    </linearGradient>
    <linearGradient id="langsAccent${suffix}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accentStart}" />
      <stop offset="55%" stop-color="${t.accentMid}" />
      <stop offset="100%" stop-color="${t.accentEnd}" />
    </linearGradient>
    <linearGradient id="langsBorder${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.borderStart}" stop-opacity="${t.borderOpacityStart}" />
      <stop offset="50%" stop-color="${t.borderMid}" stop-opacity="${t.borderOpacityMid}" />
      <stop offset="100%" stop-color="${t.borderEnd}" stop-opacity="${t.borderOpacityEnd}" />
    </linearGradient>
    <radialGradient id="langsGlow${suffix}" cx="18%" cy="22%" r="45%">
      <stop offset="0%" stop-color="${t.glowSecondary}" stop-opacity="${t.glowOpacity}" />
      <stop offset="100%" stop-color="${t.glowSecondary}" stop-opacity="0" />
    </radialGradient>
    <clipPath id="progressBarClip${suffix}">
      <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" />
    </clipPath>
  </defs>

  <rect width="380" height="195" rx="14" fill="url(#langsBg${suffix})" />
  <rect width="380" height="195" rx="14" fill="url(#langsGlow${suffix})" />
  <rect x="0.75" y="0.75" width="378.5" height="193.5" rx="13.25" fill="none" stroke="url(#langsBorder${suffix})" stroke-width="1.2" />
  <rect x="24" y="0" width="128" height="2.5" rx="1.25" fill="url(#langsAccent${suffix})" />

  <text x="24" y="34" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="${t.title}" letter-spacing="0.1">
    Linguagens Mais Utilizadas
  </text>

  <!-- Stacked Language Progress Bar -->
  <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" fill="${t.trackBg}" />
  <g clip-path="url(#progressBarClip${suffix})">
      ${segmentsMarkup}
  </g>

  <!-- Legend -->
  ${legendMarkup}

  <text x="24" y="180" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="10.5" fill="${t.textSubtle}">
    Distribuição ponderada entre ${escapeXml(stats.ownRepos)} repositórios públicos autorais
  </text>
</svg>
`;
}

function buildGitHubStreakSvg(streak, themeName = "dark") {
  const t = SVG_THEMES[themeName] || SVG_THEMES.dark;
  const suffix = themeName === "light" ? "Light" : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 495 195" width="495" height="195" role="img" aria-label="Sequência de contribuições no GitHub de ${escapeXml(streak.username)}">
  <defs>
    <linearGradient id="streakBg${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgStart}" />
      <stop offset="55%" stop-color="${t.bgMid}" />
      <stop offset="100%" stop-color="${t.bgEnd}" />
    </linearGradient>
    <linearGradient id="streakAccent${suffix}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accentStart}" />
      <stop offset="55%" stop-color="${t.accentMid}" />
      <stop offset="100%" stop-color="${t.accentEnd}" />
    </linearGradient>
    <linearGradient id="streakBorder${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.borderStart}" stop-opacity="${t.borderOpacityStart}" />
      <stop offset="50%" stop-color="${t.borderMid}" stop-opacity="${t.borderOpacityMid}" />
      <stop offset="100%" stop-color="${t.borderEnd}" stop-opacity="${t.borderOpacityEnd}" />
    </linearGradient>
    <radialGradient id="streakGlow${suffix}" cx="50%" cy="38%" r="42%">
      <stop offset="0%" stop-color="${t.glowPrimary}" stop-opacity="${t.glowOpacity}" />
      <stop offset="100%" stop-color="${t.glowPrimary}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="495" height="195" rx="14" fill="url(#streakBg${suffix})" />
  <rect width="495" height="195" rx="14" fill="url(#streakGlow${suffix})" />
  <rect x="0.75" y="0.75" width="493.5" height="193.5" rx="13.25" fill="none" stroke="url(#streakBorder${suffix})" stroke-width="1.2" />
  <rect x="183.5" y="0" width="128" height="2.5" rx="1.25" fill="url(#streakAccent${suffix})" />

  <!-- Dividers -->
  <line x1="165" y1="30" x2="165" y2="165" stroke="${t.divider}" stroke-width="1" />
  <line x1="330" y1="30" x2="330" y2="165" stroke="${t.divider}" stroke-width="1" />

  <!-- Left: Total Contributions -->
  <g transform="translate(82.5, 0)" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif">
    <text x="0" y="80" font-size="30" font-weight="800" fill="${t.textPrimary}">
      ${escapeXml(formatNumber(streak.totalContributions))}
    </text>
    <text x="0" y="112" font-size="13" font-weight="600" fill="${t.textSecondary}">
      Total de Contribuições
    </text>
    <text x="0" y="136" font-size="11" font-weight="500" fill="${t.textSubtle}">
      ${escapeXml(streak.totalRange)}
    </text>
  </g>

  <!-- Center: Current Streak -->
  <g transform="translate(247.5, 0)" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif">
    <circle cx="0" cy="70" r="38" fill="${t.ringFill}" fill-opacity="${t.ringFillOpacity}" stroke="url(#streakAccent${suffix})" stroke-width="5" />
    <!-- Top notch mask for flame icon -->
    <circle cx="0" cy="31" r="11" fill="${t.flameBg}" />
    <g transform="translate(-8, 22)">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="${t.accentText}">
        <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z"/>
      </svg>
    </g>
    <text x="0" y="80" font-size="28" font-weight="800" fill="${t.textPrimary}">
      ${escapeXml(formatNumber(streak.currentStreak))}
    </text>
    <text x="0" y="135" font-size="13.5" font-weight="700" fill="${t.accentText}">
      Sequência Atual
    </text>
    <text x="0" y="158" font-size="11" font-weight="500" fill="${t.textSubtle}">
      ${escapeXml(streak.currentRange)}
    </text>
  </g>

  <!-- Right: Longest Streak -->
  <g transform="translate(412.5, 0)" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif">
    <text x="0" y="80" font-size="30" font-weight="800" fill="${t.textPrimary}">
      ${escapeXml(formatNumber(streak.longestStreak))}
    </text>
    <text x="0" y="112" font-size="13" font-weight="600" fill="${t.textSecondary}">
      Maior Sequência
    </text>
    <text x="0" y="136" font-size="11" font-weight="500" fill="${t.textSubtle}">
      ${escapeXml(streak.longestRange)}
    </text>
  </g>
</svg>
`;
}

function buildActivityGraphSvg(streak, themeName = "dark") {
  const t = SVG_THEMES[themeName] || SVG_THEMES.dark;
  const suffix = themeName === "light" ? "Light" : "";
  const days = streak.recentDays || [];

  const width = 856;
  const height = 215;
  const chartLeft = 44;
  const chartRight = 824;
  const chartTop = 64;
  const chartBottom = 162;
  const chartWidth = chartRight - chartLeft;
  const chartHeight = chartBottom - chartTop;

  const counts = days.map((d) => d.count);
  const rawMax = Math.max(1, ...counts);
  const yMax = streak.exactDailyCounts ? Math.max(4, Math.ceil(rawMax * 1.15)) : 4;
  const total30d = counts.reduce((sum, n) => sum + n, 0);
  const activeDays = counts.filter((n) => n > 0).length;
  const peakCount = Math.max(0, ...counts);

  const summaryText = streak.exactDailyCounts
    ? `${formatNumber(total30d)} contribuições • pico: ${formatNumber(peakCount)}/dia`
    : `${activeDays} de ${days.length} dias ativos`;

  const points = days.map((d, idx) => {
    const ratioX = days.length > 1 ? idx / (days.length - 1) : 0;
    const x = chartLeft + ratioX * chartWidth;
    const y = chartBottom - (d.count / yMax) * chartHeight;
    return { x, y, date: d.date, count: d.count };
  });

  // Curva suave (Catmull-Rom -> Bézier cúbica) com clamp na linha de base
  let linePath = "";
  let areaPath = "";
  if (points.length > 0) {
    linePath = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 0; i < points.length - 1; i += 1) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.min(chartBottom, Math.max(chartTop, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.min(chartBottom, Math.max(chartTop, p2.y - (p3.y - p1.y) / 6));

      linePath += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${chartBottom.toFixed(2)} L ${points[0].x.toFixed(2)} ${chartBottom.toFixed(2)} Z`;
  }

  // Linhas de grade horizontais
  const gridLevels = [0, 0.5, 1];
  const gridMarkup = gridLevels
    .map((lvl) => {
      const y = chartBottom - lvl * chartHeight;
      const label = streak.exactDailyCounts
        ? String(Math.round(lvl * yMax))
        : lvl === 0
          ? "0"
          : lvl === 1
            ? "Alto"
            : "Méd";
      return `
    <line x1="${chartLeft}" y1="${y.toFixed(1)}" x2="${chartRight}" y2="${y.toFixed(1)}" stroke="${t.divider}" stroke-width="1" stroke-dasharray="${lvl === 0 ? "none" : "3 4"}" opacity="${lvl === 0 ? "0.9" : "0.65"}" />
    <text x="${chartLeft - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="10" fill="${t.textSubtle}">${escapeXml(label)}</text>`;
    })
    .join("");

  // Rótulos do eixo X a cada 5 dias + último dia
  const tickIndices = new Set();
  for (let i = 0; i < points.length; i += 5) tickIndices.add(i);
  if (points.length > 1) tickIndices.add(points.length - 1);

  const xTicksMarkup = Array.from(tickIndices)
    .sort((a, b) => a - b)
    .map((idx) => {
      const pt = points[idx];
      const anchor = idx === 0 ? "start" : idx === points.length - 1 ? "end" : "middle";
      return `
    <text x="${pt.x.toFixed(1)}" y="${chartBottom + 18}" text-anchor="${anchor}" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="10.5" fill="${t.textSubtle}">${escapeXml(formatShortIsoDateBR(pt.date, false))}</text>`;
    })
    .join("");

  // Pontos destacados nos dias ativos
  const dotsMarkup = points
    .filter((pt) => pt.count > 0)
    .map((pt) => {
      const isPeak = pt.count === peakCount && peakCount > 0;
      const r = isPeak ? 4.2 : 2.8;
      return `<circle cx="${pt.x.toFixed(2)}" cy="${pt.y.toFixed(2)}" r="${r}" fill="${isPeak ? t.accentEnd : t.accentStart}" stroke="${t.bgMid}" stroke-width="1.5" />`;
    })
    .join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Gráfico de atividade dos últimos ${days.length} dias de ${escapeXml(streak.username)}">
  <defs>
    <linearGradient id="actBg${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgStart}" />
      <stop offset="55%" stop-color="${t.bgMid}" />
      <stop offset="100%" stop-color="${t.bgEnd}" />
    </linearGradient>
    <linearGradient id="actAccent${suffix}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accentStart}" />
      <stop offset="55%" stop-color="${t.accentMid}" />
      <stop offset="100%" stop-color="${t.accentEnd}" />
    </linearGradient>
    <linearGradient id="actArea${suffix}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${t.accentStart}" stop-opacity="0.34" />
      <stop offset="65%" stop-color="${t.accentMid}" stop-opacity="0.10" />
      <stop offset="100%" stop-color="${t.accentEnd}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="actBorder${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.borderStart}" stop-opacity="${t.borderOpacityStart}" />
      <stop offset="50%" stop-color="${t.borderMid}" stop-opacity="${t.borderOpacityMid}" />
      <stop offset="100%" stop-color="${t.borderEnd}" stop-opacity="${t.borderOpacityEnd}" />
    </linearGradient>
    <radialGradient id="actGlow${suffix}" cx="78%" cy="24%" r="42%">
      <stop offset="0%" stop-color="${t.glowSecondary}" stop-opacity="${t.glowOpacity}" />
      <stop offset="100%" stop-color="${t.glowSecondary}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="${width}" height="${height}" rx="14" fill="url(#actBg${suffix})" />
  <rect width="${width}" height="${height}" rx="14" fill="url(#actGlow${suffix})" />
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="13.25" fill="none" stroke="url(#actBorder${suffix})" stroke-width="1.2" />
  <rect x="24" y="0" width="128" height="2.5" rx="1.25" fill="url(#actAccent${suffix})" />

  <text x="24" y="34" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="${t.title}" letter-spacing="0.1">
    Atividade nos Últimos ${days.length} Dias
  </text>
  <text x="${chartRight}" y="34" text-anchor="end" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="600" fill="${t.textMuted}">
    ${escapeXml(summaryText)}
  </text>

  <!-- Grid -->
  ${gridMarkup}

  <!-- Area & Smooth Line -->
  <path d="${areaPath}" fill="url(#actArea${suffix})" />
  <path d="${linePath}" fill="none" stroke="url(#actAccent${suffix})" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />

  <!-- Active Day Points -->
  ${dotsMarkup}

  <!-- X-Axis Ticks -->
  ${xTicksMarkup}

  <text x="24" y="200" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="10.5" fill="${t.textSubtle}">
    Ritmo diário de contribuições no GitHub (fuso de Brasília)
  </text>
</svg>
`;
}

function selectFeaturedRepos(repos) {
  const activeRepos = repos.filter(
    (repo) =>
      !repo.fork &&
      !repo.archived &&
      !repo.private &&
      !IGNORED_REPOS.has(repo.name.toLowerCase())
  );

  activeRepos.sort((a, b) => {
    const curatedA = CURATED_PROJECTS[a.name.toLowerCase()];
    const curatedB = CURATED_PROJECTS[b.name.toLowerCase()];

    if (curatedA?.pinned && !curatedB?.pinned) return -1;
    if (!curatedA?.pinned && curatedB?.pinned) return 1;

    return new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime();
  });

  return activeRepos.slice(0, MAX_PROJECTS);
}

function buildProjectsTable(selectedRepos, deployStatusMap = null) {
  const lines = [
    "| Projeto | Descrição | Tecnologias | Links |",
    "| :--- | :--- | :--- | :---: |",
  ];

  for (const repo of selectedRepos) {
    const curated = CURATED_PROJECTS[repo.name.toLowerCase()];
    const icon = curated?.icon || "📦";
    const title = curated?.title || formatRepoTitle(repo.name);
    const description = escapeMarkdownCell(
      curated?.description ||
        repo.description ||
        "Projeto desenvolvido e disponível no GitHub."
    );
    const techs = normalizeTechs(repo, curated)
      .map((t) => `\`${escapeMarkdownCell(t)}\``)
      .join(" ");
    const links = buildLinks(repo, deployStatusMap);

    lines.push(
      `| **${icon} ${escapeMarkdownCell(title)}** | ${description} | ${techs} | ${links} |`
    );
  }

  return lines.join("\n");
}

function buildCurrentFocusSection(rawCommits, projectRepos, deployStatusMap = null) {
  if (!rawCommits?.length) {
    return null;
  }

  const cutoff = Date.now() - CURRENT_FOCUS_WINDOW_DAYS * 86_400_000;
  const recentWindow = rawCommits.filter((c) => c.timestamp >= cutoff);
  const pool = recentWindow.length > 0 ? recentWindow : rawCommits;

  const grouped = new Map();
  for (const commit of pool) {
    const key = commit.repoName.toLowerCase();
    const existing = grouped.get(key) || {
      repoName: commit.repoName,
      repoUrl: commit.repoUrl,
      count: 0,
      latest: commit,
    };
    existing.count += 1;
    if (commit.timestamp > existing.latest.timestamp) {
      existing.latest = commit;
    }
    grouped.set(key, existing);
  }

  const top = Array.from(grouped.values()).sort(
    (a, b) => b.count - a.count || b.latest.timestamp - a.latest.timestamp
  )[0];

  if (!top) return null;

  const repoKey = top.repoName.toLowerCase();
  const curated = CURATED_PROJECTS[repoKey];
  const repoObj = projectRepos.find((r) => r.name.toLowerCase() === repoKey);
  const icon = curated?.icon || "🚀";
  const title = curated?.title || formatRepoTitle(top.repoName);
  const techs = repoObj
    ? normalizeTechs(repoObj, curated).slice(0, 5)
    : curated?.technologies?.slice(0, 5) || [];
  const techBadges = techs.map((t) => `\`${escapeMarkdownCell(t)}\``).join(" ");

  const countSuffix =
    recentWindow.length > 0 && top.count > 1
      ? ` _(${top.count} commits nos últimos ${CURRENT_FOCUS_WINDOW_DAYS} dias)_`
      : "";

  const homepage = repoObj?.homepage?.trim();
  let deploySegment = "";
  if (homepage && /^https?:\/\//i.test(homepage)) {
    const status = deployStatusMap?.get(repoKey);
    const dot = status === "online" ? "🟢 " : status === "offline" ? "🔴 " : "";
    deploySegment = ` &bull; ${dot}[Ver Deploy](${homepage})`;
  }

  return [
    `> **🎯 Foco Atual:** ${icon} [**${escapeMarkdownCell(title)}**](${top.repoUrl})${countSuffix}${techBadges ? ` — ${techBadges}` : ""}`,
    `>`,
    `> Último commit em \`${top.latest.date}\`: ${top.latest.details}${deploySegment}`,
  ].join("\n");
}

function replaceSection(content, startMarker, endMarker, body, eol) {
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.lastIndexOf(endMarker);

  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(
      `Marcadores ${startMarker} e ${endMarker} não encontrados no README.md.`
    );
  }

  const normalizedBody = body.replace(/\r?\n/g, eol);
  const before = content.slice(0, startIdx + startMarker.length);
  const after = content.slice(endIdx);
  return `${before}${eol}${normalizedBody}${eol}${after}`;
}

function writeFileIfChanged(filePath, content) {
  const current = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  if (current === content) {
    return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
  return true;
}

async function main() {
  const readmePath = path.resolve(process.cwd(), "README.md");
  const assetsDir = path.resolve(process.cwd(), "assets");
  const currentContent = fs.readFileSync(readmePath, "utf8");
  const eol = currentContent.includes("\r\n") ? "\r\n" : "\n";

  // Fase 1: perfil, repositórios, repos extras de orgs, GraphQL base e atividade recente em paralelo
  const [user, repos, extraRepos, graphqlData, recentActivity] = await Promise.all([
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
    : (console.warn("Aviso: mantendo github-stats*.svg atuais por dados parciais."),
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
    : (console.warn("Aviso: mantendo top-langs*.svg atuais por dados parciais."),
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
    : (console.warn("Aviso: mantendo github-streak*.svg atuais por dados indisponíveis."),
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
      : (console.warn("Aviso: mantendo activity-graph*.svg atuais por dados indisponíveis."),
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
    console.warn("Aviso: mantendo bloco de atividade recente atual por dados indisponíveis.");
  }

  const contentChanged = nextContent !== currentContent;
  const anySvgUpdated =
    statsUpdated || langsUpdated || streakUpdated || activityGraphUpdated;

  if (!contentChanged && !anySvgUpdated) {
    console.log("Nenhuma novidade detectada — README.md e cards SVG preservados.");
    return;
  }

  // Atualiza LAST_UPDATED somente quando houve alteração real em projetos, atividade ou SVGs
  nextContent = replaceSection(
    nextContent,
    LAST_UPDATED_START_MARKER,
    LAST_UPDATED_END_MARKER,
    buildLastUpdatedFooter(),
    eol
  );

  const readmeUpdated = writeFileIfChanged(readmePath, nextContent);

  console.log(
    `Atualização concluída! (README: ${readmeUpdated}, stats SVG: ${statsUpdated}, langs SVG: ${langsUpdated}, streak SVG: ${streakUpdated}, activity graph SVG: ${activityGraphUpdated})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
