import { CURATED_PROJECTS, TOPIC_LABELS } from "./config.mjs";

export const MAX_GITHUB_TOPICS = 20;
export const DEFAULT_MAX_TOPICS = 12;
export const MAX_GITHUB_DESCRIPTION_LENGTH = 350;
export const DEFAULT_MAX_DESCRIPTION_LENGTH = 260;

// Subdiretórios comuns em monorepos ou projetos full-stack inspecionados para manifestos
export const COMMON_SUBPROJECT_DIRS = [
  "web",
  "app",
  "client",
  "frontend",
  "server",
  "api",
  "backend",
  "mobile",
  "agent",
  "dashboard",
  "portal",
  "packages",
  "apps",
];

// Aliases de topics normalizados para slugs canônicos do GitHub
export const TOPIC_ALIASES = {
  ts: "typescript",
  js: "javascript",
  next: "nextjs",
  "next-js": "nextjs",
  reactjs: "react",
  "react-js": "react",
  "tailwind-css": "tailwindcss",
  tailwind: "tailwindcss",
  "tailwindcss-v4": "tailwindcss",
  node: "nodejs",
  "node-js": "nodejs",
  python3: "python",
  py: "python",
  dockerfile: "docker",
  postgres: "postgresql",
  mongo: "mongodb",
  "c++": "cpp",
  "c#": "csharp",
  "c-sharp": "csharp",
  html5: "html",
  css3: "css",
  expressjs: "express",
  "express-js": "express",
  vitejs: "vite",
  vuejs: "vue",
  "vue-js": "vue",
  springboot: "spring-boot",
  k8s: "kubernetes",
  ghactions: "github-actions",
  "github-action": "github-actions",
  "react-native-expo": "expo",
  "mongo-db": "mongodb",
  "mongodb-atlas": "mongodb",
  sh: "shell",
  bash: "shell",
  ps1: "powershell",
  go: "golang",
};

// Mapeamento de nomes de linguagens retornados pela GitHub API para topics
export const LANGUAGE_TO_TOPIC = {
  TypeScript: "typescript",
  JavaScript: "javascript",
  Python: "python",
  Go: "golang",
  Java: "java",
  C: "c",
  "C++": "cpp",
  "C#": "csharp",
  HTML: "html",
  CSS: "css",
  SCSS: "scss",
  Sass: "sass",
  Shell: "shell",
  PowerShell: "powershell",
  Dockerfile: "docker",
  Rust: "rust",
  Kotlin: "kotlin",
  Swift: "swift",
  Dart: "dart",
  PHP: "php",
  Ruby: "ruby",
  Vue: "vue",
  Svelte: "svelte",
  Astro: "astro",
  CMake: "cmake",
  Makefile: "makefile",
  Prolog: "prolog",
  Assembly: "assembly",
  SQL: "sql",
  PLpgSQL: "postgresql",
  TSQL: "sql",
  Lua: "lua",
  R: "r",
  Jupyter: "jupyter-notebook",
  "Jupyter Notebook": "jupyter-notebook",
};

// Dependências npm -> topics canônicos
export const NPM_DEPENDENCY_TOPICS = {
  next: ["nextjs", "react"],
  react: ["react"],
  "react-native": ["react-native", "mobile"],
  expo: ["expo", "react-native"],
  "expo-router": ["expo-router"],
  tailwindcss: ["tailwindcss"],
  "@tailwindcss/postcss": ["tailwindcss"],
  "@tailwindcss/vite": ["tailwindcss"],
  vite: ["vite"],
  express: ["express", "nodejs"],
  fastify: ["fastify", "nodejs"],
  "@nestjs/core": ["nestjs", "nodejs"],
  hono: ["hono"],
  prisma: ["prisma"],
  "@prisma/client": ["prisma"],
  "drizzle-orm": ["drizzle-orm"],
  typeorm: ["typeorm"],
  mongoose: ["mongodb"],
  mongodb: ["mongodb"],
  pg: ["postgresql"],
  mysql2: ["mysql"],
  "better-sqlite3": ["sqlite"],
  sqlite3: ["sqlite"],
  redis: ["redis"],
  ioredis: ["redis"],
  zustand: ["zustand"],
  zod: ["zod"],
  "@capacitor/core": ["capacitor"],
  "@capacitor/android": ["capacitor", "android"],
  "pixi.js": ["pixijs"],
  three: ["threejs"],
  jest: ["jest"],
  vitest: ["vitest"],
  playwright: ["playwright"],
  "@playwright/test": ["playwright"],
  cypress: ["cypress"],
  electron: ["electron"],
  bootstrap: ["bootstrap"],
  jquery: ["jquery"],
  "socket.io": ["websocket"],
  ws: ["websocket"],
  vue: ["vue"],
  nuxt: ["nuxtjs", "vue"],
  svelte: ["svelte"],
  "@sveltejs/kit": ["sveltekit", "svelte"],
  astro: ["astro"],
  graphql: ["graphql"],
  "@tanstack/react-query": ["react-query"],
  "framer-motion": ["framer-motion"],
  motion: ["framer-motion"],
  recharts: ["recharts"],
  "chart.js": ["chartjs"],
  typescript: ["typescript"],
  eslint: [],
  prettier: [],
  "@react-native-async-storage/async-storage": ["asyncstorage"],
};

