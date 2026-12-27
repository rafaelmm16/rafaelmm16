import {
  CURATED_PROJECTS,
  CURRENT_FOCUS_WINDOW_DAYS,
  IGNORED_REPOS,
  MAX_PROJECTS,
  USERNAME,
} from "./config.mjs";
import {
  escapeMarkdownCell,
  formatDateTimeBR,
  formatRepoTitle,
  getRepoShortTitle,
  normalizeTechs,
  truncateText,
} from "./format.mjs";

export function buildLinks(repo) {
  const links = [];
  const homepage = repo.homepage?.trim();

  if (homepage && /^https?:\/\//i.test(homepage)) {
    links.push(`[Deploy](${homepage})`);
  }

  links.push(`[Código](${repo.html_url})`);
  return links.join(" &bull; ");
}

export function selectFeaturedRepos(repos) {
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

export function buildProjectsTable(selectedRepos, deployStatusMap = null) {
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

export function resolveCurrentFocus(
  rawCommits,
  projectRepos,
  deployStatusMap = null
) {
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
  const homepage = repoObj?.homepage?.trim() || null;
  const deployStatus = homepage ? deployStatusMap?.get(repoKey) || null : null;

  return {
    repoName: top.repoName,
    repoUrl: top.repoUrl,
    icon,
    title,
    technologies: techs,
    commitCountInWindow: recentWindow.length > 0 ? top.count : 0,
    windowDays: CURRENT_FOCUS_WINDOW_DAYS,
    latestCommit: top.latest,
    homepage: homepage && /^https?:\/\//i.test(homepage) ? homepage : null,
    deployStatus,
  };
}

export function buildCurrentFocusSection(
  rawCommits,
  projectRepos,
  deployStatusMap = null
) {
  const focus = resolveCurrentFocus(rawCommits, projectRepos, deployStatusMap);
  if (!focus) return null;

  const techBadges = focus.technologies
    .map((t) => `\`${escapeMarkdownCell(t)}\``)
    .join(" ");

  const countSuffix =
    focus.commitCountInWindow > 1
      ? ` _(${focus.commitCountInWindow} commits nos últimos ${focus.windowDays} dias)_`
      : "";

  const deploySegment = focus.homepage
    ? ` &bull; [Ver Deploy](${focus.homepage})`
    : "";

  return [
    `> **🎯 Foco Atual:** ${focus.icon} [**${escapeMarkdownCell(focus.title)}**](${focus.repoUrl})${countSuffix}${techBadges ? ` — ${techBadges}` : ""}`,
    `>`,
    `> Último commit em \`${focus.latestCommit.date}\`: ${focus.latestCommit.details}${deploySegment}`,
  ].join("\n");
}

export function buildReleasesTable(releases) {
  if (!releases?.length) {
    return "_Nenhuma release publicada recentemente._";
  }

  const lines = [
    "| Data | Projeto | Versão | Release |",
    "| :---: | :--- | :---: | :--- |",
  ];

  for (const rel of releases) {
    const repoLabel = escapeMarkdownCell(getRepoShortTitle(rel.repoName));
    const tagBadge = `[\`${escapeMarkdownCell(rel.tag)}\`](${rel.url})`;
    const title = escapeMarkdownCell(truncateText(rel.name || rel.tag, 64));
    const downloadLink = rel.downloadAsset?.url
      ? ` &bull; [Download](${rel.downloadAsset.url})`
      : "";

    lines.push(
      `| \`${rel.date}\` | [**${repoLabel}**](${rel.repoUrl}) | ${tagBadge} | ${title}${downloadLink} |`
    );
  }

  return lines.join("\n");
}

export function buildRecentActivityTable(activityItems) {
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

export function buildLastUpdatedFooter(date = new Date()) {
  const formattedDateTime = formatDateTimeBR(date);
  return [
    `<p align="center">`,
    `  <sub>🤖 Atualizado automaticamente via <a href="https://github.com/${USERNAME}/${USERNAME}/actions/workflows/update-readme.yml">GitHub Actions</a> &bull; Dark &amp; Light Mode nativo &bull; Última sincronização: <strong>${formattedDateTime}</strong></sub>`,
    `</p>`,
  ].join("\n");
}

export function replaceSection(content, startMarker, endMarker, body, eol) {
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
