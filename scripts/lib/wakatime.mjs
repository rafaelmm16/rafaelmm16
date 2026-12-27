import { REQUEST_TIMEOUT_MS, USERNAME } from "./config.mjs";

const WAKATIME_ENDPOINT =
  "https://wakatime.com/api/v1/users/current/stats/last_7_days";
const MAX_WAKATIME_LANGS = 5;
const BAR_WIDTH = 18;

export function buildAsciiBar(percent, width = BAR_WIDTH) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const filled = Math.round((clamped / 100) * width);
  return `${"█".repeat(filled)}${"░".repeat(width - filled)}`;
}

export async function fetchWakaTimeStats(
  apiKey = process.env.WAKATIME_API_KEY || ""
) {
  const trimmedKey = String(apiKey || "").trim();
  if (!trimmedKey) {
    return {
      enabled: false,
      ok: false,
      status: "not_configured",
      statusLabel: "Não configurado",
      data: null,
    };
  }

  const encodedKey = Buffer.from(trimmedKey).toString("base64");

  try {
    const response = await fetch(WAKATIME_ENDPOINT, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Authorization: `Basic ${encodedKey}`,
        Accept: "application/json",
        "User-Agent": `${USERNAME}-readme-updater`,
      },
    });

    if (response.status === 202) {
      return {
        enabled: true,
        ok: false,
        status: "pending",
        statusLabel: "Configurado (processando estatísticas)",
        data: null,
      };
    }

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status} ${response.statusText}`.trim()
      );
    }

    const payload = await response.json();
    const raw = payload?.data;
    if (!raw || !Array.isArray(raw.languages) || raw.languages.length === 0) {
      return {
        enabled: true,
        ok: false,
        status: "no_data",
        statusLabel: "Configurado (aguardando atividade nos últimos 7d)",
        data: null,
      };
    }

    const languages = raw.languages
      .filter((lang) => lang?.name && (lang.percent || 0) > 0)
      .slice(0, MAX_WAKATIME_LANGS)
      .map((lang) => ({
        name: lang.name,
        text: lang.text || `${Math.round((lang.total_seconds || 0) / 60)} mins`,
        percent: Number(lang.percent || 0),
      }));

    if (languages.length === 0) {
      return {
        enabled: true,
        ok: false,
        status: "no_data",
        statusLabel: "Configurado (aguardando atividade nos últimos 7d)",
        data: null,
      };
    }

    const humanReadableTotal =
      raw.human_readable_total_including_other_language ||
      raw.human_readable_total ||
      "";

    return {
      enabled: true,
      ok: true,
      status: "active",
      statusLabel: humanReadableTotal
        ? `Ativo (${humanReadableTotal})`
        : "Ativo",
      data: {
        humanReadableTotal,
        dailyAverage:
          raw.human_readable_daily_average_including_other_language ||
          raw.human_readable_daily_average ||
          "",
        languages,
      },
    };
  } catch (err) {
    console.warn("Aviso: falha ao consultar WakaTime:", err.message);
    return {
      enabled: true,
      ok: false,
      status: "error",
      statusLabel: `Erro na API (${err.message})`,
      data: null,
    };
  }
}

export function buildWakaTimeMarkdown(wakatimeResult) {
  if (!wakatimeResult?.ok || !wakatimeResult.data?.languages?.length) {
    return "";
  }

  const { humanReadableTotal, dailyAverage, languages } = wakatimeResult.data;
  const maxNameLen = Math.max(...languages.map((l) => l.name.length), 10);
  const maxTextLen = Math.max(...languages.map((l) => l.text.length), 8);

  const chartLines = languages.map((lang) => {
    const nameCol = lang.name.padEnd(maxNameLen + 2, " ");
    const timeCol = lang.text.padEnd(maxTextLen + 2, " ");
    const bar = buildAsciiBar(lang.percent);
    const pct = `${lang.percent.toFixed(1).padStart(5, " ")}%`;
    return `${nameCol}${timeCol}${bar}  ${pct}`;
  });

  const summaryParts = [];
  if (humanReadableTotal) summaryParts.push(`Total: **${humanReadableTotal}**`);
  if (dailyAverage) summaryParts.push(`Média diária: **${dailyAverage}**`);
  const summaryLine = summaryParts.length
    ? `\n\n> ${summaryParts.join(" &bull; ")}\n`
    : "\n";

  return [
    `<details>`,
    `  <summary><strong>⏱️ Tempo de Código na Semana (WakaTime)</strong></summary>${summaryLine}`,
    "```text",
    ...chartLines,
    "```",
    `</details>`,
  ].join("\n");
}