// Dependências Python (requirements.txt / pyproject.toml) -> topics
export const PYTHON_DEPENDENCY_TOPICS = {
  fastapi: ["fastapi", "rest-api"],
  django: ["django"],
  flask: ["flask"],
  sqlalchemy: ["sqlalchemy"],
  pydantic: ["pydantic"],
  pandas: ["pandas"],
  numpy: ["numpy"],
  torch: ["pytorch"],
  pytorch: ["pytorch"],
  tensorflow: ["tensorflow"],
  "scikit-learn": ["scikit-learn", "machine-learning"],
  pytest: ["pytest"],
  selenium: ["selenium"],
  playwright: ["playwright"],
  streamlit: ["streamlit"],
  pywinrm: ["winrm"],
  gspread: ["google-sheets"],
  psutil: ["monitoring"],
  prometheus_client: ["prometheus"],
  "prometheus-client": ["prometheus"],
  httpx: ["python"],
  requests: ["python"],
};

// Dependências Go (go.mod) -> topics
export const GO_DEPENDENCY_TOPICS = {
  "github.com/gin-gonic/gin": ["gin", "rest-api"],
  "github.com/gofiber/fiber": ["fiber", "rest-api"],
  "github.com/labstack/echo": ["echo", "rest-api"],
  "github.com/spf13/cobra": ["cli"],
  "github.com/charmbracelet/bubbletea": ["tui", "cli"],
  "github.com/gorilla/websocket": ["websocket"],
  "github.com/prometheus/client_golang": ["prometheus"],
  "gorm.io/gorm": ["gorm"],
  "modernc.org/sqlite": ["sqlite"],
  "github.com/mattn/go-sqlite3": ["sqlite"],
};

// Dependências Rust (Cargo.toml) -> topics
export const RUST_DEPENDENCY_TOPICS = {
  tokio: ["tokio"],
  axum: ["axum", "rest-api"],
  "actix-web": ["actix-web", "rest-api"],
  serde: ["serde"],
  clap: ["cli"],
  tauri: ["tauri"],
  ratatui: ["tui"],
};

// Dependências Java (pom.xml / build.gradle) -> topics
export const JAVA_DEPENDENCY_TOPICS = {
  "spring-boot": ["spring-boot", "java"],
  "org.springframework.boot": ["spring-boot", "java"],
  quarkus: ["quarkus", "java"],
  hibernate: ["hibernate"],
  junit: ["junit"],
};

// Rótulos bonitos em português/padrão de mercado para montar descrições sintéticas
const DISPLAY_LABELS = {
  ...TOPIC_LABELS,
  nextjs: "Next.js",
  tailwindcss: "Tailwind CSS",
  nodejs: "Node.js",
  golang: "Go",
  "spring-boot": "Spring Boot",
  "drizzle-orm": "Drizzle ORM",
  "react-query": "React Query",
  "framer-motion": "Framer Motion",
  "docker-compose": "Docker Compose",
  "github-actions": "GitHub Actions",
  "google-sheets": "Google Sheets",
  fastapi: "FastAPI",
  django: "Django",
  flask: "Flask",
  mysql: "MySQL",
  redis: "Redis",
  rust: "Rust",
  kotlin: "Kotlin",
  swift: "Swift",
  dart: "Dart",
  flutter: "Flutter",
  vue: "Vue.js",
  svelte: "Svelte",
  astro: "Astro",
  jest: "Jest",
  playwright: "Playwright",
  electron: "Electron",
  nestjs: "NestJS",
  hono: "Hono",
  threejs: "Three.js",
  cmake: "CMake",
  winrm: "WinRM",
  "active-directory": "Active Directory",
  "expo-router": "Expo Router",
  asyncstorage: "AsyncStorage",
};

/**
 * Normaliza uma string qualquer para um slug válido de topic do GitHub.
 * Regras do GitHub: letras minúsculas, números e hífens; máx. 50 chars; sem hífen no início/fim.
 */
