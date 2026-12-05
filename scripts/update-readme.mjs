import fs from "node:fs";
import path from "node:path";

const USERNAME = process.env.GITHUB_USERNAME || "rafaelmm16";
const TOKEN = process.env.GITHUB_TOKEN || "";
const MAX_PROJECTS = 7;
const MAX_ACTIVITY = 6;
const TOP_LANGS_COUNT = 6;
const TIME_ZONE = "America/Sao_Paulo";

const PROJECTS_START_MARKER = "<!-- PROJECTS:START -->";
const PROJECTS_END_MARKER = "<!-- PROJECTS:END -->";
const ACTIVITY_START_MARKER = "<!-- ACTIVITY:START -->";
const ACTIVITY_END_MARKER = "<!-- ACTIVITY:END -->";
const LAST_UPDATED_START_MARKER = "<!-- LAST_UPDATED:START -->";
const LAST_UPDATED_END_MARKER = "<!-- LAST_UPDATED:END -->";

const IGNORED_REPOS = new Set([USERNAME.toLowerCase()]);

// Cores oficiais do GitHub Linguist (com leves ajustes de contraste para fundo escuro)
const LANGUAGE_COLORS = {
  TypeScript: "#3178C6",
  JavaScript: "#F1E05A",
  Python: "#3572A5",
  C: "#7C8FA6",
  "C++": "#F34B7D",
  "C#": "#178600",
  Go: "#00ADD8",
  Java: "#E07B39",
  HTML: "#E34C26",
  CSS: "#A855F7",
  SCSS: "#C6538C",
  Shell: "#89E051",
  PowerShell: "#38BDF8",
  Dockerfile: "#2496ED",
  PHP: "#777BB4",
  Ruby: "#CC342D",
  Rust: "#DEA584",
  Kotlin: "#A97BFF",
  Swift: "#F05138",
  Dart: "#00B4AB",
  Vue: "#41B883",
  Svelte: "#FF3E00",
  SQL: "#E38C00",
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

function normalizeTechs(repo, curated) {
  if (curated?.technologies?.length) {
    return curated.technologies;
  }

  const seen = new Set();
  const techs = [];
  const raw = [repo.language, ...(repo.topics || [])].filter(Boolean);

  for (const item of raw) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      techs.push(item);
    }
  }

  return techs.length > 0 ? techs.slice(0, 5) : ["GitHub"];
}

