#!/usr/bin/env node
/**
 * Servidor HTTP local (zero dependências) para visualizar o README.md e todos
 * os cards SVG em Dark Mode, Light Mode ou lado a lado no navegador.
 *
 * Uso:
 *   node scripts/preview.mjs
 *   node scripts/preview.mjs --port 4321 --open
 */

import { exec } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const DEFAULT_PORT = 4173;

function parseArgs(argv) {
  const args = { port: DEFAULT_PORT, open: false };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--port" && argv[i + 1]) {
      args.port = Number(argv[i + 1]) || DEFAULT_PORT;
      i += 1;
    } else if (token === "--open") {
      args.open = true;
    } else if (token === "--help" || token === "-h") {
      console.log(`Uso: node scripts/preview.mjs [opções]

Opções:
  --port <número>   Porta do servidor local (padrão: ${DEFAULT_PORT})
  --open            Abre automaticamente o navegador padrão
  -h, --help        Exibe esta ajuda`);
      process.exit(0);
    }
  }

  return args;
}

function getSvgPairs(assetsDir) {
  if (!fs.existsSync(assetsDir)) return [];
  const files = fs
    .readdirSync(assetsDir)
    .filter((f) => f.endsWith(".svg"))
    .sort();

  const pairsMap = new Map();
  for (const file of files) {
    const isLight = file.endsWith("-light.svg");
    const base = isLight ? file.replace(/-light\.svg$/, "") : file.replace(/\.svg$/, "");
    const entry = pairsMap.get(base) || { id: base, dark: null, light: null };
    if (isLight) {
      entry.light = `./assets/${file}`;
    } else {
      entry.dark = `./assets/${file}`;
    }
    pairsMap.set(base, entry);
  }

  const order = [
    "banner",
    "github-stats",
    "top-langs",
    "github-streak",
    "activity-graph",
    "coding-rhythm",
    "github-snake",
  ];

  return Array.from(pairsMap.values()).sort((a, b) => {
    const idxA = order.indexOf(a.id);
    const idxB = order.indexOf(b.id);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.id.localeCompare(b.id);
  });
}

