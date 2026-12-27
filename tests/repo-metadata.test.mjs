import assert from "node:assert/strict";
import test from "node:test";
import {
  buildStepSummaryMarkdown,
  canonicalizeTopics,
  clampDescription,
  computeRepoMetadataPlan,
  detectTopicsFromFiles,
  detectTopicsFromLanguages,
  extractDescriptionFromReadme,
  humanizeRepoName,
  looksMostlyEnglish,
  normalizeTopic,
  parseCargoToml,
  parseGoMod,
  parseJavaManifest,
  parsePackageJson,
  parsePythonManifest,
  shouldInspectRepo,
  synthesizePortugueseDescription,
} from "../scripts/lib/repo-metadata.mjs";

test("normalizeTopic and canonicalizeTopics normalize aliases, accents and caps", () => {
  assert.equal(normalizeTopic("Next.js"), "nextjs");
  assert.equal(normalizeTopic("Tailwind-CSS"), "tailwindcss");
  assert.equal(normalizeTopic("Node.js"), "nodejs");
  assert.equal(normalizeTopic("C++"), "cpp");
  assert.equal(normalizeTopic("C#"), "csharp");
  assert.equal(normalizeTopic("Automação!"), "automacao");
  assert.equal(normalizeTopic("python3"), "python");
  assert.equal(normalizeTopic("dockerfile"), "docker");

  const list = canonicalizeTopics(
    ["next", "nextjs", "tailwind-css", "tailwindcss", "node-js", "react", "css"],
    { ignoredTopics: ["css"], maxTopics: 4 }
  );
  assert.deepEqual(list, ["nextjs", "tailwindcss", "nodejs", "react"]);
});

test("detectTopicsFromLanguages and detectTopicsFromFiles detect stack accurately", () => {
  const langTopics = detectTopicsFromLanguages({
    TypeScript: 90_000,
    CSS: 8_000,
    JavaScript: 500, // < 3% -> ignorado
  });
  assert.deepEqual(langTopics, ["typescript", "css"]);

  const fileTopics = detectTopicsFromFiles(
    ["Dockerfile", "next.config.ts", "capacitor.config.ts", "android", "scripts"],
    ["notify-profile.yml", "ci.yml"]
  );
  assert.ok(fileTopics.includes("docker"));
  assert.ok(fileTopics.includes("nextjs"));
  assert.ok(fileTopics.includes("capacitor"));
  assert.ok(fileTopics.includes("android"));
  assert.ok(fileTopics.includes("github-actions"));

  const onlyNotify = detectTopicsFromFiles(["scripts"], ["notify-profile.yml"]);
  assert.ok(!onlyNotify.includes("github-actions"));
});

test("manifest parsers extract frameworks and descriptions", () => {
  const npm = parsePackageJson(
    JSON.stringify({
      description: "Painel administrativo em Next.js e Prisma",
      dependencies: { next: "15.0.0", zustand: "5.0.0", "@prisma/client": "6.0.0" },
      devDependencies: { vitest: "3.0.0", tailwindcss: "4.0.0" },
    })
  );
  assert.equal(npm.description, "Painel administrativo em Next.js e Prisma");
  assert.ok(npm.topics.includes("nextjs"));
  assert.ok(npm.topics.includes("zustand"));
  assert.ok(npm.topics.includes("prisma"));
  assert.ok(npm.topics.includes("vitest"));
  assert.ok(npm.topics.includes("tailwindcss"));

  const py = parsePythonManifest("fastapi==0.115.0\npywinrm>=0.4\ngspread\n");
  assert.ok(py.topics.includes("python"));
  assert.ok(py.topics.includes("fastapi"));
  assert.ok(py.topics.includes("winrm"));
  assert.ok(py.topics.includes("google-sheets"));

  const go = parseGoMod("module x\nrequire github.com/charmbracelet/bubbletea v1.0.0\n");
  assert.ok(go.topics.includes("golang"));
  assert.ok(go.topics.includes("tui"));

  const rust = parseCargoToml(
    '[package]\nname="app"\ndescription="Ferramenta rápida em Rust"\n[dependencies]\ntokio="1"\nclap="4"\n'
  );
  assert.equal(rust.description, "Ferramenta rápida em Rust");
  assert.ok(rust.topics.includes("tokio"));
  assert.ok(rust.topics.includes("cli"));

  const java = parseJavaManifest("<artifactId>spring-boot-starter-web</artifactId>");
  assert.ok(java.topics.includes("spring-boot"));
});

test("extractDescriptionFromReadme strips badges, HTML and code blocks", () => {
  const readme = `# Meu Projeto

[![CI](https://img.shields.io/badge/ci-ok-green)](https://example.com)
![Banner](./banner.png)

> Plataforma completa para **gestão de inventário** e chamados de TI com [Next.js](https://nextjs.org) e \`TypeScript\`.

\`\`\`bash
npm install
\`\`\`
`;

  const desc = extractDescriptionFromReadme(readme);
  assert.equal(
    desc,
    "Plataforma completa para gestão de inventário e chamados de TI com Next.js e TypeScript."
  );

  const readmeWithAboutSection = `# Projeto
<p align="center"><img src="logo.png" /></p>

## Sobre o projeto
Aplicação web para acompanhamento de métricas de rede e disponibilidade de serviços em tempo real.
`;
  assert.equal(
    extractDescriptionFromReadme(readmeWithAboutSection),
    "Aplicação web para acompanhamento de métricas de rede e disponibilidade de serviços em tempo real."
  );

  assert.equal(looksMostlyEnglish("This is a project built with React for fast dashboards."), true);
  assert.equal(looksMostlyEnglish("Aplicação web desenvolvida com React para dashboards rápidos."), false);
  assert.ok(clampDescription("Uma frase curta. Outra frase muito longa ".repeat(15), 80).length <= 80);
});