function buildLinks(repo) {
  const links = [];
  const homepage = repo.homepage?.trim();

  if (homepage && /^https?:\/\//i.test(homepage)) {
    links.push(`[Deploy](${homepage})`);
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

async function fetchRecentCommits() {
  try {
    const data = await fetchJson(
      `https://api.github.com/search/commits?q=author:${encodeURIComponent(
        USERNAME
      )}&sort=author-date&order=desc&per_page=20`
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

    return { ok: true, items };
  } catch (err) {
    console.warn("Aviso: falha ao buscar commits recentes:", err.message);
    return { ok: false, items: [] };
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

  const seen = new Set();
  const unique = [];
  for (const item of combined) {
    if (seen.has(item.key)) continue;
    seen.add(item.key);
    unique.push(item);
    if (unique.length >= MAX_ACTIVITY) break;
  }

  return {
    ok: commitsResult.ok || eventsResult.ok,
    items: unique,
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
  const formattedDate = formatDateBR(date);
  return [
    `<p align="center">`,
    `  <sub>🤖 Atualizado automaticamente via GitHub Actions &bull; Última sincronização: <strong>${formattedDate}</strong></sub>`,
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

async function collectGitHubStats(user, repos) {
  const ownPublicRepos = repos.filter((r) => !r.fork && !r.private);
  const graphqlData = await fetchGraphQLStats();

  const totalCommitsRest = await fetchRestSearchCount(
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
          color: edge.node?.color || LANGUAGE_COLORS[name] || "#38BDF8",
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
          color: LANGUAGE_COLORS[name] || "#38BDF8",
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
      color: LANGUAGE_COLORS[name] || info.color || "#38BDF8",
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

function buildGitHubStatsSvg(stats) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  // Progresso visual suave baseado em atividade (entre 35% e 92%)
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
      <svg width="14" height="14" viewBox="0 0 16 16" fill="#38BDF8">
        ${row.icon}
      </svg>
      <text x="24" y="11.5" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="500" fill="#CBD5E1">
        ${escapeXml(row.label)}
      </text>
      <text x="256" y="11.5" text-anchor="end" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#F8FAFC">
        ${escapeXml(row.value)}
      </text>
    </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 195" width="460" height="195" role="img" aria-label="Estatísticas do GitHub de ${escapeXml(stats.username)}">
  <defs>
    <linearGradient id="statsBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070B14" />
      <stop offset="55%" stop-color="#0D1322" />
      <stop offset="100%" stop-color="#090D16" />
    </linearGradient>
    <linearGradient id="statsAccent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="55%" stop-color="#818CF8" />
      <stop offset="100%" stop-color="#C084FC" />
    </linearGradient>
    <linearGradient id="statsBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.38" />
      <stop offset="50%" stop-color="#818CF8" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#C084FC" stop-opacity="0.35" />
    </linearGradient>
    <radialGradient id="statsGlow" cx="84%" cy="55%" r="42%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.14" />
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="460" height="195" rx="14" fill="url(#statsBg)" />
  <rect width="460" height="195" rx="14" fill="url(#statsGlow)" />
  <rect x="0.75" y="0.75" width="458.5" height="193.5" rx="13.25" fill="none" stroke="url(#statsBorder)" stroke-width="1.2" />
  <rect x="24" y="0" width="128" height="2.5" rx="1.25" fill="url(#statsAccent)" />

  <text x="24" y="34" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="#38BDF8" letter-spacing="0.1">
    Estatísticas do GitHub
  </text>

  <line x1="306" y1="50" x2="306" y2="170" stroke="#1E293B" stroke-width="1" />

  ${rowsMarkup}

  <!-- Commits Ring -->
  <g transform="translate(383, 102)">
    <circle cx="0" cy="0" r="${radius}" fill="#0F172A" fill-opacity="0.55" stroke="#1E293B" stroke-width="6" />
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="url(#statsAccent)" stroke-width="6" stroke-linecap="round"
      stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)" />
    <text x="0" y="-4" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="#F8FAFC">
      ${escapeXml(formatNumber(stats.totalCommits))}
    </text>
    <text x="0" y="15" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="9.5" font-weight="700" fill="#38BDF8" letter-spacing="1.1">
      COMMITS
    </text>
  </g>

  <text x="383" y="172" text-anchor="middle" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="500" fill="#64748B">
    no GitHub desde ${escapeXml(stats.createdYear)}
  </text>
</svg>
`;
}

function buildTopLangsSvg(stats) {
  const barX = 24;
  const barY = 54;
  const barWidth = 332;
  const barHeight = 10;

  let currentX = barX;
  const segmentsMarkup = stats.topLanguages
    .map((lang, idx) => {
      const isLast = idx === stats.topLanguages.length - 1;
      const segWidth = isLast
        ? Math.max(0, barX + barWidth - currentX)
        : (lang.percent / 100) * barWidth;
      const rect = `<rect x="${currentX.toFixed(2)}" y="${barY}" width="${segWidth.toFixed(2)}" height="${barHeight}" fill="${escapeXml(lang.color)}" />`;
      currentX += segWidth;
      return rect;
    })
    .join("\n      ");

  const legendMarkup = stats.topLanguages
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = col === 0 ? 24 : 198;
      const y = 95 + row * 31;
      const pctText = `${lang.percent.toFixed(1).replace(".", ",")}%`;

      return `
    <g transform="translate(${x}, ${y})">
      <circle cx="5" cy="-4.5" r="4.5" fill="${escapeXml(lang.color)}" />
      <text x="16" y="0" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="12.5" font-weight="600" fill="#E2E8F0">
        ${escapeXml(lang.name)}
      </text>
      <text x="156" y="0" text-anchor="end" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="500" fill="#94A3B8">
        ${escapeXml(pctText)}
      </text>
    </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 195" width="380" height="195" role="img" aria-label="Linguagens mais utilizadas por ${escapeXml(stats.username)}">
  <defs>
    <linearGradient id="langsBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070B14" />
      <stop offset="55%" stop-color="#0D1322" />
      <stop offset="100%" stop-color="#090D16" />
    </linearGradient>
    <linearGradient id="langsAccent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="55%" stop-color="#818CF8" />
      <stop offset="100%" stop-color="#C084FC" />
    </linearGradient>
    <linearGradient id="langsBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.38" />
      <stop offset="50%" stop-color="#818CF8" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#C084FC" stop-opacity="0.35" />
    </linearGradient>
    <radialGradient id="langsGlow" cx="18%" cy="22%" r="45%">
      <stop offset="0%" stop-color="#818CF8" stop-opacity="0.15" />
      <stop offset="100%" stop-color="#818CF8" stop-opacity="0" />
    </radialGradient>
    <clipPath id="progressBarClip">
      <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" />
    </clipPath>
  </defs>

  <rect width="380" height="195" rx="14" fill="url(#langsBg)" />
  <rect width="380" height="195" rx="14" fill="url(#langsGlow)" />
  <rect x="0.75" y="0.75" width="378.5" height="193.5" rx="13.25" fill="none" stroke="url(#langsBorder)" stroke-width="1.2" />
  <rect x="24" y="0" width="128" height="2.5" rx="1.25" fill="url(#langsAccent)" />

  <text x="24" y="34" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="700" fill="#38BDF8" letter-spacing="0.1">
    Linguagens Mais Utilizadas
  </text>

  <!-- Stacked Language Progress Bar -->
  <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" fill="#1E293B" />
  <g clip-path="url(#progressBarClip)">
      ${segmentsMarkup}
  </g>

  <!-- Legend -->
  ${legendMarkup}

  <text x="24" y="180" font-family="'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif" font-size="10.5" fill="#64748B">
    Distribuição ponderada entre ${escapeXml(stats.ownRepos)} repositórios públicos autorais
  </text>
</svg>
`;
}

function buildProjectsTable(repos) {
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

  const selected = activeRepos.slice(0, MAX_PROJECTS);

  const lines = [
    "| Projeto | Descrição | Tecnologias | Links |",
    "| :--- | :--- | :--- | :---: |",
  ];

  for (const repo of selected) {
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
    const links = buildLinks(repo);

    lines.push(
      `| **${icon} ${escapeMarkdownCell(title)}** | ${description} | ${techs} | ${links} |`
    );
  }

  return lines.join("\n");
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

  const [user, repos, recentActivity] = await Promise.all([
    fetchUserProfile(),
    fetchRepos(),
    collectRecentActivity(),
  ]);
  const stats = await collectGitHubStats(user, repos);

  const statsSvgPath = path.join(assetsDir, "github-stats.svg");
  const langsSvgPath = path.join(assetsDir, "top-langs.svg");

  const statsUpdated = stats.statsComplete
    ? writeFileIfChanged(statsSvgPath, buildGitHubStatsSvg(stats))
    : (console.warn("Aviso: mantendo github-stats.svg atual por dados parciais."),
      false);

  const langsUpdated = stats.languagesComplete
    ? writeFileIfChanged(langsSvgPath, buildTopLangsSvg(stats))
    : (console.warn("Aviso: mantendo top-langs.svg atual por dados parciais."),
      false);

  let nextContent = replaceSection(
    currentContent,
    PROJECTS_START_MARKER,
    PROJECTS_END_MARKER,
    buildProjectsTable(repos),
    eol
  );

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

  nextContent = replaceSection(
    nextContent,
    LAST_UPDATED_START_MARKER,
    LAST_UPDATED_END_MARKER,
    buildLastUpdatedFooter(),
    eol
  );

  const readmeUpdated = writeFileIfChanged(readmePath, nextContent);

  if (!readmeUpdated && !statsUpdated && !langsUpdated) {
    console.log("README.md e cards SVG já estão atualizados.");
    return;
  }

  console.log(
    `Atualização concluída! (README: ${readmeUpdated}, stats SVG: ${statsUpdated}, langs SVG: ${langsUpdated})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
