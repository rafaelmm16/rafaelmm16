#!/usr/bin/env node
/**
 * Valida a integridade do perfil (README.md, SVGs em assets/ e data/profile-data.json).
 *
 * Uso:
 *   node scripts/validate-profile.mjs
 *   node scripts/validate-profile.mjs --check-links
 *   node scripts/validate-profile.mjs --strict
 */

import fs from "node:fs";
import path from "node:path";
import {
  OPTIONAL_README_MARKERS,
  README_MARKERS,
  USERNAME,
} from "./lib/config.mjs";

const LINK_CHECK_TIMEOUT_MS = 8_000;
const LINK_CONCURRENCY = 6;

function parseArgs(argv) {
  const args = {
    checkLinks: false,
    strict: false,
  };

  for (const token of argv) {
    if (token === "--check-links") {
      args.checkLinks = true;
    } else if (token === "--strict") {
      args.strict = true;
    } else if (token === "--help" || token === "-h") {
      console.log(`Uso: node scripts/validate-profile.mjs [opções]

Opções:
  --check-links   Verifica status HTTP dos links externos e deploys no README.md
  --strict        Trata avisos (warnings) como erro (exit code 1)
  -h, --help      Exibe esta ajuda`);
      process.exit(0);
    }
  }

  return args;
}

export function validateSvgContent(fileName, content) {
  const errors = [];
  const trimmed = content.trim();

  if (!trimmed.startsWith("<svg") || !trimmed.endsWith("</svg>")) {
    errors.push(`${fileName}: não começa com <svg ou não termina com </svg>.`);
  }

  if (!/viewBox="[^"]+"/.test(trimmed)) {
    errors.push(`${fileName}: atributo viewBox ausente.`);
  }

  const forbiddenPatterns = [
    { regex: /\bNaN\b/, label: "NaN" },
    { regex: /\bundefined\b/, label: "undefined" },
    { regex: /\bInfinity\b/, label: "Infinity" },
    { regex: /\[object Object\]/, label: "[object Object]" },
  ];

  for (const { regex, label } of forbiddenPatterns) {
    if (regex.test(trimmed)) {
      errors.push(`${fileName}: valor inválido "${label}" encontrado no SVG.`);
    }
  }

  // Verifica balanceamento básico de tags <svg>...</svg> e <g>...</g>
  const openG = (trimmed.match(/<g(?:\s|>)/g) || []).length;
  const closeG = (trimmed.match(/<\/g>/g) || []).length;
  if (openG !== closeG) {
    errors.push(
      `${fileName}: tags <g> desbalanceadas (${openG} abertas vs ${closeG} fechadas).`
    );
  }

  return errors;
}

export function extractLocalAssetRefs(readmeContent) {
  const refs = new Set();
  for (const match of readmeContent.matchAll(
    /(?:src|srcset)=["'](\.\/assets\/[^"']+)["']/g
  )) {
    refs.add(match[1]);
  }
  return Array.from(refs);
}

export function extractExternalUrls(readmeContent) {
  const urls = new Set();
  for (const match of readmeContent.matchAll(
    /https?:\/\/[^\s"'<>)\]]+/g
  )) {
    const cleaned = match[0].replace(/[.,;]+$/, "");
    urls.add(cleaned);
  }
  return Array.from(urls);
}

async function checkUrl(url) {
  const tryFetch = async (method) => {
    const res = await fetch(url, {
      method,
      redirect: "follow",
      signal: AbortSignal.timeout(LINK_CHECK_TIMEOUT_MS),
      headers: {
        "User-Agent": `${USERNAME}-profile-validator`,
      },
    });
    return res.status;
  };

  try {
    let status = await tryFetch("HEAD");
    if (status === 405 || status === 403 || status === 501 || status === 400) {
      status = await tryFetch("GET");
    }
    return { url, status, ok: status >= 200 && status < 400 };
  } catch (err) {
    return { url, status: 0, ok: false, error: err.message };
  }
}

async function checkUrlsWithConcurrency(urls, concurrency = LINK_CONCURRENCY) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < urls.length) {
      const current = urls[index];
      index += 1;
      results.push(await checkUrl(current));
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, urls.length) }, () => worker())
  );

  return results;
}