test("synthesizePortugueseDescription creates idiomatic Portuguese descriptions", () => {
  assert.equal(humanizeRepoName("idlewatch-agent-server"), "Idlewatch Agent Server");

  const mobile = synthesizePortugueseDescription({
    repoName: "meu-habito-app",
    topics: ["react-native", "expo", "typescript", "zustand"],
  });
  assert.match(mobile, /^Aplicativo mobile Meu Habito App desenvolvido com /);
  assert.match(mobile, /React Native/);

  const web = synthesizePortugueseDescription({
    repoName: "painel-ti",
    topics: ["nextjs", "typescript", "tailwindcss"],
  });
  assert.match(web, /^Aplicação web Painel TI desenvolvida com Next\.js, TypeScript e Tailwind CSS\.$/);
});

test("shouldInspectRepo and computeRepoMetadataPlan handle incremental updates safely", () => {
  const baseRepo = {
    name: "Novo-Servico",
    full_name: "rafaelmm16/Novo-Servico",
    private: true,
    fork: false,
    archived: false,
    pushed_at: "2026-12-26T10:00:00Z",
    description: "",
    topics: [],
    language: "TypeScript",
  };

  assert.equal(shouldInspectRepo(baseRepo, null).inspect, true);

  // 1) Repositório novo sem descrição -> gera descrição em PT + tags
  const plan1 = computeRepoMetadataPlan({
    repo: baseRepo,
    username: "rafaelmm16",
    languages: { TypeScript: 50000, Dockerfile: 2000 },
    rootFiles: ["Dockerfile", "package.json", "tsconfig.json"],
    manifests: {
      packageJsons: [
        JSON.stringify({
          dependencies: { fastify: "5.0.0", zod: "3.24.0" },
        }),
      ],
    },
    readmeContent: "# Novo Serviço\n\nAPI REST para automação de rotinas internas e alertas em tempo real.",
  });

  assert.equal(plan1.descriptionChanged, true);
  assert.equal(plan1.descriptionManaged, true);
  assert.equal(
    plan1.targetDescription,
    "API REST para automação de rotinas internas e alertas em tempo real."
  );
  assert.ok(plan1.targetTopics.includes("fastify"));
  assert.ok(plan1.targetTopics.includes("typescript"));
  assert.ok(plan1.targetTopics.includes("docker"));

  // 2) Execução seguinte sem novos commits -> pula
  const syncedRepo = {
    ...baseRepo,
    description: plan1.targetDescription,
    topics: plan1.targetTopics,
  };
  const stateEntry = {
    fullName: plan1.fullName,
    pushedAt: baseRepo.pushed_at,
    description: plan1.targetDescription,
    descriptionManaged: true,
    topics: plan1.targetTopics,
  };
  assert.equal(shouldInspectRepo(syncedRepo, stateEntry).inspect, false);

  // 3) Novo commit alterando README -> atualiza descrição porque era gerenciada
  const updatedRepo = { ...syncedRepo, pushed_at: "2026-12-27T10:00:00Z" };
  assert.equal(shouldInspectRepo(updatedRepo, stateEntry).inspect, true);

  const plan2 = computeRepoMetadataPlan({
    repo: updatedRepo,
    username: "rafaelmm16",
    languages: { TypeScript: 50000 },
    readmeContent: "# Novo Serviço\n\nAPI REST e worker de filas para automação de rotinas internas com alertas.",
    prevStateEntry: stateEntry,
  });
  assert.equal(plan2.descriptionChanged, true);
  assert.match(plan2.targetDescription, /worker de filas/);

  // 4) Repositório com descrição manual existente -> preserva descrição e enriquece tags
  const manualRepo = {
    ...baseRepo,
    description: "Minha descrição manual personalizada em português.",
    topics: ["next", "tailwind-css"],
  };
  const planManual = computeRepoMetadataPlan({
    repo: manualRepo,
    username: "rafaelmm16",
    languages: { TypeScript: 40000 },
    rootFiles: ["next.config.ts"],
    readmeContent: "# Outro texto qualquer no README com mais de trinta caracteres.",
  });
  assert.equal(planManual.descriptionChanged, false);
  assert.equal(planManual.targetDescription, manualRepo.description);
  assert.equal(planManual.topicsChanged, true);
  assert.ok(planManual.targetTopics.includes("nextjs"));
  assert.ok(planManual.targetTopics.includes("tailwindcss"));
  assert.ok(planManual.targetTopics.includes("typescript"));

  // 5) Resumo Markdown do workflow
  const md = buildStepSummaryMarkdown({
    results: [{ repoName: planManual.repoName, plan: planManual }],
    stats: { total: 1, inspected: 1, skipped: 0, updated: 1, failed: 0 },
    dryRun: true,
  });
  assert.match(md, /Simulação \(dry-run\)/);
  assert.match(md, /Novo-Servico/);
});
