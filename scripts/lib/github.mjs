import {
  ACTIVITY_GRAPH_DAYS,
  DEPLOY_CHECK_TIMEOUT_MS,
  EXTRA_RELEASE_REPOS,
  EXTRA_REPOS,
  IGNORED_REPOS,
  MAX_ACTIVITY,
  MAX_ACTIVITY_PER_REPO,
  MAX_RELEASES,
  MAX_RELEASES_PER_REPO,
  REQUEST_TIMEOUT_MS,
  TIME_ZONE,
  TOKEN,
  TOP_LANGS_COUNT,
  USERNAME,
} from "./config.mjs";
import {
  escapeMarkdownCell,
  formatDateBR,
  formatDateRangeBR,
  formatShortIsoDateBR,
  isLowSignalCommitMessage,
  truncateText,
} from "./format.mjs";

export function getGitHubHeaders(token = TOKEN) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": `${USERNAME}-readme-updater`,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

export async function fetchJson(url, options = {}) {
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

export async function checkDeployStatus(url) {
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

export async function checkDeploysForRepos(repos) {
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

export async function fetchUserProfile() {
  return fetchJson(`https://api.github.com/users/${USERNAME}`);
}

export async function fetchRepos() {
  return fetchJson(
    `https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=pushed`
  );
}

export async function fetchExtraRepos() {
  if (!EXTRA_REPOS.length) return [];

  const results = await Promise.all(
    EXTRA_REPOS.map(async (fullName) => {
      try {
        return await fetchJson(`https://api.github.com/repos/${fullName}`);
      } catch (err) {
        console.warn(
          `Aviso: falha ao buscar repositório extra ${fullName}:`,
          err.message
        );
        return null;
      }
    })
  );

  return results.filter(Boolean);
}

export function selectLatestReleases(
  releases,
  maxItems = MAX_RELEASES,
  maxPerRepo = MAX_RELEASES_PER_REPO
) {
  const sorted = [...releases].sort((a, b) => b.timestamp - a.timestamp);
  const selected = [];
  const perRepoCount = new Map();

  for (const rel of sorted) {
    const repoKey = String(rel.repoFullName || rel.repoName || "").toLowerCase();
    const count = perRepoCount.get(repoKey) || 0;
    if (count >= maxPerRepo) continue;
    perRepoCount.set(repoKey, count + 1);
    selected.push(rel);
    if (selected.length >= maxItems) break;
  }

  return selected;
}

export async function fetchLatestReleases(repos = []) {
  const targetMap = new Map();

  for (const repo of repos) {
    if (
      !repo?.full_name ||
      repo.fork ||
      repo.archived ||
      repo.private ||
      IGNORED_REPOS.has(String(repo.name || "").toLowerCase())
    ) {
      continue;
    }
    targetMap.set(repo.full_name.toLowerCase(), {
      fullName: repo.full_name,
      name: repo.name,
      htmlUrl: repo.html_url || `https://github.com/${repo.full_name}`,
    });
  }

  for (const fullName of EXTRA_RELEASE_REPOS) {
    const key = fullName.toLowerCase();
    if (!targetMap.has(key)) {
      const name = fullName.includes("/") ? fullName.split("/")[1] : fullName;
      targetMap.set(key, {
        fullName,
        name,
        htmlUrl: `https://github.com/${fullName}`,
      });
    }
  }

  const targets = Array.from(targetMap.values());
  let succeededCount = 0;

  const perRepoReleases = await Promise.all(
    targets.map(async (target) => {
      try {
        const list = await fetchJson(
          `https://api.github.com/repos/${target.fullName}/releases?per_page=3`
        );
        succeededCount += 1;
        if (!Array.isArray(list)) return [];

        return list
          .filter((rel) => rel && !rel.draft)
          .map((rel) => {
            const rawDate = rel.published_at || rel.created_at;
            const timestamp = new Date(rawDate).getTime();
            const assets = Array.isArray(rel.assets) ? rel.assets : [];
            const preferredAsset =
              assets.find((a) => /\.apk$/i.test(a.name || "")) ||
              assets.find((a) => /\.(exe|msi|dmg|AppImage|deb|zip)$/i.test(a.name || "")) ||
              null;

            return {
              repoFullName: target.fullName,
              repoName: target.name,
              repoUrl: target.htmlUrl,
              tag: rel.tag_name || rel.name || "release",
              name: rel.name || rel.tag_name || "Release",
              url:
                rel.html_url ||
                `${target.htmlUrl}/releases/tag/${encodeURIComponent(
                  rel.tag_name || ""
                )}`,
              prerelease: Boolean(rel.prerelease),
              timestamp: Number.isNaN(timestamp) ? 0 : timestamp,
              date: formatDateBR(timestamp),
              downloadAsset: preferredAsset
                ? {
                    name: preferredAsset.name,
                    url: preferredAsset.browser_download_url,
                    downloads: Number(preferredAsset.download_count) || 0,
                  }
                : null,
            };
          });
      } catch (err) {
        console.warn(
          `Aviso: falha ao buscar releases de ${target.fullName}:`,
          err.message
        );
        return [];
      }
    })
  );

  const flat = perRepoReleases.flat().filter((r) => r.timestamp > 0);
  return {
    ok: succeededCount > 0,
    items: selectLatestReleases(flat),
  };
}

export async function fetchRecentCommits(perPage = 100) {
  try {
    const data = await fetchJson(
      `https://api.github.com/search/commits?q=author:${encodeURIComponent(
        USERNAME
      )}&sort=author-date&order=desc&per_page=${perPage}`
    );

    const items = [];
    for (const entry of data.items || []) {
      const repo = entry.repository;
      const repoName = repo?.name || "";
      if (
        !repoName ||
        repo?.private ||
        repoName.startsWith(".") ||
        IGNORED_REPOS.has(repoName.toLowerCase())
      ) {
        continue;
      }

      const authorLogin = (entry.author?.login || "").toLowerCase();
      const authorName = (entry.commit?.author?.name || "").toLowerCase();
      if (
        authorLogin === "github-actions[bot]" ||
        authorName === "github-actions[bot]"
      ) {
        continue;
      }

      const firstLine = (entry.commit?.message || "").split(/\r?\n/)[0].trim();
      if (isLowSignalCommitMessage(firstLine)) {
        continue;
      }

      const rawDate =
        entry.commit?.author?.date || entry.commit?.committer?.date;
      const timestamp = new Date(rawDate).getTime();
      if (Number.isNaN(timestamp)) {
        continue;
      }

      const shortSha = (entry.sha || "").slice(0, 7);
      const repoUrl = repo.html_url || `https://github.com/${repo.full_name}`;
      const commitUrl = entry.html_url || `${repoUrl}/commit/${entry.sha}`;

      items.push({
        key: `commit:${entry.sha}`,
        sha: entry.sha,
        shortSha,
        message: firstLine,
        commitUrl,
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

export async function fetchPublicEvents() {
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
      const repoName = fullRepo.includes("/")
        ? fullRepo.split("/")[1]
        : fullRepo;
      if (
        !repoName ||
        repoName.startsWith(".") ||
        IGNORED_REPOS.has(repoName.toLowerCase())
      ) {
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
              pr.url ||
              `https://api.github.com/repos/${fullRepo}/pulls/${prNumber}`;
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
          release.html_url ||
          `${repoUrl}/releases/tag/${encodeURIComponent(tag)}`;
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
        const branch =
          (payload.ref || "").replace(/^refs\/heads\//, "") || "main";
        const commits = Array.isArray(payload.commits) ? payload.commits : [];
        const latestCommit = commits[commits.length - 1];
        const firstLine = (latestCommit?.message || "")
          .split(/\r?\n/)[0]
          .trim();

        if (latestCommit && !isLowSignalCommitMessage(firstLine)) {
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

export function selectDiverseActivity(
  items,
  maxItems = MAX_ACTIVITY,
  maxPerRepo = MAX_ACTIVITY_PER_REPO
) {
  const sorted = [...items].sort((a, b) => b.timestamp - a.timestamp);

  // Remove duplicatas por chave e mantém apenas a release mais recente por repositório
  const seen = new Set();
  const seenReleaseRepos = new Set();
  const deduped = [];
  for (const item of sorted) {
    if (seen.has(item.key)) continue;
    const repoKey = String(item.repoName || "").toLowerCase();
    if (String(item.key || "").startsWith("release:")) {
      if (seenReleaseRepos.has(repoKey)) continue;
      seenReleaseRepos.add(repoKey);
    }
    seen.add(item.key);
    deduped.push(item);
  }

  // Diversifica a lista limitando a maxPerRepo itens por repositório
  const selected = [];
  const overflow = [];
  const perRepoCount = new Map();

  for (const item of deduped) {
    const repoKey = String(item.repoName || "").toLowerCase();
    const count = perRepoCount.get(repoKey) || 0;
    if (count < maxPerRepo && selected.length < maxItems) {
      perRepoCount.set(repoKey, count + 1);
      selected.push(item);
    } else {
      overflow.push(item);
    }
  }

  for (const item of overflow) {
    if (selected.length >= maxItems) break;
    selected.push(item);
  }

  selected.sort((a, b) => b.timestamp - a.timestamp);
  return selected;
}

export async function collectRecentActivity() {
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

  const selected = selectDiverseActivity(combined);

  return {
    ok: commitsResult.ok || eventsResult.ok,
    items: selected,
    rawCommits: commitsResult.items,
    totalCommitsCount: commitsResult.totalCount,
  };
}

export async function fetchGraphQLStats() {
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
    console.warn(
      "Aviso: fallback para REST API (GraphQL indisponível):",
      err.message
    );
    return null;
  }
}

export async function fetchRestSearchCount(endpoint) {
  try {
    const data = await fetchJson(endpoint);
    return Number(data.total_count);
  } catch (err) {
    console.warn(`Aviso: falha ao consultar ${endpoint}:`, err.message);
    return null;
  }
}

export function computeStreakMetrics(
  dayCountsMap,
  totalContributions,
  createdAtIso,
  now = new Date()
) {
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
  }).format(now);
  const yesterdayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
  }).format(new Date(now.getTime() - 86_400_000));
  // O calendário do GitHub usa UTC: entre 21h e 23h59 BRT já é o dia seguinte em UTC.
  const utcTodayIso = now.toISOString().slice(0, 10);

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

export async function collectContributionStreak(user, graphqlYears = null) {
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
      console.warn(
        "Aviso: falha ao obter streak via GraphQL, usando fallback HTML:",
        err.message
      );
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

export async function collectGitHubStats(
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
          `https://api.github.com/search/commits?q=author:${encodeURIComponent(
            USERNAME
          )}`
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
      `https://api.github.com/search/issues?q=author:${encodeURIComponent(
        USERNAME
      )}+type:pr`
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

  // Ponderação balanceada (bytes^0.5 * repos^0.5)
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

/**
 * Analisa os horários e dias da semana (em BRT) dos commits recentes
 * para gerar o card "Ritmo de Codificação" sem depender de serviços externos.
 */
export function computeCodingRhythm(commits, username = USERNAME) {
  const validCommits = (commits || []).filter(
    (c) => typeof c?.timestamp === "number" && !Number.isNaN(c.timestamp)
  );

  if (validCommits.length === 0) {
    return { ok: false, username, sampleSize: 0 };
  }

  const periods = [
    {
      id: "morning",
      label: "Manhã",
      range: "06h–11h",
      persona: "Dev Matutino",
      count: 0,
    },
    {
      id: "afternoon",
      label: "Tarde",
      range: "12h–17h",
      persona: "Ritmo Vespertino",
      count: 0,
    },
    {
      id: "evening",
      label: "Noite",
      range: "18h–23h",
      persona: "Coruja Noturna",
      count: 0,
    },
    {
      id: "lateNight",
      label: "Madrugada",
      range: "00h–05h",
      persona: "Codando na Madrugada",
      count: 0,
    },
  ];

  const weekdays = [
    { id: "sun", short: "Dom", label: "Domingo", count: 0 },
    { id: "mon", short: "Seg", label: "Segunda", count: 0 },
    { id: "tue", short: "Ter", label: "Terça", count: 0 },
    { id: "wed", short: "Qua", label: "Quarta", count: 0 },
    { id: "thu", short: "Qui", label: "Quinta", count: 0 },
    { id: "fri", short: "Sex", label: "Sexta", count: 0 },
    { id: "sat", short: "Sáb", label: "Sábado", count: 0 },
  ];

  const weekdayMap = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const partsFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    hour12: false,
    weekday: "short",
  });

  for (const commit of validCommits) {
    const parts = partsFormatter.formatToParts(new Date(commit.timestamp));
    const hourStr = parts.find((p) => p.type === "hour")?.value || "0";
    const dayStr = parts.find((p) => p.type === "weekday")?.value || "Mon";
    const hour = Number(hourStr) % 24;
    const dayIndex = weekdayMap[dayStr] ?? 1;

    weekdays[dayIndex].count += 1;

    if (hour >= 6 && hour < 12) {
      periods[0].count += 1;
    } else if (hour >= 12 && hour < 18) {
      periods[1].count += 1;
    } else if (hour >= 18 && hour < 24) {
      periods[2].count += 1;
    } else {
      periods[3].count += 1;
    }
  }

  const total = validCommits.length;
  for (const period of periods) {
    period.percent = (period.count / total) * 100;
  }
  for (const day of weekdays) {
    day.percent = (day.count / total) * 100;
  }

  const peakPeriod = [...periods].sort((a, b) => b.count - a.count)[0];
  const peakWeekday = [...weekdays].sort((a, b) => b.count - a.count)[0];

  return {
    ok: true,
    username,
    sampleSize: total,
    periods,
    weekdays,
    peakPeriod,
    peakWeekday,
  };
}