function buildPreviewHtml(pairs, readmeMarkdown) {
  const cardsJson = JSON.stringify(pairs);
  const escapedReadme = readmeMarkdown
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Preview do Perfil GitHub — rafaelmm16</title>
  <style>
    :root {
      --bg: #0d1117;
      --surface: #161b22;
      --border: #30363d;
      --text: #e6edf3;
      --muted: #8b949e;
      --accent: #38bdf8;
    }
    [data-theme="light"] {
      --bg: #ffffff;
      --surface: #f6f8fa;
      --border: #d0d7de;
      --text: #1f2328;
      --muted: #656d76;
      --accent: #0284c7;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      transition: background 0.2s, color 0.2s;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 24px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
    }
    header h1 {
      margin: 0;
      font-size: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .controls {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    button {
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
    }
    button.active {
      border-color: var(--accent);
      color: var(--accent);
    }
    main {
      max-width: 1120px;
      margin: 24px auto;
      padding: 0 20px 60px;
    }
    .card-block {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 18px;
    }
    .card-title {
      font-size: 13px;
      font-weight: 700;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0 0 12px;
    }
    .single-view {
      display: flex;
      justify-content: center;
    }
    .single-view img {
      max-width: 100%;
      height: auto;
    }
    .split-view {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 14px;
    }
    .split-pane {
      border-radius: 10px;
      padding: 14px;
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .split-pane.dark-bg { background: #0d1117; color: #e6edf3; }
    .split-pane.light-bg { background: #ffffff; color: #1f2328; }
    .split-pane img { max-width: 100%; height: auto; }
    .pane-label { font-size: 11px; font-weight: 700; opacity: 0.7; }
    details {
      margin-top: 28px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
    }
    summary { cursor: pointer; font-weight: 600; }
    pre {
      overflow-x: auto;
      font-size: 12px;
      line-height: 1.5;
      color: var(--muted);
      margin-top: 12px;
    }
  </style>
</head>
<body>
  <header>
    <h1>🎨 Preview Local — rafaelmm16</h1>
    <div class="controls">
      <button id="btn-dark" class="active" onclick="setMode('dark')">🌙 Dark</button>
      <button id="btn-light" onclick="setMode('light')">☀️ Light</button>
      <button id="btn-split" onclick="setMode('split')">🌗 Lado a Lado</button>
      <button onclick="location.reload()">🔄 Recarregar</button>
    </div>
  </header>

  <main>
    <div id="cards"></div>

    <details>
      <summary>📄 Ver código-fonte do README.md</summary>
      <pre>${escapedReadme}</pre>
    </details>
  </main>

  <script>
    const PAIRS = ${cardsJson};
    let currentMode = "dark";
    const bust = Date.now();

    function setMode(mode) {
      currentMode = mode;
      document.documentElement.setAttribute("data-theme", mode === "light" ? "light" : "dark");
      ["dark", "light", "split"].forEach((m) => {
        document.getElementById("btn-" + m).classList.toggle("active", m === mode);
      });
      render();
    }

    function render() {
      const container = document.getElementById("cards");
      container.innerHTML = PAIRS.map((pair) => {
        if (currentMode === "split") {
          return \`
            <section class="card-block">
              <h2 class="card-title">\${pair.id}</h2>
              <div class="split-view">
                <div class="split-pane dark-bg">
                  <span class="pane-label">DARK MODE</span>
                  \${pair.dark ? \`<img src="\${pair.dark}?t=\${bust}" alt="\${pair.id} dark" />\` : "<em>Sem versão dark</em>"}
                </div>
                <div class="split-pane light-bg">
                  <span class="pane-label">LIGHT MODE</span>
                  \${pair.light ? \`<img src="\${pair.light}?t=\${bust}" alt="\${pair.id} light" />\` : "<em>Sem versão light</em>"}
                </div>
              </div>
            </section>\`;
        }

        const src = currentMode === "light" ? (pair.light || pair.dark) : (pair.dark || pair.light);
        return \`
          <section class="card-block">
            <h2 class="card-title">\${pair.id}</h2>
            <div class="single-view">
              <img src="\${src}?t=\${bust}" alt="\${pair.id}" />
            </div>
          </section>\`;
      }).join("");
    }

    render();
  </script>
</body>
</html>`;
}

function openBrowser(url) {
  const platform = process.platform;
  const cmd =
    platform === "win32"
      ? `start "" "${url}"`
      : platform === "darwin"
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const assetsDir = path.join(rootDir, "assets");
  const readmePath = path.join(rootDir, "README.md");

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", `http://localhost:${options.port}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === "/" || pathname === "/index.html") {
      const pairs = getSvgPairs(assetsDir);
      const readme = fs.existsSync(readmePath)
        ? fs.readFileSync(readmePath, "utf8")
        : "";
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(buildPreviewHtml(pairs, readme));
      return;
    }

    if (pathname.startsWith("/assets/") || pathname.startsWith("/data/")) {
      const resolved = path.resolve(rootDir, `.${pathname}`);
      if (!resolved.startsWith(rootDir) || !fs.existsSync(resolved)) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }

      const ext = path.extname(resolved).toLowerCase();
      const mime =
        ext === ".svg"
          ? "image/svg+xml"
          : ext === ".json"
            ? "application/json; charset=utf-8"
            : "application/octet-stream";

      res.writeHead(200, {
        "Content-Type": mime,
        "Cache-Control": "no-store",
      });
      res.end(fs.readFileSync(resolved));
      return;
    }

    res.writeHead(404);
    res.end("Not Found");
  });

  server.listen(options.port, "127.0.0.1", () => {
    const url = `http://127.0.0.1:${options.port}`;
    console.log(`🎨 Preview local rodando em ${url}`);
    console.log("Pressione Ctrl+C para encerrar.");
    if (options.open) {
      openBrowser(url);
    }
  });
}

main();
