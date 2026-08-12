#!/usr/bin/env node
/**
 * generate-manifest.js
 * =====================
 *
 * Gera `dist/manifest.json` e `dist/components-index.json` a partir do código-fonte.
 *
 * Fontes:
 *   - `src/components/shadcn/*.tsx`  → categoria "shadcn"
 *   - `src/components/blocks/*.tsx`  → categoria "blocks"
 *   - `package.json`                  → versão
 *   - `src/themes/tokens-manifest.css`→ lista de CSS files
 *
 * Saída (dist/manifest.json):
 *   {
 *     version, global, css, components: [
 *       { name, category, export, doc, props, variants, defaultVariants, example }
 *     ]
 *   }
 *
 * Saída (dist/components-index.json):
 *   { version, generatedAt, components: [ { name, category, tags, doc, manifest } ] }
 *
 * Saída adicional (public/docs/components/{Name}.md):
 *   Doc por componente, fragmentado, para llms.txt modular.
 *
 * Estratégia: parsing regex (não AST completa). Os componentes do DS seguem
 * convenção estável (CVA + interface XxxProps), então regex basta e evita
 * dependência de @typescript-eslint/parser em runtime de build.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = resolve(__dirname, "..");

const SHADCN_DIR = join(REPO_ROOT, "src", "components", "shadcn");
const BLOCKS_DIR = join(REPO_ROOT, "src", "components", "blocks");
const STORIES_GLOB_DIRS = [SHADCN_DIR, BLOCKS_DIR];
const PUBLIC_DOCS = join(REPO_ROOT, "public", "docs", "components");
const DIST_DIR = join(REPO_ROOT, "dist");

// ------------------------------------------------------------------
// Util
// ------------------------------------------------------------------

function findMatchingClose(s, openIdx, openChar = "{", closeChar = "}") {
  let depth = 0;
  for (let i = openIdx; i < s.length; i++) {
    if (s[i] === openChar) depth++;
    else if (s[i] === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

// ------------------------------------------------------------------
// Parsing de Props interface
// ------------------------------------------------------------------

function extractPropsInterface(source) {
  // Match `interface XxxProps` ou `type XxxProps = { ... }`
  const propsRe = /(?:interface|type)\s+(\w+Props)\s*(?:extends[^{]+)?[={]\s*\{([\s\S]*?)\n\}/;
  const m = source.match(propsRe);
  if (!m) return null;

  const interfaceName = m[1];
  const body = m[2];
  const fields = [];

  // Cada campo: JSDoc opcional + nome + ? opcional + : tipo + = default opcional
  const fieldRe = /(?:^|\n)\s*(?:\/\*\*\s*([\s\S]*?)\s*\*\/\s*)?(\w+)(\?)?:\s*([^;\n]+?)\s*(?:=\s*([^;\n]+))?\s*;?\s*(?=\n|$)/g;
  let f;
  while ((f = fieldRe.exec(body)) !== null) {
    const [, jsdoc, name, optional, type, defaultValue] = f;
    const cleanJsdoc = jsdoc
      ? jsdoc.replace(/^\s*\*\s?/gm, "").trim()
      : null;

    fields.push({
      name,
      type: type.trim(),
      optional: !!optional,
      default: defaultValue ? defaultValue.trim() : null,
      jsdoc: cleanJsdoc,
    });
  }

  return { interfaceName, fields };
}

// ------------------------------------------------------------------
// Parsing de CVA
// ------------------------------------------------------------------

function extractCva(source) {
  const cvaIdx = source.search(/\bcva\s*\(/);
  if (cvaIdx === -1) return null;

  // Acha o balanceamento de parênteses do cva(...)
  let depth = 0;
  let bodyStart = -1;
  let bodyEnd = -1;
  for (let i = cvaIdx; i < source.length; i++) {
    if (source[i] === "(") {
      depth++;
      if (depth === 1) bodyStart = i + 1;
    } else if (source[i] === ")") {
      depth--;
      if (depth === 0) {
        bodyEnd = i;
        break;
      }
    }
  }
  if (bodyStart === -1 || bodyEnd === -1) return null;

  const body = source.slice(bodyStart, bodyEnd);
  const result = { variants: {}, defaultVariants: {} };

  // variants: { name: { option: 'classes' } }
  const variantsStart = body.indexOf("variants:");
  if (variantsStart !== -1) {
    const openBrace = body.indexOf("{", variantsStart);
    if (openBrace !== -1) {
      const closeBrace = findMatchingClose(body, openBrace);
      if (closeBrace !== -1) {
        const inner = body.slice(openBrace + 1, closeBrace);
        const variantRe = /(\w+)\s*:\s*\{/g;
        let v;
        while ((v = variantRe.exec(inner)) !== null) {
          const variantName = v[1];
          const vOpen = v.index + v[0].length;
          const vClose = findMatchingClose(inner, vOpen - 1);
          if (vClose === -1) continue;
          const vBody = inner.slice(vOpen, vClose);
          const options = {};
          const optRe = /(\w+)\s*:\s*["'`]([^"'`]+)["'`]/g;
          let o;
          while ((o = optRe.exec(vBody)) !== null) {
            options[o[1]] = o[2];
          }
          result.variants[variantName] = options;
        }
      }
    }
  }

  // defaultVariants: { name: 'option' }
  const dvMatch = body.match(/defaultVariants\s*:\s*\{([\s\S]*?)\}/);
  if (dvMatch) {
    const pairRe = /(\w+)\s*:\s*["'`]([^"'`]+)["'`]/g;
    let p;
    while ((p = pairRe.exec(dvMatch[1])) !== null) {
      result.defaultVariants[p[1]] = p[2];
    }
  }

  return result;
}

// ------------------------------------------------------------------
// Extração de JSDoc do componente (regras para a IA)
// ------------------------------------------------------------------

function extractComponentJSDoc(source) {
  // Encontra a declaração do componente (const X = forwardRef, export function, etc)
  const declRe = /export\s+(?:default\s+)?(?:const|function)\s+(\w+)|React\.forwardRef/;
  const declMatch = source.search(declRe);
  if (declMatch === -1) return { name: null, description: null, rules: [] };

  // Pega o último JSDoc antes da declaração
  const before = source.slice(0, declMatch);
  const matches = [...before.matchAll(/\/\*\*([\s\S]*?)\*\//g)];
  if (matches.length === 0) return { name: null, description: null, rules: [] };

  const last = matches[matches.length - 1][1];
  const lines = last.split("\n").map((l) => l.replace(/^\s*\*\s?/, ""));

  // Separa descrição de regras
  const rulesMarker = lines.findIndex((l) => /REGRAS PARA A IA/i.test(l));
  let description = "";
  let rules = [];
  if (rulesMarker !== -1) {
    description = lines.slice(0, rulesMarker).filter((l) => l.trim() && !l.trim().startsWith("@")).join(" ").trim();
    rules = lines
      .slice(rulesMarker + 1)
      .filter((l) => l.trim() && !l.trim().startsWith("@"))
      .map((l) => l.trim());
  } else {
    description = lines.filter((l) => l.trim() && !l.trim().startsWith("@")).join(" ").trim();
  }

  return { name: null, description, rules };
}

// ------------------------------------------------------------------
// Extração de tags heurísticas
// ------------------------------------------------------------------

function inferTags(name, category, props) {
  const tags = new Set();
  if (category) tags.add(category);
  if (props?.some((p) => p.name === "variant")) tags.add("variants");
  if (props?.some((p) => p.name === "size")) tags.add("sized");
  if (props?.some((p) => p.name === "asChild")) tags.add("polymorphic");
  if (props?.some((p) => p.name === "open" || p.name === "onOpenChange")) tags.add("overlay");

  // Tags semânticas por nome
  const SEMANTIC = {
    Button: ["action", "form"],
    Input: ["form", "input"],
    Textarea: ["form", "input", "multiline"],
    Select: ["form", "input"],
    Checkbox: ["form", "choice"],
    RadioGroup: ["form", "choice"],
    Switch: ["form", "toggle"],
    Form: ["form", "validation"],
    Card: ["container"],
    Dialog: ["overlay", "modal"],
    Sheet: ["overlay", "drawer"],
    Tooltip: ["overlay", "hint"],
    Popover: ["overlay"],
    DropdownMenu: ["overlay", "menu"],
    Tabs: ["navigation", "tabs"],
    Table: ["data", "tabular"],
    Badge: ["status", "indicator"],
    Alert: ["feedback"],
    Toast: ["feedback", "transient"],
    Avatar: ["identity"],
    Sidebar: ["navigation", "layout"],
    Topbar: ["navigation", "layout"],
    PageLayout: ["layout"],
    DataTable: ["data", "tabular", "advanced"],
    Kanban: ["data", "kanban"],
  };
  (SEMANTIC[name] || []).forEach((t) => tags.add(t));

  return [...tags];
}

// ------------------------------------------------------------------
// Exemplo inline mínimo
// ------------------------------------------------------------------

function buildMinimalExample(name, props) {
  if (!props || props.length === 0) return `<${name} />`;

  // Tenta encontrar prop mais marcante
  const variant = props.find((p) => p.name === "variant");
  const size = props.find((p) => p.name === "size");
  const children = props.find((p) => p.name === "children");

  const attrs = [];
  if (variant) attrs.push(`variant="${variant.default || Object.keys({})[0] || "default"}"`);
  if (size && size.name !== "variant") attrs.push(`size="${size.default || "default"}"`);

  const inner = children ? "Label" : "/";
  return `<${name}${attrs.length ? " " + attrs.join(" ") : ""}${inner.startsWith("/") ? " />" : `>${inner}</${name}>`}`;
}

// ------------------------------------------------------------------
// Pipeline principal
// ------------------------------------------------------------------

async function listTsxFiles(dir) {
  if (!existsSync(dir)) return [];
  const { readdir } = await import("node:fs/promises");
  const entries = await readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".tsx") && !e.name.endsWith(".stories.tsx"))
    .map((e) => join(dir, e.name));
}

async function processComponent(file, category) {
  const source = await readFile(file, "utf8");
  const name = basename(file, ".tsx");
  const props = extractPropsInterface(source);
  const cva = extractCva(source);
  const jsdoc = extractComponentJSDoc(source);

  const propFields = props?.fields || [];
  const tags = inferTags(name, category, propFields);

  return {
    name,
    category,
    export: `DSOneBox.${name}`,
    file: file.replace(REPO_ROOT + "/", ""),
    description: jsdoc.description,
    rules: jsdoc.rules,
    props: propFields,
    variants: cva?.variants || {},
    defaultVariants: cva?.defaultVariants || {},
    tags,
    example: buildMinimalExample(name, propFields),
    doc: `docs/components/${name}.md`,
  };
}

async function generatePerComponentDoc(component) {
  const lines = [];

  lines.push(`# ${component.name}`);
  lines.push("");
  if (component.description) {
    lines.push(component.description);
    lines.push("");
  }

  if (component.tags?.length) {
    lines.push(`**Tags:** ${component.tags.map((t) => `\`${t}\``).join(", ")}`);
    lines.push("");
  }

  // Props
  if (component.props.length > 0) {
    lines.push("## Props");
    lines.push("");
    lines.push("| Name | Type | Optional | Default | Description |");
    lines.push("|---|---|---|---|---|");
    for (const p of component.props) {
      const desc = (p.jsdoc || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
      lines.push(`| \`${p.name}\` | \`${p.type}\` | ${p.optional ? "✓" : ""} | ${p.default ? `\`${p.default}\`` : ""} | ${desc} |`);
    }
    lines.push("");
  }

  // Variants
  if (Object.keys(component.variants).length > 0) {
    lines.push("## Variants");
    lines.push("");
    for (const [vname, options] of Object.entries(component.variants)) {
      lines.push(`### ${vname}`);
      lines.push("");
      lines.push("| Option | Classes |");
      lines.push("|---|---|");
      for (const [opt, classes] of Object.entries(options)) {
        lines.push(`| \`${opt}\` | \`${classes}\` |`);
      }
      lines.push("");
    }

    if (Object.keys(component.defaultVariants).length > 0) {
      lines.push("### Defaults");
      lines.push("");
      lines.push("```json");
      lines.push(JSON.stringify(component.defaultVariants, null, 2));
      lines.push("```");
      lines.push("");
    }
  }

  // Example
  lines.push("## Example");
  lines.push("");
  lines.push("```tsx");
  lines.push(component.example);
  lines.push("```");
  lines.push("");

  // Rules
  if (component.rules?.length) {
    lines.push("## Rules for AI");
    lines.push("");
    for (const r of component.rules) {
      lines.push(`- ${r}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

async function generateIndexFile(components) {
  const shadcnComponents = components.filter((c) => c.category === "shadcn");
  const blockComponents = components.filter((c) => c.category === "blocks");

  const lines = [];
  lines.push("# DS-OneBox — Component Index");
  lines.push("");
  lines.push(`> Generated at ${new Date().toISOString()} from source. Do not edit.`);
  lines.push("");
  lines.push(`Global: \`window.DSOneBox\` | CSS: \`dist/style.css\` | Tokens: \`dist/tokens.css\` | Manifest: \`manifest.json\``);
  lines.push("");

  lines.push(`## shadcn (${shadcnComponents.length} primitives)`);
  lines.push("");
  lines.push("| Component | Description | Doc |");
  lines.push("|---|---|---|");
  for (const c of shadcnComponents.sort((a, b) => a.name.localeCompare(b.name))) {
    const desc = (c.description || "").replace(/\|/g, "\\|").slice(0, 120);
    lines.push(`| [${c.name}](docs/components/${c.name}.md) | ${desc} | docs/components/${c.name}.md |`);
  }
  lines.push("");

  lines.push(`## blocks (${blockComponents.length} composite patterns)`);
  lines.push("");
  lines.push("| Component | Description | Doc |");
  lines.push("|---|---|---|");
  for (const c of blockComponents.sort((a, b) => a.name.localeCompare(b.name))) {
    const desc = (c.description || "").replace(/\|/g, "\\|").slice(0, 120);
    lines.push(`| [${c.name}](docs/components/${c.name}.md) | ${desc} | docs/components/${c.name}.md |`);
  }
  lines.push("");

  return lines.join("\n");
}

async function main() {
  console.log("📦 Generating manifest from source…");

  const pkg = await readJson(join(REPO_ROOT, "package.json"));

  // Coletar componentes
  const shadcnFiles = await listTsxFiles(SHADCN_DIR);
  const blockFiles = await listTsxFiles(BLOCKS_DIR);

  const components = [];
  for (const f of shadcnFiles) {
    components.push(await processComponent(f, "shadcn"));
  }
  for (const f of blockFiles) {
    components.push(await processComponent(f, "blocks"));
  }

  // Ordenar
  components.sort((a, b) => a.name.localeCompare(b.name));

  // Manifest
  const manifest = {
    version: pkg.version,
    generatedAt: new Date().toISOString(),
    global: "DSOneBox",
    css: [
      "dist/style.css",
      "dist/tokens.css",
    ],
    components: components.map((c) => ({
      name: c.name,
      category: c.category,
      export: c.export,
      description: c.description,
      file: c.file,
      tags: c.tags,
      props: Object.fromEntries(
        c.props.map((p) => [p.name, {
          type: p.type,
          optional: p.optional,
          default: p.default,
          jsdoc: p.jsdoc,
        }])
      ),
      variants: c.variants,
      defaultVariants: c.defaultVariants,
      example: c.example,
      doc: c.doc,
    })),
  };

  // Components index (leve, para RAG/tooling)
  const index = {
    version: pkg.version,
    generatedAt: manifest.generatedAt,
    components: components.map((c) => ({
      name: c.name,
      category: c.category,
      tags: c.tags,
      description: c.description,
      doc: c.doc,
      manifest: `manifest.json#/components/${c.name}`,
    })),
  };

  // Escrever
  if (!existsSync(DIST_DIR)) await mkdir(DIST_DIR, { recursive: true });
  if (!existsSync(PUBLIC_DOCS)) await mkdir(PUBLIC_DOCS, { recursive: true });

  await writeFile(join(DIST_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));
  await writeFile(join(DIST_DIR, "components-index.json"), JSON.stringify(index, null, 2));

  // Docs por componente
  for (const c of components) {
    const doc = await generatePerComponentDoc(c);
    await writeFile(join(PUBLIC_DOCS, `${c.name}.md`), doc);
  }

  // Index consolidado
  const indexMd = await generateIndexFile(components);
  await writeFile(join(REPO_ROOT, "public", "llms-index.md"), indexMd);
  await writeFile(join(REPO_ROOT, "public", "llms.txt"), indexMd); // sobrepõe o monolítico

  console.log(`✅ Generated:`);
  console.log(`   - dist/manifest.json (${components.length} components)`);
  console.log(`   - dist/components-index.json`);
  console.log(`   - public/docs/components/*.md (${components.length} files)`);
  console.log(`   - public/llms.txt (index, ~${(indexMd.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error("❌ generate-manifest failed:", err);
  process.exit(1);
});