export function normalizeTopic(raw) {
  if (!raw || typeof raw !== "string") return "";

  const cleaned = raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\+\+/g, "pp")
    .replace(/#/g, "sharp")
    .replace(/\./g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");

  if (!cleaned) return "";

  const aliased = TOPIC_ALIASES[cleaned] || cleaned;
  return /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(aliased) ? aliased : "";
}

/**
 * Deduplica, canoniza e ordena lista de topics respeitando exclusões e limite do GitHub.
 */
export function canonicalizeTopics(
  topics,
  { ignoredTopics = [], maxTopics = DEFAULT_MAX_TOPICS } = {}
) {
  const ignoredSet = new Set(
    (ignoredTopics || []).map((t) => normalizeTopic(t)).filter(Boolean)
  );
  const cap = Math.max(1, Math.min(MAX_GITHUB_TOPICS, Number(maxTopics) || DEFAULT_MAX_TOPICS));
  const result = [];
  const seen = new Set();

  for (const raw of topics || []) {
    const slug = normalizeTopic(raw);
    if (!slug || ignoredSet.has(slug) || seen.has(slug)) continue;
    seen.add(slug);
    result.push(slug);
    if (result.length >= cap) break;
  }

  return result;
}

/**
 * Converte mapa de linguagens do GitHub ({ TypeScript: 12000, CSS: 500 }) em topics.
 * Inclui linguagens com >= 3% dos bytes (ou top 4) para evitar ruído de 1 arquivo isolado.
 */
export function detectTopicsFromLanguages(languagesMap = {}) {
  const entries = Object.entries(languagesMap || {})
    .filter(([, bytes]) => typeof bytes === "number" && bytes > 0)
    .sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) return [];

  const totalBytes = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  const topics = [];

  for (let i = 0; i < entries.length; i += 1) {
    const [langName, bytes] = entries[i];
    const share = totalBytes > 0 ? bytes / totalBytes : 0;
    if (i < 4 && (i === 0 || share >= 0.03)) {
      const mapped = LANGUAGE_TO_TOPIC[langName] || normalizeTopic(langName);
      if (mapped) topics.push(mapped);
    }
  }

  return topics;
}

/**
 * Analisa nomes de arquivos/diretórios da raiz para detectar stack e ferramentas.
 */
export function detectTopicsFromFiles(fileNames = [], workflowFiles = []) {
  const lower = new Set((fileNames || []).map((f) => String(f).toLowerCase()));
  const topics = [];

  if (lower.has("dockerfile")) topics.push("docker");
  if (
    lower.has("docker-compose.yml") ||
    lower.has("docker-compose.yaml") ||
    lower.has("compose.yml") ||
    lower.has("compose.yaml")
  ) {
    topics.push("docker");
  }
  if (lower.has("tsconfig.json")) topics.push("typescript");
  if (lower.has("cmakelists.txt")) topics.push("cmake");
  if (lower.has("go.mod")) topics.push("golang");
  if (lower.has("cargo.toml")) topics.push("rust");
  if (lower.has("pom.xml")) topics.push("java", "maven");
  if (lower.has("build.gradle") || lower.has("build.gradle.kts")) {
    topics.push("java", "gradle");
  }
  if (lower.has("pubspec.yaml")) topics.push("flutter", "dart");
  if (lower.has("composer.json")) topics.push("php");
  if (lower.has("gemfile")) topics.push("ruby");
  if (
    lower.has("next.config.js") ||
    lower.has("next.config.mjs") ||
    lower.has("next.config.ts")
  ) {
    topics.push("nextjs", "react");
  }
  if (
    lower.has("vite.config.js") ||
    lower.has("vite.config.mjs") ||
    lower.has("vite.config.ts")
  ) {
    topics.push("vite");
  }
  if (
    lower.has("tailwind.config.js") ||
    lower.has("tailwind.config.mjs") ||
    lower.has("tailwind.config.ts")
  ) {
    topics.push("tailwindcss");
  }
  if (
    lower.has("capacitor.config.ts") ||
    lower.has("capacitor.config.json") ||
    lower.has("capacitor.config.js")
  ) {
    topics.push("capacitor");
  }
  if (lower.has("android")) {
    topics.push("android");
  }
  if (lower.has("app.json") && lower.has("package.json")) {
    // Pode ser Expo; será confirmado pelo package.json
  }
  if (lower.has("prisma")) topics.push("prisma");

  // Só adiciona github-actions se houver workflows além do notify-profile.yml padrão
  const meaningfulWorkflows = (workflowFiles || []).filter(
    (name) => String(name).toLowerCase() !== "notify-profile.yml"
  );
  if (meaningfulWorkflows.length > 0 && lower.has("scripts")) {
    topics.push("github-actions");
  }

  return topics;
}

/**
 * Extrai topics e descrição opcional de um package.json.
 */
export function parsePackageJson(rawJson) {
  if (!rawJson || typeof rawJson !== "string") {
    return { topics: [], description: "" };
  }

  try {
    const pkg = JSON.parse(rawJson);
    const deps = {
      ...(pkg.dependencies || {}),
      ...(pkg.devDependencies || {}),
      ...(pkg.peerDependencies || {}),
    };
    const topics = [];

    for (const depName of Object.keys(deps)) {
      const mapped = NPM_DEPENDENCY_TOPICS[depName];
      if (mapped) {
        topics.push(...mapped);
      }
    }

    if (pkg.bin || pkg.engines?.node) {
      topics.push("nodejs");
    }

    if (Array.isArray(pkg.keywords)) {
      for (const kw of pkg.keywords.slice(0, 6)) {
        const normalized = normalizeTopic(kw);
        if (normalized) topics.push(normalized);
      }
    }

    const description =
      typeof pkg.description === "string" ? cleanSingleLine(pkg.description) : "";

    return { topics, description };
  } catch {
    return { topics: [], description: "" };
  }
}

/**
 * Extrai topics de requirements.txt ou pyproject.toml.
 */
