import { SVG_THEMES, getLanguageColor } from "./config.mjs";
import { escapeXml, formatNumber, formatShortIsoDateBR } from "./format.mjs";

const FONT_FAMILY =
  "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif";

export function buildGitHubStatsSvg(stats, themeName = "dark") {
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
      <text x="24" y="11.5" font-family="${FONT_FAMILY}" font-size="13" font-weight="500" fill="${t.textSecondary}">
        ${escapeXml(row.label)}
      </text>
      <text x="256" y="11.5" text-anchor="end" font-family="${FONT_FAMILY}" font-size="13.5" font-weight="700" fill="${t.textPrimary}">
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

  <text x="24" y="34" font-family="${FONT_FAMILY}" font-size="16" font-weight="700" fill="${t.title}" letter-spacing="0.1">
    Estatísticas do GitHub
  </text>

  <line x1="306" y1="50" x2="306" y2="170" stroke="${t.divider}" stroke-width="1" />

  ${rowsMarkup}

  <!-- Commits Ring -->
  <g transform="translate(383, 102)">
    <circle cx="0" cy="0" r="${radius}" fill="${t.ringFill}" fill-opacity="${t.ringFillOpacity}" stroke="${t.trackBg}" stroke-width="6" />
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="url(#statsAccent${suffix})" stroke-width="6" stroke-linecap="round"
      stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)" />
    <text x="0" y="-4" text-anchor="middle" font-family="${FONT_FAMILY}" font-size="22" font-weight="800" fill="${t.textPrimary}">
      ${escapeXml(formatNumber(stats.totalCommits))}
    </text>
    <text x="0" y="15" text-anchor="middle" font-family="${FONT_FAMILY}" font-size="9.5" font-weight="700" fill="${t.accentText}" letter-spacing="1.1">
      COMMITS
    </text>
  </g>

  <text x="383" y="172" text-anchor="middle" font-family="${FONT_FAMILY}" font-size="11" font-weight="500" fill="${t.textSubtle}">
    no GitHub desde ${escapeXml(stats.createdYear)}
  </text>
</svg>
`;
}

export function buildTopLangsSvg(stats, themeName = "dark") {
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
      <text x="16" y="0" font-family="${FONT_FAMILY}" font-size="12.5" font-weight="600" fill="${t.textLegend}">
        ${escapeXml(lang.name)}
      </text>
      <text x="156" y="0" text-anchor="end" font-family="${FONT_FAMILY}" font-size="12" font-weight="500" fill="${t.textMuted}">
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

  <text x="24" y="34" font-family="${FONT_FAMILY}" font-size="16" font-weight="700" fill="${t.title}" letter-spacing="0.1">
    Linguagens Mais Utilizadas
  </text>

  <!-- Stacked Language Progress Bar -->
  <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="5" fill="${t.trackBg}" />
  <g clip-path="url(#progressBarClip${suffix})">
      ${segmentsMarkup}
  </g>

  <!-- Legend -->
  ${legendMarkup}

  <text x="24" y="180" font-family="${FONT_FAMILY}" font-size="10.5" fill="${t.textSubtle}">
    Distribuição ponderada entre ${escapeXml(stats.ownRepos)} repositórios públicos autorais
  </text>
</svg>
`;
}

