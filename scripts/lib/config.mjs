import fs from "node:fs";
import path from "node:path";

export const USERNAME = process.env.GITHUB_USERNAME || "rafaelmm16";
export const TOKEN =
  process.env.GITHUB_TOKEN ||
  process.env.PROFILE_TOKEN ||
  process.env.GH_TOKEN ||
  "";

export const MAX_PROJECTS = 7;
export const MAX_RELEASES = 5;
export const MAX_RELEASES_PER_REPO = 1;
export const MAX_ACTIVITY = 6;
export const MAX_ACTIVITY_PER_REPO = 2;
export const TOP_LANGS_COUNT = 6;
export const TIME_ZONE = "America/Sao_Paulo";
export const REQUEST_TIMEOUT_MS = 15_000;
export const DEPLOY_CHECK_TIMEOUT_MS = 6_000;
export const ACTIVITY_GRAPH_DAYS = 30;
export const CURRENT_FOCUS_WINDOW_DAYS = 14;

// Repositórios públicos de organizações onde você colabora e deseja exibir nos destaques
export const EXTRA_REPOS = ["Finance-SOS/Finance-OS"];

// Repositórios extras monitorados para o bloco de Últimas Releases (além de repos + EXTRA_REPOS)
export const EXTRA_RELEASE_REPOS = [];

export const CURRENT_FOCUS_START_MARKER = "<!-- CURRENT_FOCUS:START -->";
export const CURRENT_FOCUS_END_MARKER = "<!-- CURRENT_FOCUS:END -->";
export const PROJECTS_START_MARKER = "<!-- PROJECTS:START -->";
export const PROJECTS_END_MARKER = "<!-- PROJECTS:END -->";
export const RELEASES_START_MARKER = "<!-- RELEASES:START -->";
export const RELEASES_END_MARKER = "<!-- RELEASES:END -->";
export const WAKATIME_START_MARKER = "<!-- WAKATIME:START -->";
export const WAKATIME_END_MARKER = "<!-- WAKATIME:END -->";
export const ACTIVITY_START_MARKER = "<!-- ACTIVITY:START -->";
export const ACTIVITY_END_MARKER = "<!-- ACTIVITY:END -->";
export const LAST_UPDATED_START_MARKER = "<!-- LAST_UPDATED:START -->";
export const LAST_UPDATED_END_MARKER = "<!-- LAST_UPDATED:END -->";

export const README_MARKERS = [
  [CURRENT_FOCUS_START_MARKER, CURRENT_FOCUS_END_MARKER],
  [PROJECTS_START_MARKER, PROJECTS_END_MARKER],
  [RELEASES_START_MARKER, RELEASES_END_MARKER],
  [ACTIVITY_START_MARKER, ACTIVITY_END_MARKER],
  [LAST_UPDATED_START_MARKER, LAST_UPDATED_END_MARKER],
];

export const OPTIONAL_README_MARKERS = [
  [WAKATIME_START_MARKER, WAKATIME_END_MARKER],
];

export const IGNORED_REPOS = new Set([USERNAME.toLowerCase(), ".github"]);

// Rótulos amigáveis para repositórios auxiliares que aparecem na Atividade Recente
export const ACTIVITY_REPO_LABELS = {
  "finance-os-docs": "Finance OS Docs",
  "finance-os-releases": "Finance OS Releases",
  "finance-os-status": "Finance OS Status",
};

// Cores oficiais do GitHub Linguist (com variantes otimizadas para dark e light)
export const LANGUAGE_COLORS = {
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
export const SVG_THEMES = {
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
export const TOPIC_LABELS = {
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
export const CURATED_PROJECTS = {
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

export function getLanguageColor(langName, themeName, fallback = "#38BDF8") {
  const entry = LANGUAGE_COLORS[langName];
  if (entry) {
    return entry[themeName] || entry.dark;
  }
  return fallback;
}

export function writeFileIfChanged(filePath, content) {
  const current = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, "utf8")
    : "";
  if (current === content) {
    return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
  return true;
}