export async function runValidation(rootDir = process.cwd(), options = {}) {
  const errors = [];
  const warnings = [];
  const readmePath = path.join(rootDir, "README.md");
  const assetsDir = path.join(rootDir, "assets");
  const dataPath = path.join(rootDir, "data", "profile-data.json");
  const historyPath = path.join(rootDir, "data", "metrics-history.json");

  if (!fs.existsSync(readmePath)) {
    errors.push("README.md não encontrado na raiz do repositório.");
    return { errors, warnings, checkedAssets: 0, checkedLinks: 0 };
  }

  const readmeContent = fs.readFileSync(readmePath, "utf8");

  // 1) Validação de marcadores do README
  for (const [startMarker, endMarker] of README_MARKERS) {
    const startIdx = readmeContent.indexOf(startMarker);
    const endIdx = readmeContent.indexOf(endMarker);
    if (startIdx === -1 || endIdx === -1) {
      errors.push(`Marcadores ausentes no README.md: ${startMarker} / ${endMarker}`);
    } else if (endIdx < startIdx) {
      errors.push(
        `Marcadores invertidos no README.md: ${endMarker} aparece antes de ${startMarker}.`
      );
    } else {
      const body = readmeContent
        .slice(startIdx + startMarker.length, endIdx)
        .trim();
      if (!body) {
        warnings.push(`Seção vazia entre ${startMarker} e ${endMarker}.`);
      }
    }
  }

  for (const [startMarker, endMarker] of OPTIONAL_README_MARKERS) {
    const startIdx = readmeContent.indexOf(startMarker);
    const endIdx = readmeContent.indexOf(endMarker);
    if (startIdx === -1 && endIdx === -1) {
      continue;
    }
    if (startIdx === -1 || endIdx === -1) {
      errors.push(
        `Marcadores opcionais incompletos no README.md: ${startMarker} / ${endMarker}`
      );
    } else if (endIdx < startIdx) {
      errors.push(
        `Marcadores opcionais invertidos no README.md: ${endMarker} aparece antes de ${startMarker}.`
      );
    }
  }

  // 2) Validação de assets locais referenciados no README + pares Dark/Light
  const assetRefs = extractLocalAssetRefs(readmeContent);
  if (assetRefs.length === 0) {
    warnings.push("Nenhum asset local (./assets/*) referenciado no README.md.");
  }

  for (const relRef of assetRefs) {
    const fullPath = path.resolve(rootDir, relRef);
    if (!fs.existsSync(fullPath)) {
      errors.push(`Asset referenciado no README.md não existe: ${relRef}`);
      continue;
    }

    if (relRef.endsWith(".svg")) {
      const svgText = fs.readFileSync(fullPath, "utf8");
      errors.push(...validateSvgContent(relRef, svgText));

      // Verifica se existe o par Dark <-> Light correspondente
      const pairPath = relRef.endsWith("-light.svg")
        ? relRef.replace(/-light\.svg$/, ".svg")
        : relRef.replace(/\.svg$/, "-light.svg");
      if (!fs.existsSync(path.resolve(rootDir, pairPath))) {
        warnings.push(`Par Dark/Light ausente para ${relRef}: esperado ${pairPath}`);
      }
    }
  }

  // 3) Verifica se há SVGs órfãos em assets/ não referenciados no README
  if (fs.existsSync(assetsDir)) {
    const referencedNames = new Set(assetRefs.map((ref) => path.basename(ref)));
    for (const file of fs.readdirSync(assetsDir)) {
      if (file.endsWith(".svg") && !referencedNames.has(file)) {
        warnings.push(`SVG em assets/${file} não está referenciado no README.md.`);
      }
    }
  }

  // 4) Validação do data/profile-data.json (se existir)
  if (fs.existsSync(dataPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(dataPath, "utf8"));
      if (parsed.schemaVersion !== 1) {
        warnings.push(
          `data/profile-data.json: schemaVersion inesperado (${parsed.schemaVersion}).`
        );
      }
      if (!Array.isArray(parsed.featuredProjects) || parsed.featuredProjects.length === 0) {
        warnings.push("data/profile-data.json: featuredProjects está vazio.");
      }
    } catch (err) {
      errors.push(`data/profile-data.json inválido: ${err.message}`);
    }
  } else {
    warnings.push(
      "data/profile-data.json ainda não foi gerado (rode node scripts/update-readme.mjs ou export-portfolio-data.mjs)."
    );
  }

  // 4b) Validação do data/metrics-history.json (se existir)
  if (fs.existsSync(historyPath)) {
    try {
      const parsedHistory = JSON.parse(fs.readFileSync(historyPath, "utf8"));
      if (
        parsedHistory.schemaVersion !== 1 ||
        !Array.isArray(parsedHistory.snapshots)
      ) {
        errors.push(
          "data/metrics-history.json: estrutura inválida (esperado schemaVersion: 1 e array snapshots)."
        );
      }
    } catch (err) {
      errors.push(`data/metrics-history.json inválido: ${err.message}`);
    }
  }

  // 5) Verificação opcional de links externos
  let checkedLinks = 0;
  if (options.checkLinks) {
    const urls = extractExternalUrls(readmeContent).filter(
      (url) => !url.startsWith("mailto:")
    );
    const linkResults = await checkUrlsWithConcurrency(urls);
    checkedLinks = linkResults.length;

    for (const result of linkResults) {
      if (!result.ok) {
        // LinkedIn frequentemente bloqueia bots com HTTP 999
        if (result.url.includes("linkedin.com") && result.status === 999) {
          continue;
        }
        const reason = result.status ? `HTTP ${result.status}` : result.error;
        warnings.push(`Link inacessível (${reason}): ${result.url}`);
      }
    }
  }

  return {
    errors,
    warnings,
    checkedAssets: assetRefs.length,
    checkedLinks,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const result = await runValidation(process.cwd(), options);

  console.log(
    `Validação concluída: ${result.checkedAssets} assets verificados${
      options.checkLinks ? `, ${result.checkedLinks} links testados` : ""
    }.`
  );

  if (result.warnings.length > 0) {
    console.warn(`\n⚠️  Avisos (${result.warnings.length}):`);
    for (const warning of result.warnings) {
      console.warn(`  - ${warning}`);
    }
  }

  if (result.errors.length > 0) {
    console.error(`\n❌ Erros (${result.errors.length}):`);
    for (const error of result.errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  if (options.strict && result.warnings.length > 0) {
    console.error("\n❌ Falha em modo --strict devido a avisos pendentes.");
    process.exit(1);
  }

  console.log("\n✅ Perfil válido!");
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("validate-profile.mjs")) {
  main().catch((err) => {
    console.error("Erro inesperado na validação:", err);
    process.exit(1);
  });
}