export function buildGitHubStreakSvg(streak, themeName = "dark") {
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
  <g transform="translate(82.5, 0)" text-anchor="middle" font-family="${FONT_FAMILY}">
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
  <g transform="translate(247.5, 0)" text-anchor="middle" font-family="${FONT_FAMILY}">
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
  <g transform="translate(412.5, 0)" text-anchor="middle" font-family="${FONT_FAMILY}">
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

export function buildActivityGraphSvg(streak, themeName = "dark") {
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
  const yMax = streak.exactDailyCounts
    ? Math.max(4, Math.ceil(rawMax * 1.15))
    : 4;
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
      const cp1y = Math.min(
        chartBottom,
        Math.max(chartTop, p1.y + (p2.y - p0.y) / 6)
      );
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.min(
        chartBottom,
        Math.max(chartTop, p2.y - (p3.y - p1.y) / 6)
      );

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
    <text x="${chartLeft - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-family="${FONT_FAMILY}" font-size="10" fill="${t.textSubtle}">${escapeXml(label)}</text>`;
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
      const anchor =
        idx === 0 ? "start" : idx === points.length - 1 ? "end" : "middle";
      return `
    <text x="${pt.x.toFixed(1)}" y="${chartBottom + 18}" text-anchor="${anchor}" font-family="${FONT_FAMILY}" font-size="10.5" fill="${t.textSubtle}">${escapeXml(formatShortIsoDateBR(pt.date, false))}</text>`;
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

  <text x="24" y="34" font-family="${FONT_FAMILY}" font-size="16" font-weight="700" fill="${t.title}" letter-spacing="0.1">
    Atividade nos Últimos ${days.length} Dias
  </text>
  <text x="${chartRight}" y="34" text-anchor="end" font-family="${FONT_FAMILY}" font-size="12" font-weight="600" fill="${t.textMuted}">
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

  <text x="24" y="200" font-family="${FONT_FAMILY}" font-size="10.5" fill="${t.textSubtle}">
    Ritmo diário de contribuições no GitHub (fuso de Brasília)
  </text>
</svg>
`;
}

export function buildCodingRhythmSvg(rhythm, themeName = "dark") {
  const t = SVG_THEMES[themeName] || SVG_THEMES.dark;
  const suffix = themeName === "light" ? "Light" : "";
  const width = 856;
  const height = 215;

  const periodBarX = 166;
  const periodBarW = 196;
  const periodBarH = 9;
  const maxPeriodCount = Math.max(
    1,
    ...(rhythm.periods || []).map((p) => p.count)
  );

  const periodsMarkup = (rhythm.periods || [])
    .map((period, idx) => {
      const y = 78 + idx * 29;
      const fillW = Math.max(
        period.count > 0 ? 6 : 0,
        (period.percent / 100) * periodBarW
      );
      const isPeak = period.count === maxPeriodCount && period.count > 0;
      const pctText = `${Math.round(period.percent)}%`;

      return `
    <g transform="translate(24, ${y})">
      <text x="0" y="0" font-family="${FONT_FAMILY}" font-size="12.5" font-weight="${isPeak ? "700" : "600"}" fill="${isPeak ? t.textPrimary : t.textSecondary}">
        ${escapeXml(period.label)}
      </text>
      <text x="72" y="0" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="500" fill="${t.textSubtle}">
        ${escapeXml(period.range)}
      </text>
      <rect x="${periodBarX - 24}" y="-8.5" width="${periodBarW}" height="${periodBarH}" rx="4.5" fill="${t.trackBg}" />
      ${fillW > 0 ? `<rect x="${periodBarX - 24}" y="-8.5" width="${fillW.toFixed(1)}" height="${periodBarH}" rx="4.5" fill="${isPeak ? `url(#rhythmAccent${suffix})` : t.accentStart}" opacity="${isPeak ? "1" : "0.72"}" />` : ""}
      <text x="386" y="0" text-anchor="end" font-family="${FONT_FAMILY}" font-size="12" font-weight="${isPeak ? "700" : "500"}" fill="${isPeak ? t.accentText : t.textMuted}">
        ${escapeXml(pctText)}
      </text>
    </g>`;
    })
    .join("");

  // Lado direito: barras verticais por dia da semana (Dom..Sáb)
  const weekdays = rhythm.weekdays || [];
  const maxDayCount = Math.max(1, ...weekdays.map((d) => d.count));
  const chartLeft = 466;
  const chartBottom = 158;
  const maxBarH = 82;
  const colStep = 52;
  const barW = 24;

  const weekdaysMarkup = weekdays
    .map((day, idx) => {
      const cx = chartLeft + idx * colStep + barW / 2;
      const x = chartLeft + idx * colStep;
      const barH =
        day.count > 0 ? Math.max(8, (day.count / maxDayCount) * maxBarH) : 4;
      const y = chartBottom - barH;
      const isPeak = day.count === maxDayCount && day.count > 0;

      return `
    <g>
      <rect x="${x}" y="${chartBottom - maxBarH}" width="${barW}" height="${maxBarH}" rx="6" fill="${t.trackBg}" opacity="0.45" />
      <rect x="${x}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="6" fill="${isPeak ? `url(#rhythmBarPeak${suffix})` : day.count > 0 ? t.accentStart : t.trackBg}" opacity="${isPeak ? "1" : day.count > 0 ? "0.75" : "0.6"}" />
      ${day.count > 0 ? `<text x="${cx}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-family="${FONT_FAMILY}" font-size="10.5" font-weight="${isPeak ? "700" : "600"}" fill="${isPeak ? t.accentText : t.textMuted}">${escapeXml(String(day.count))}</text>` : ""}
      <text x="${cx}" y="${chartBottom + 16}" text-anchor="middle" font-family="${FONT_FAMILY}" font-size="11" font-weight="${isPeak ? "700" : "500"}" fill="${isPeak ? t.textPrimary : t.textSubtle}">
        ${escapeXml(day.short)}
      </text>
    </g>`;
    })
    .join("");

  const peakSummary = `${rhythm.peakPeriod?.persona || "Ritmo Ativo"} • pico: ${rhythm.peakWeekday?.label || "Semana"}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Ritmo de codificação de ${escapeXml(rhythm.username)}">
  <defs>
    <linearGradient id="rhythmBg${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgStart}" />
      <stop offset="55%" stop-color="${t.bgMid}" />
      <stop offset="100%" stop-color="${t.bgEnd}" />
    </linearGradient>
    <linearGradient id="rhythmAccent${suffix}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accentStart}" />
      <stop offset="55%" stop-color="${t.accentMid}" />
      <stop offset="100%" stop-color="${t.accentEnd}" />
    </linearGradient>
    <linearGradient id="rhythmBarPeak${suffix}" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="${t.accentStart}" />
      <stop offset="55%" stop-color="${t.accentMid}" />
      <stop offset="100%" stop-color="${t.accentEnd}" />
    </linearGradient>
    <linearGradient id="rhythmBorder${suffix}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.borderStart}" stop-opacity="${t.borderOpacityStart}" />
      <stop offset="50%" stop-color="${t.borderMid}" stop-opacity="${t.borderOpacityMid}" />
      <stop offset="100%" stop-color="${t.borderEnd}" stop-opacity="${t.borderOpacityEnd}" />
    </linearGradient>
    <radialGradient id="rhythmGlow${suffix}" cx="22%" cy="76%" r="44%">
      <stop offset="0%" stop-color="${t.glowPrimary}" stop-opacity="${t.glowOpacity}" />
      <stop offset="100%" stop-color="${t.glowPrimary}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="${width}" height="${height}" rx="14" fill="url(#rhythmBg${suffix})" />
  <rect width="${width}" height="${height}" rx="14" fill="url(#rhythmGlow${suffix})" />
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="13.25" fill="none" stroke="url(#rhythmBorder${suffix})" stroke-width="1.2" />
  <rect x="24" y="0" width="128" height="2.5" rx="1.25" fill="url(#rhythmAccent${suffix})" />

  <text x="24" y="34" font-family="${FONT_FAMILY}" font-size="16" font-weight="700" fill="${t.title}" letter-spacing="0.1">
    Ritmo de Codificação
  </text>
  <text x="832" y="34" text-anchor="end" font-family="${FONT_FAMILY}" font-size="12" font-weight="600" fill="${t.textMuted}">
    ${escapeXml(peakSummary)}
  </text>

  <!-- Subheaders -->
  <text x="24" y="55" font-family="${FONT_FAMILY}" font-size="11" font-weight="600" fill="${t.textSubtle}" letter-spacing="0.4">
    POR PERÍODO DO DIA (BRT)
  </text>
  <text x="466" y="55" font-family="${FONT_FAMILY}" font-size="11" font-weight="600" fill="${t.textSubtle}" letter-spacing="0.4">
    COMMITS POR DIA DA SEMANA
  </text>

  <!-- Center Divider -->
  <line x1="436" y1="50" x2="436" y2="178" stroke="${t.divider}" stroke-width="1" />

  <!-- Period Horizontal Bars -->
  ${periodsMarkup}

  <!-- Weekday Vertical Bars -->
  ${weekdaysMarkup}

  <text x="24" y="200" font-family="${FONT_FAMILY}" font-size="10.5" fill="${t.textSubtle}">
    Baseado nos últimos ${escapeXml(formatNumber(rhythm.sampleSize))} commits públicos (horário de Brasília)
  </text>
</svg>
`;
}
