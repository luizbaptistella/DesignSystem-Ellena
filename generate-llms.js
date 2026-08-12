#!/usr/bin/env node
/**
 * generate-llms.js
 * =================
 *
 * Orquestra a geração de toda a documentação para LLM:
 *   1. Roda scripts/generate-manifest.js (gera manifest.json, components-index.json, docs/)
 *   2. Concatena o índice de componentes + skills + templates → public/llms.txt
 *   3. Concatena skills individuais em public/llms-skills.txt (para RAG granular)
 *
 * Substitui o antigo gerador monolítico (453 KB) por uma versão em 2 níveis:
 *   - public/llms.txt              → índice, < 20 KB
 *   - public/docs/components/*.md  → 1 arquivo por componente
 *   - public/skills/*.md           → 1 arquivo por skill
 *   - dist/manifest.json           → API legível por máquina
 */

import { spawn } from "node:child_process";
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = resolve(__dirname, "..");

// ------------------------------------------------------------------
// 1) Roda generate-manifest.js
// ------------------------------------------------------------------

function runNodeScript(scriptPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      stdio: "inherit",
      cwd: REPO_ROOT,
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${scriptPath} exited with code ${code}`));
    });
  });
}

// ------------------------------------------------------------------
// 2) Concatena índice + skills + templates em llms.txt
// ------------------------------------------------------------------

async function readDirSafe(dir) {
  if (!existsSync(dir)) return [];
  return readdir(dir);
}

async function buildLlmsTxt() {
  const lines = [];

  // Header
  lines.push("# DS-OneBox: LLM Context & Documentation");
  lines.push("");
  lines.push("> Generated from source. Do not edit. Last updated: " + new Date().toISOString());
  lines.push("");
  lines.push("This file is the **index** for the DS-OneBox design system.");
  lines.push("For canonical machine-readable data, see `dist/manifest.json` and `dist/components-index.json`.");
  lines.push("For per-component docs, see `public/docs/components/{Name}.md`.");
  lines.push("");
  lines.push("## Channels");
  lines.push("");
  lines.push("| Channel | Use case |");
  lines.push("|---|---|");
  lines.push("| NPM `ds-onebox` | Production (tree-shakeable) |");
  lines.push("| `dist/ds-onebox.iife.js` | No-build tools (Claude Design) |");
  lines.push("| `dist/tokens.css` | Tokens-only |");
  lines.push("| MCP server | Claude Code, Cursor, Figma Desktop |");
  lines.push("");
  lines.push("## 1. Technology Stack");
  lines.push("- Framework: React 18.3");
  lines.push("- Styling: Tailwind CSS v4");
  lines.push("- Component base: Radix UI primitives (Shadcn UI approach)");
  lines.push("- Icons: lucide-react");
  lines.push("- Font: Inter (default sans-serif)");
  lines.push("");

  // Component index (delega para generate-manifest.js)
  const indexPath = join(REPO_ROOT, "public", "llms-index.md");
  if (existsSync(indexPath)) {
    const indexContent = await readFile(indexPath, "utf8");
    lines.push("## 2. Component Index");
    lines.push("");
    lines.push(indexContent);
  } else {
    lines.push("## 2. Component Index");
    lines.push("");
    lines.push("_Index not generated. Run `npm run generate:manifest` first._");
    lines.push("");
  }

  // Design tokens (texto estático, não muda entre releases)
  lines.push("## 3. Design Tokens");
  lines.push("");
  lines.push("DO NOT use arbitrary Tailwind color classes (`bg-blue-500`, `text-red-400`).");
  lines.push("ALWAYS use the semantic tokens below. Custom ESLint rule `ds/no-hardcoded-colors` enforces this.");
  lines.push("");
  lines.push("### 3.1 Typography (semantic utility classes)");
  lines.push("- Display: `text-display-2xl | -xl | -lg | -md | -sm`");
  lines.push("- Headings: `text-h1 | -h2 | -h3 | -h4 | -h5 | -h6`");
  lines.push("- Body: `text-body-xl | -lg | -md | -sm | -xs`");
  lines.push("- Labels: `text-label-xl | -lg | -md | -sm | -xs`");
  lines.push("- Code: `text-code-lg | -md | -sm | -xs`");
  lines.push("");
  lines.push("### 3.2 Colors (3-layer: Primitive → Semantic → Component)");
  lines.push("- Background: `bg-background | -card | -muted | -secondary | -accent | -popover`");
  lines.push("- Foreground: `text-foreground | -muted-foreground | -primary-foreground`");
  lines.push("- Actions/States: `primary | secondary | destructive | success | warning | info`");
  lines.push("- Border: `border-border | -input | -ring`");
  lines.push("");
  lines.push("### 3.3 Layout Primitives");
  lines.push("Avoid hardcoded pixel values. Use fluid classes or primitives:");
  lines.push("- `<Container>`, `<Section>`, `<Grid>`, `<Flex>` (exported from `ds-onebox`)");
  lines.push("");

  // Skills
  const skillsDir = join(REPO_ROOT, "skills");
  const skillFiles = await readDirSafe(skillsDir);
  const mdSkills = skillFiles.filter((f) => f.endsWith(".md") && f !== "SKILL.md");
  if (mdSkills.length > 0) {
    lines.push("## 4. AI Agent Skills (READ BEFORE GENERATING)");
    lines.push("");
    for (const s of mdSkills.sort()) {
      const content = await readFile(join(skillsDir, s), "utf8");
      lines.push(`### SKILL: ${s.replace(".md", "")}`);
      lines.push("");
      lines.push("```markdown");
      lines.push(content);
      lines.push("```");
      lines.push("");
    }
  }

  // Templates
  const templatesDir = join(REPO_ROOT, "templates");
  const templates = (await readDirSafe(templatesDir)).filter((f) => f.endsWith(".md"));
  if (templates.length > 0) {
    lines.push("## 5. Page Templates (AI Generation Ready)");
    lines.push("");
    for (const t of templates.sort()) {
      const content = await readFile(join(templatesDir, t), "utf8");
      lines.push(`### Template: ${t.replace(".md", "")}`);
      lines.push("");
      lines.push("```markdown");
      lines.push(content);
      lines.push("```");
      lines.push("");
    }
  }

  return lines.join("\n");
}

async function main() {
  console.log("🔧 Step 1: Generating manifest + per-component docs…");
  await runNodeScript(join(REPO_ROOT, "scripts", "generate-manifest.js"));

  console.log("🔧 Step 2: Building consolidated llms.txt index…");
  const llmsContent = await buildLlmsTxt();

  if (!existsSync(join(REPO_ROOT, "public"))) {
    await mkdir(join(REPO_ROOT, "public"), { recursive: true });
  }
  await writeFile(join(REPO_ROOT, "public", "llms.txt"), llmsContent);

  // Remove old duplicate (was byte-identical to llms.txt, ~453 KB)
  const oldPath = join(REPO_ROOT, "public", "llm-docs.md");
  if (existsSync(oldPath)) {
    const { unlink } = await import("node:fs/promises");
    await unlink(oldPath);
    console.log("🗑️  Removed obsolete public/llm-docs.md (was duplicate of llms.txt)");
  }

  console.log(`✅ llms.txt generated: ${(llmsContent.length / 1024).toFixed(1)} KB (was 453.7 KB)`);
}

main().catch((err) => {
  console.error("❌ generate-llms failed:", err);
  process.exit(1);
});