export function parsePythonManifest(rawContent) {
  if (!rawContent || typeof rawContent !== "string") {
    return { topics: [], description: "" };
  }

  const topics = ["python"];
  const lower = rawContent.toLowerCase();

  for (const [pkg, mapped] of Object.entries(PYTHON_DEPENDENCY_TOPICS)) {
    const regex = new RegExp(`(?:^|[^a-z0-9_-])${escapeRegExp(pkg)}(?:$|[^a-z0-9_-])`, "i");
    if (regex.test(lower)) {
      topics.push(...mapped);
    }
  }

  let description = "";
  const descMatch = rawContent.match(/^\s*description\s*=\s*["']([^"'\n]+)["']/m);
  if (descMatch) {
    description = cleanSingleLine(descMatch[1]);
  }

  return { topics, description };
}

/**
 * Extrai topics de go.mod.
 */
export function parseGoMod(rawContent) {
  if (!rawContent || typeof rawContent !== "string") return { topics: [] };
  const topics = ["golang"];
  for (const [mod, mapped] of Object.entries(GO_DEPENDENCY_TOPICS)) {
    if (rawContent.includes(mod)) {
      topics.push(...mapped);
    }
  }
  return { topics };
}

/**
 * Extrai topics e descrição de Cargo.toml.
 */
export function parseCargoToml(rawContent) {
  if (!rawContent || typeof rawContent !== "string") {
    return { topics: [], description: "" };
  }
  const topics = ["rust"];
  const lower = rawContent.toLowerCase();
  for (const [crate, mapped] of Object.entries(RUST_DEPENDENCY_TOPICS)) {
    const regex = new RegExp(`\\b${escapeRegExp(crate)}\\b`, "i");
    if (regex.test(lower)) topics.push(...mapped);
  }
  const descMatch = rawContent.match(/^\s*description\s*=\s*["']([^"'\n]+)["']/m);
  return {
    topics,
    description: descMatch ? cleanSingleLine(descMatch[1]) : "",
  };
}

/**
 * Extrai topics de pom.xml ou build.gradle.
 */
