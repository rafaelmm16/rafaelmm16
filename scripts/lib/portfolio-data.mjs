import { CURATED_PROJECTS, USERNAME } from "./config.mjs";
import { formatRepoTitle, normalizeTechs } from "./format.mjs";

/**
 * Monta o JSON estruturado (data/profile-data.json) para consumo direto pelo
 * portfólio (rafaelmm16.github.io), mantendo projetos, métricas e status em
 * uma única fonte de verdade.
 */
export function buildPortfolioData({
  user,
  stats,
  streak,
  rhythm,
  featuredRepos,
  deployStatusMap,
  recentActivity,
  currentFocus,
  latestReleases = null,
  metricsHistory = null,
}) {
  const projects = (featuredRepos || []).map((repo) => {
    const key = repo.name.toLowerCase();
    const curated = CURATED_PROJECTS[key];
    const homepage =
      repo.homepage?.trim() && /^https?:\/\//i.test(repo.homepage.trim())
        ? repo.homepage.trim()
        : null;

    return {
      slug: key,
      name: repo.name,
      fullName: repo.full_name || `${USERNAME}/${repo.name}`,
      icon: curated?.icon || "📦",
      title: curated?.title || formatRepoTitle(repo.name),
      pinned: Boolean(curated?.pinned),
      description:
        curated?.description ||
        repo.description ||
        "Projeto desenvolvido e disponível no GitHub.",
      technologies: normalizeTechs(repo, curated),
      language: repo.language || null,
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0,
      repoUrl: repo.html_url,
      homepage,
      deployStatus: homepage ? deployStatusMap?.get(key) || "unknown" : null,
      pushedAt: repo.pushed_at || null,
    };
  });

  return {
    schemaVersion: 1,
    username: user?.login || USERNAME,
    profile: {
      name: user?.name || "Rafael Merlo Mendes",
      bio: user?.bio || null,
      location: user?.location || null,
      blog: user?.blog || "https://rafaelmm16.github.io/",
      avatarUrl: user?.avatar_url || null,
      htmlUrl: user?.html_url || `https://github.com/${USERNAME}`,
      createdAt: user?.created_at || null,
    },
    stats: stats
      ? {
          totalCommits: stats.totalCommits,
          publicRepos: stats.publicRepos,
          ownRepos: stats.ownRepos,
          totalPRs: stats.totalPRs,
          totalStars: stats.totalStars,
          followers: stats.followers,
          topLanguages: (stats.topLanguages || []).map((lang) => ({
            name: lang.name,
            percent: Number(lang.percent.toFixed(2)),
            reposCount: lang.count,
          })),
        }
      : null,
    streak: streak?.ok
      ? {
          totalContributions: streak.totalContributions,
          totalRange: streak.totalRange,
          currentStreak: streak.currentStreak,
          currentRange: streak.currentRange,
          longestStreak: streak.longestStreak,
          longestRange: streak.longestRange,
          exactDailyCounts: Boolean(streak.exactDailyCounts),
          recentDays: streak.recentDays || [],
        }
      : null,
    codingRhythm: rhythm?.ok
      ? {
          sampleSize: rhythm.sampleSize,
          peakPeriod: rhythm.peakPeriod?.id || null,
          persona: rhythm.peakPeriod?.persona || null,
          peakWeekday: rhythm.peakWeekday?.label || null,
          periods: (rhythm.periods || []).map((p) => ({
            id: p.id,
            label: p.label,
            range: p.range,
            count: p.count,
            percent: Number(p.percent.toFixed(1)),
          })),
          weekdays: (rhythm.weekdays || []).map((d) => ({
            id: d.id,
            short: d.short,
            label: d.label,
            count: d.count,
            percent: Number(d.percent.toFixed(1)),
          })),
        }
      : null,
    currentFocus: currentFocus
      ? {
          repoName: currentFocus.repoName,
          title: currentFocus.title,
          icon: currentFocus.icon,
          repoUrl: currentFocus.repoUrl,
          technologies: currentFocus.technologies,
          commitCountInWindow: currentFocus.commitCountInWindow,
          windowDays: currentFocus.windowDays,
          homepage: currentFocus.homepage,
          deployStatus: currentFocus.deployStatus,
          latestCommit: {
            sha: currentFocus.latestCommit?.shortSha || null,
            message: currentFocus.latestCommit?.message || null,
            date: currentFocus.latestCommit?.date || null,
            url: currentFocus.latestCommit?.commitUrl || null,
          },
        }
      : null,
    featuredProjects: projects,
    recentActivity: (recentActivity?.items || []).map((item) => ({
      date: item.date,
      timestamp: item.timestamp,
      action: item.action,
      repoName: item.repoName,
      repoUrl: item.repoUrl,
    })),
    ...(latestReleases?.items?.length
      ? {
          latestReleases: latestReleases.items.map((rel) => ({
            date: rel.date,
            repoName: rel.repoName,
            repoUrl: rel.repoUrl,
            tag: rel.tag,
            name: rel.name,
            url: rel.url,
            downloadUrl: rel.downloadAsset?.url || null,
          })),
        }
      : {}),
    ...(metricsHistory?.snapshots?.length
      ? { metricsHistory: metricsHistory.snapshots }
      : {}),
  };
}