export function parseJavaManifest(rawContent) {
  if (!rawContent || typeof rawContent !== "string") return { topics: [] };
  const topics = ["java"];
  const lower = rawContent.toLowerCase();
  for (const [dep, mapped] of Object.entries(JAVA_DEPENDENCY_TOPICS)) {
    if (lower.includes(dep)) topics.push(...mapped);
  }
  return { topics };
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function cleanSingleLine(text) {
  return String(text || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Trunca texto de forma limpa sem cortar palavras ao meio.
 */
export function clampDescription(text, maxLength = DEFAULT_MAX_DESCRIPTION_LENGTH) {
  const cap = Math.min(MAX_GITHUB_DESCRIPTION_LENGTH, Math.max(40, maxLength));
  const normalized = cleanSingleLine(text);
  if (normalized.length <= cap) return normalized;

  // Tenta cortar na última frase completa que caiba no limite
  const sliced = normalized.slice(0, cap);
  const lastSentenceEnd = Math.max(
    sliced.lastIndexOf(". "),
    sliced.lastIndexOf("! "),
    sliced.lastIndexOf("? ")
  );
  if (lastSentenceEnd >= Math.floor(cap * 0.55)) {
    return sliced.slice(0, lastSentenceEnd + 1).trim();
  }

  const wordBound = normalized.slice(0, cap - 1);
  const lastSpace = wordBound.lastIndexOf(" ");
  const cut = lastSpace >= Math.floor(cap * 0.6) ? wordBound.slice(0, lastSpace) : wordBound;
  return `${cut.replace(/[,;:\-—–\s]+$/, "")}…`;
}

/**
 * Heurística leve para detectar se um texto parece estar em inglês (e não em português).
 */
export function looksMostlyEnglish(text) {
  const sample = ` ${String(text || "").toLowerCase()} `;
  // Acentos típicos do português indicam fortemente texto em PT
  if (/[áàâãéêíóôõúç]/i.test(sample)) return false;

  const ptWords = [
    " de ",
    " para ",
    " com ",
    " em ",
    " um ",
    " uma ",
    " dos ",
    " das ",
    " que ",
    " projeto ",
    " sistema ",
    " aplicativo ",
    " plataforma ",
    " desenvolvido ",
    " desenvolvida ",
    " repositorio ",
    " automatizado ",
    " integracao ",
  ];
  const enWords = [
    " the ",
    " is a ",
    " are ",
    " with ",
    " for ",
    " that ",
    " built ",
    " this ",
    " project ",
    " application ",
    " allows ",
    " designed ",
    " featuring ",
    " powered ",
  ];

  const ptScore = ptWords.reduce((n, w) => n + (sample.includes(w) ? 1 : 0), 0);
  const enScore = enWords.reduce((n, w) => n + (sample.includes(w) ? 1 : 0), 0);

  return enScore >= 2 && ptScore === 0;
}

/**
 * Remove sintaxe Markdown/HTML de um parágrafo preservando apenas texto limpo.
 */
function stripMarkdownInline(text) {
  return cleanSingleLine(
    String(text || "")
      // Comentários HTML
      .replace(/<!--[\s\S]*?-->/g, " ")
      // Badges e imagens Markdown [![alt](img)](link) e ![alt](img)
      .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      // Links Markdown [texto](url) -> texto
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      // Links de referência [texto][ref] -> texto
      .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
      // Tags HTML
      .replace(/<[^>]+>/g, " ")
      // Negrito / itálico / tachado / código inline
      .replace(/`([^`]+)`/g, "$1")
      .replace(/(\*\*|__)(.*?)\1/g, "$2")
      .replace(/(\*|_)(.*?)\1/g, "$2")
      .replace(/~~(.*?)~~/g, "$1")
      // Prefixos de citação e marcadores soltos
      .replace(/^>\s*/g, "")
      .replace(/^[-*•]\s+/g, "")
      // Remove emojis decorativos apenas no início da frase
      .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, "")
  );
}

/**
 * Extrai a melhor descrição limpa a partir de um README.md (priorizando o topo e seções "Sobre").
 */
export function extractDescriptionFromReadme(readmeContent, maxLength = DEFAULT_MAX_DESCRIPTION_LENGTH) {
  if (!readmeContent || typeof readmeContent !== "string") return "";

  // Remove blocos de código cercados (``` ... ```) e comentários HTML
  const withoutCode = readmeContent
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/```[\s\S]*?```/g, "\n");

  const lines = withoutCode.split(/\r?\n/);

  const isUsefulParagraph = (text) => {
    if (!text || text.length < 28) return false;
    // Ignora linhas que são apenas links/separadores de navegação (ex: "Demo • Docs • Licença")
    if ((text.match(/[|•·]/g) || []).length >= 2 && text.length < 100) return false;
    // Ignora URLs cruas ou comandos
    if (/^(https?:\/\/|npm |pnpm |yarn |git |docker |node |python )/i.test(text)) {
      return false;
    }
    // Precisa ter pelo menos 5 palavras
    if (text.split(/\s+/).length < 5) return false;
    return true;
  };

  const collectParagraph = (startIndex) => {
    const buffer = [];
    for (let i = startIndex; i < lines.length; i += 1) {
      const raw = lines[i].trim();

      if (!raw) {
        if (buffer.length > 0) break;
        continue;
      }

      // Para ao encontrar um novo cabeçalho, tabela, régua horizontal ou lista
      if (/^#{1,6}\s/.test(raw) || /^[-*_]{3,}$/.test(raw) || /^\|/.test(raw)) {
        if (buffer.length > 0) break;
        return { text: "", nextIndex: i };
      }

      // Ignora blocos puramente de badges/imagens/HTML estrutural
      if (
        /^\[!\[/.test(raw) ||
        /^!\[/.test(raw) ||
        /^<(?:img|picture|source|a\s|\/a|div|\/div|p\s+align|\/p|br|hr|table|tr|td|th|details|summary)/i.test(
          raw
        )
      ) {
        if (buffer.length > 0) break;
        continue;
      }

      // Ignora listas de índice/recursos quando ainda não começamos parágrafo
      if (/^[-*+]\s+/.test(raw) || /^\d+\.\s+/.test(raw)) {
        if (buffer.length > 0) break;
        continue;
      }

      const stripped = stripMarkdownInline(raw);
      if (!stripped) continue;

      // Caso seja um <p align="center">Texto</p> numa linha só
      buffer.push(stripped);
      if (buffer.join(" ").length >= maxLength) break;
    }

    return { text: cleanSingleLine(buffer.join(" ")), nextIndex: startIndex + 1 };
  };

  // 1) Procura parágrafo de resumo no topo (antes da primeira seção ##)
  let firstSubheadingIdx = lines.findIndex((line) => /^##\s+/.test(line.trim()));
  if (firstSubheadingIdx === -1) firstSubheadingIdx = lines.length;

  for (let i = 0; i < firstSubheadingIdx; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed || /^#\s+/.test(trimmed)) continue;

    // Trata <p align="center">Resumo aqui</p>
    const htmlParagraphMatch = trimmed.match(/^<p[^>]*>([\s\S]+?)<\/p>$/i);
    if (htmlParagraphMatch) {
      const candidate = stripMarkdownInline(htmlParagraphMatch[1]);
      if (isUsefulParagraph(candidate)) {
        return clampDescription(candidate, maxLength);
      }
      continue;
    }

    const { text } = collectParagraph(i);
    if (isUsefulParagraph(text)) {
      return clampDescription(text, maxLength);
    }
  }

  // 2) Fallback: procura seções explícitas de "Sobre" / "Descrição" / "Resumo"
  const aboutHeadingRegex =
    /^##\s+.*(?:sobre|descri[cç][aã]o|resumo|vis[aã]o geral|o que [eé]|about|overview)/i;
  for (let i = 0; i < lines.length; i += 1) {
    if (aboutHeadingRegex.test(lines[i].trim())) {
      for (let j = i + 1; j < lines.length; j += 1) {
        if (/^##\s+/.test(lines[j].trim())) break;
        const { text } = collectParagraph(j);
        if (isUsefulParagraph(text)) {
          return clampDescription(text, maxLength);
        }
      }
    }
  }

  return "";
}

/**
 * Formata nome técnico do repositório em título legível (ex.: "idlewatch-agent-server" -> "Idlewatch Agent Server").
 */
export function humanizeRepoName(repoName) {
  const ACRONYMS = new Set([
    "api",
    "cli",
    "tui",
    "ui",
    "ux",
    "os",
    "io",
    "ai",
    "ml",
    "sql",
    "http",
    "html",
    "css",
    "js",
    "ts",
    "go",
    "ti",
    "ad",
    "crm",
    "erp",
    "sla",
    "nlw",
  ]);

  return String(repoName || "")
    .replace(/\.github\.io$/i, " Portfolio")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS.has(lower)) return lower.toUpperCase();
      if (word.length <= 2 && /^[A-Z0-9]+$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function formatPortugueseList(items) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} e ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

/**
 * Sintetiza uma descrição limpa em português quando o README não traz um resumo em PT-BR.
 */
export function synthesizePortugueseDescription({
  repoName,
  topics = [],
  primaryLanguage = "",
  isProfileRepo = false,
}) {
  const prettyName = humanizeRepoName(repoName);

  const labelCandidates = [];
  const seenLabels = new Set();
  const addLabel = (raw) => {
    const slug = normalizeTopic(raw);
    const label = DISPLAY_LABELS[slug] || (raw && /^[A-Z]/.test(raw) ? raw : slug);
    if (!label) return;
    const key = label.toLowerCase();
    if (seenLabels.has(key)) return;
    seenLabels.add(key);
    labelCandidates.push(label);
  };

  // Prioriza frameworks/tecnologias de destaque sobre linguagens genéricas
  const topicSet = new Set(topics.map((t) => normalizeTopic(t)));
  const priorityOrder = [
    "nextjs",
    "react-native",
    "expo",
    "react",
    "vue",
    "svelte",
    "astro",
    "fastify",
    "express",
    "nestjs",
    "spring-boot",
    "fastapi",
    "django",
    "flask",
    "golang",
    "typescript",
    "javascript",
    "python",
    "rust",
    "java",
    "c",
    "cpp",
    "csharp",
    "tailwindcss",
    "nodejs",
    "docker",
    "postgresql",
    "mongodb",
    "sqlite",
    "capacitor",
    "powershell",
    "shell",
  ];

  for (const slug of priorityOrder) {
    if (topicSet.has(slug)) addLabel(slug);
    if (labelCandidates.length >= 4) break;
  }

  if (labelCandidates.length === 0 && primaryLanguage) {
    addLabel(primaryLanguage);
  }

  const stackText = formatPortugueseList(labelCandidates);

  if (isProfileRepo) {
    return clampDescription(
      stackText
        ? `Perfil dinâmico do GitHub automatizado com ${stackText}.`
        : "Perfil dinâmico do GitHub com automações e estatísticas atualizadas."
    );
  }

  const lowerName = String(repoName || "").toLowerCase();
  let prefix = `Projeto ${prettyName}`;
  let participle = "desenvolvido";

  if (topicSet.has("react-native") || topicSet.has("expo") || topicSet.has("flutter")) {
    prefix = `Aplicativo mobile ${prettyName}`;
  } else if (
    topicSet.has("roguelite") ||
    topicSet.has("gamedev") ||
    topicSet.has("game") ||
    topicSet.has("pixijs") ||
    /game|clicker|survivor/.test(lowerName)
  ) {
    prefix = `Jogo ${prettyName}`;
  } else if (
    topicSet.has("fastapi") ||
    topicSet.has("express") ||
    topicSet.has("fastify") ||
    topicSet.has("nestjs") ||
    topicSet.has("spring-boot") ||
    /(?:^|[-_])(api|server|backend)(?:$|[-_])/.test(lowerName)
  ) {
    prefix = `API e serviço backend ${prettyName}`;
  } else if (topicSet.has("tui") || topicSet.has("cli")) {
    prefix = `Ferramenta CLI ${prettyName}`;
    participle = "desenvolvida";
  } else if (
    topicSet.has("nextjs") ||
    topicSet.has("react") ||
    topicSet.has("vue") ||
    topicSet.has("svelte") ||
    topicSet.has("astro") ||
    topicSet.has("html")
  ) {
    prefix = `Aplicação web ${prettyName}`;
    participle = "desenvolvida";
  } else if (topicSet.has("powershell") || topicSet.has("shell")) {
    prefix = `Automação ${prettyName}`;
    participle = "desenvolvida";
  }

  if (!stackText) {
    return clampDescription(`${prefix} em desenvolvimento.`);
  }

  return clampDescription(`${prefix} ${participle} com ${stackText}.`);
}

/**
 * Converte technologies de CURATED_PROJECTS em topics normalizados.
 */
function curatedTechsToTopics(technologies = []) {
  return (technologies || []).map((t) => normalizeTopic(t)).filter(Boolean);
}

/**
 * Decide se um repositório precisa ser analisado nesta execução.
 */
export function shouldInspectRepo(repo, prevStateEntry, repoOverride = {}, options = {}) {
  if (options.force) {
    return { inspect: true, reason: "force" };
  }

  const currentDescription = cleanSingleLine(repo.description || "");
  const currentTopics = Array.isArray(repo.topics) ? repo.topics : [];

  if (!currentDescription) {
    return { inspect: true, reason: "sem descrição" };
  }

  if (currentTopics.length === 0) {
    return { inspect: true, reason: "sem tags" };
  }

  if (!prevStateEntry) {
    return { inspect: true, reason: "primeira sincronização" };
  }

  if (repo.pushed_at && prevStateEntry.pushedAt !== repo.pushed_at) {
    return { inspect: true, reason: "novos commits" };
  }

  // Verifica se algum tópico atual ainda não está padronizado (ex.: aliases como next/tailwind-css)
  const normalizedCurrent = canonicalizeTopics(currentTopics, {
    maxTopics: MAX_GITHUB_TOPICS,
  });
  if (
    normalizedCurrent.length !== currentTopics.length ||
    normalizedCurrent.some((t, idx) => t !== currentTopics[idx])
  ) {
    return { inspect: true, reason: "padronização de tags" };
  }

  if (repoOverride?.description && cleanSingleLine(repoOverride.description) !== currentDescription) {
    return { inspect: true, reason: "override de descrição" };
  }

  if (Array.isArray(repoOverride?.extraTopics) && repoOverride.extraTopics.length > 0) {
    const existingSet = new Set(currentTopics.map((t) => normalizeTopic(t)));
    const hasMissingExtra = repoOverride.extraTopics.some((t) => {
      const slug = normalizeTopic(t);
      return slug && !existingSet.has(slug);
    });
    if (hasMissingExtra) {
      return { inspect: true, reason: "override de tags" };
    }
  }

  return { inspect: false, reason: "em dia" };
}

/**
 * Compara dois arrays de topics como conjuntos normalizados (independente da ordem).
 */
export function areTopicListsEqual(a = [], b = []) {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

/**
 * Calcula o plano final de descrição e topics para um repositório a partir dos sinais coletados.
 */
export function computeRepoMetadataPlan({
  repo,
  username,
  languages = {},
  rootFiles = [],
  workflowFiles = [],
  manifests = {},
  readmeContent = "",
  prevStateEntry = null,
  config = {},
  options = {},
}) {
  const repoKey = String(repo.name || "").toLowerCase();
  const repoOverride =
    config.overrides?.[repo.name] || config.overrides?.[repoKey] || {};
  const curated = CURATED_PROJECTS[repoKey] || null;
  const maxTopics = repoOverride.maxTopics || config.maxTopics || DEFAULT_MAX_TOPICS;
  const ignoredTopics = [
    ...(config.ignoredTopics || []),
    ...(repoOverride.ignoredTopics || []),
  ];

  // 1) Coleta topics detectados de todas as fontes estáticas
  const detectedTopics = [];

  if (Array.isArray(repoOverride.extraTopics)) {
    detectedTopics.push(...repoOverride.extraTopics);
  }

  if (curated?.technologies?.length) {
    detectedTopics.push(...curatedTechsToTopics(curated.technologies));
  }

  for (const pkg of manifests.packageJsons || []) {
    detectedTopics.push(...parsePackageJson(pkg).topics);
  }
  for (const py of manifests.pythonManifests || []) {
    detectedTopics.push(...parsePythonManifest(py).topics);
  }
  for (const gomod of manifests.goMods || []) {
    detectedTopics.push(...parseGoMod(gomod).topics);
  }
  for (const cargo of manifests.cargoTomls || []) {
    detectedTopics.push(...parseCargoToml(cargo).topics);
  }
  for (const java of manifests.javaManifests || []) {
    detectedTopics.push(...parseJavaManifest(java).topics);
  }

  detectedTopics.push(...detectTopicsFromFiles(rootFiles, workflowFiles));
  detectedTopics.push(...detectTopicsFromLanguages(languages));

  // Preserva topics customizados que já existiam no repositório (padronizando aliases)
  const existingTopics = Array.isArray(repo.topics) ? repo.topics : [];
  const mergedTopics = canonicalizeTopics([...existingTopics, ...detectedTopics], {
    ignoredTopics,
    maxTopics,
  });

  // 2) Calcula descrição candidata em português (100% determinístico)
  const currentDescription = cleanSingleLine(repo.description || "");
  const readmeCandidate = extractDescriptionFromReadme(readmeContent);
  const pkgDescription = (manifests.packageJsons || [])
    .map((raw) => parsePackageJson(raw).description)
    .find(Boolean) || "";
  const pyDescription = (manifests.pythonManifests || [])
    .map((raw) => parsePythonManifest(raw).description)
    .find(Boolean) || "";
  const cargoDescription = (manifests.cargoTomls || [])
    .map((raw) => parseCargoToml(raw).description)
    .find(Boolean) || "";

  let generatedDescription = "";
  let descriptionSource = "manual";

  if (repoOverride.description) {
    generatedDescription = clampDescription(repoOverride.description);
    descriptionSource = "override";
  } else if (curated?.description && (options.preferCurated || !currentDescription)) {
    generatedDescription = clampDescription(curated.description);
    descriptionSource = "curated";
  } else if (readmeCandidate && !looksMostlyEnglish(readmeCandidate)) {
    generatedDescription = readmeCandidate;
    descriptionSource = "readme";
  } else {
    const manifestDesc = [pkgDescription, pyDescription, cargoDescription].find(
      (desc) => desc && desc.length >= 20 && !looksMostlyEnglish(desc)
    );
    if (manifestDesc) {
      generatedDescription = clampDescription(manifestDesc);
      descriptionSource = "manifest";
    } else {
      generatedDescription = synthesizePortugueseDescription({
        repoName: repo.name,
        topics: mergedTopics,
        primaryLanguage: repo.language || "",
        isProfileRepo: repoKey === String(username || "").toLowerCase(),
      });
      descriptionSource = "synthesized";
    }
  }

  // Decide se a descrição atual deve ser atualizada ou preservada
  const wasManagedPreviously = Boolean(
    prevStateEntry?.descriptionManaged &&
      prevStateEntry?.description === currentDescription
  );

  let targetDescription = currentDescription;
  let descriptionManaged = wasManagedPreviously;

  if (repoOverride.lockDescription) {
    targetDescription = currentDescription;
    descriptionManaged = false;
  } else if (repoOverride.description) {
    targetDescription = generatedDescription;
    descriptionManaged = true;
  } else if (!currentDescription) {
    targetDescription = generatedDescription;
    descriptionManaged = true;
  } else if (options.overwriteDescriptions || options.preferCurated) {
    targetDescription = generatedDescription;
    descriptionManaged = true;
  } else if (wasManagedPreviously) {
    targetDescription = generatedDescription;
    descriptionManaged = true;
  } else {
    // Descrição manual existente no GitHub é preservada
    targetDescription = currentDescription;
    descriptionManaged = false;
    descriptionSource = "preserved";
  }

  const descriptionChanged = targetDescription !== currentDescription && Boolean(targetDescription);
  const topicsChanged = !areTopicListsEqual(existingTopics, mergedTopics);

  return {
    repoName: repo.name,
    fullName: repo.full_name || `${username}/${repo.name}`,
    isPrivate: Boolean(repo.private),
    pushedAt: repo.pushed_at || null,
    currentDescription,
    targetDescription,
    descriptionChanged,
    descriptionManaged,
    descriptionSource,
    currentTopics: existingTopics,
    targetTopics: mergedTopics,
    topicsChanged,
    hasChanges: descriptionChanged || topicsChanged,
  };
}

/**
 * Gera resumo Markdown para o GitHub Actions Job Summary ($GITHUB_STEP_SUMMARY).
 */
export function buildStepSummaryMarkdown({ results, stats, dryRun }) {
  const modeLabel = dryRun ? "Simulação (dry-run)" : "Aplicado no GitHub";
  const lines = [
    `## 🏷️ Sincronização de Metadados dos Repositórios`,
    "",
    `- **Modo:** ${modeLabel}`,
    `- **Total analisado:** ${stats.inspected} de ${stats.total} repositórios ativos`,
    `- **Em dia (pulados):** ${stats.skipped}`,
    `- **Atualizados${dryRun ? " (previstos)" : ""}:** ${stats.updated}`,
    `- **Erros:** ${stats.failed}`,
    "",
  ];

  const changed = results.filter((r) => r.plan?.hasChanges || r.error);
  if (changed.length === 0) {
    lines.push("✅ Todos os repositórios já estavam com descrições e tags atualizadas.");
    return `${lines.join("\n")}\n`;
  }

  lines.push(
    "| Repositório | Visibilidade | Status | Descrição | Tags |",
    "| :--- | :---: | :---: | :--- | :--- |"
  );

  for (const entry of changed) {
    const plan = entry.plan;
    const visibility = plan?.isPrivate ? "🔒 Privado" : "🌐 Público";
    const status = entry.error
      ? `❌ Erro`
      : dryRun
        ? "📝 Previsto"
        : "✅ Atualizado";
    const descCell = plan?.descriptionChanged
      ? escapeCell(clampDescription(plan.targetDescription, 90))
      : "_sem alteração_";
    const topicsCell = plan?.topicsChanged
      ? escapeCell(plan.targetTopics.map((t) => `\`${t}\``).join(" "))
      : "_sem alteração_";
    const nameCell = entry.error
      ? `\`${entry.repoName}\` (${escapeCell(entry.error)})`
      : `\`${plan.repoName}\``;

    lines.push(`| ${nameCell} | ${visibility} | ${status} | ${descCell} | ${topicsCell} |`);
  }

  return `${lines.join("\n")}\n`;
}

function escapeCell(value) {
  return String(value || "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ");
}
