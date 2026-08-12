#!/usr/bin/env node
/**
 * DS-OneBox → Figma MCP Server
 * ==============================
 * Exposes the DS-OneBox design system to Figma AI via Model Context Protocol.
 *
 * Tools (consulta / design):
 *  - list_components(capability?)  → all components, filtered by capability
 *  - get_component(name)           → props, variants, defaults, source code
 *  - get_token(category, name, theme?) → exact HSL/HEX value of a token
 *  - list_themes()                 → available themes (onebox, fintech, ecommerce)
 *  - get_design_graph()            → full capability/component graph
 *  - list_tokens(category?, theme?) → all tokens, optionally filtered
 *
 * Tools (codegen / agent-first):
 *  - get_component_props(name)     → assinatura TS de props (parse de interface)
 *  - get_usage_example(name)       → primeiro <Story> extraído de .stories.tsx
 *  - compose_screen(template)      → template JSX de tela (login, dashboard, etc)
 *  - list_screen_templates()       → todos os templates disponíveis
 *
 * Usage:
 *   node server.js
 *
 * In Figma Desktop:
 *   Settings → MCP Servers → Add custom server
 *   Command: node
 *   Args:    /Users/.../DS-OneBox/figma-mcp-server/server.js
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

import {
  getComponentProps,
  getUsageExample,
  composeScreen,
  listScreenTemplates,
} from "./tools-codegen.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// DS-OneBox repo root = parent of figma-mcp-server/
const REPO_ROOT = resolve(__dirname, "..");
const SHADCN_DIR = join(REPO_ROOT, "src", "components", "shadcn");
const BLOCKS_DIR = join(REPO_ROOT, "src", "components", "blocks");
const THEMES_DIR = join(REPO_ROOT, "src", "themes");
const DESIGN_GRAPH = join(REPO_ROOT, "public", "design-graph.json");
const TOKENS_MANIFEST = join(THEMES_DIR, "tokens-manifest.css");

// ------------------------------------------------------------------
// Utilities
// ------------------------------------------------------------------

/** Convert HSL tokens like "221.2 83.2% 53.3%" → hex "#2563EB" */
function hslStringToHex(hslStr) {
  const parts = hslStr.trim().split(/\s+/);
  const h = parseFloat(parts[0]);
  const s = parseFloat(parts[1]) / 100;
  const l = parseFloat(parts[2]) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r1, g1, b1;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  const toHex = (v) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

/** Parse all `--token: value;` declarations from a CSS string.
 *  Optionally limit to a specific block selector (e.g., ":root" or ".dark").
 */
function parseTokensFromCss(css, blockSelector = null) {
  let targetCss = css;
  if (blockSelector) {
    // Extract the requested block. Supports compound selectors like
    // ":root,\n[data-theme=\"x\"]\n[data-theme=\"y\"] {" or simple ":root {".
    const escaped = blockSelector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // match `:root` (and any trailing comma-separated selectors) followed by `{`
    const re = new RegExp(`(^|[}\\s])${escaped}([\\s,]*(?:[^,{]+[\\s,]*)*)\\s*\\{([\\s\\S]*?)\\n\\}`, "i");
    const m = css.match(re);
    targetCss = m ? m[3] : "";
  }

  const tokens = {};
  // matches:  --name: value;
  // stop at ; OR at end of line, but skip CSS comments
  const cleaned = targetCss.replace(/\/\*[\s\S]*?\*\//g, "");
  const re = /--([a-z0-9-]+)\s*:\s*([^;\n]+?)\s*;/gi;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    tokens[m[1]] = m[2].trim();
  }
  return tokens;
}

/** Parse CVA (class-variance-authority) variants from a .tsx source */
function parseCvaVariants(source) {
  const variants = {};
  let defaultVariants = {};

  // Find the cva( call and extract its full body (second arg)
  const cvaIdx = source.search(/\bcva\s*\(/);
  if (cvaIdx === -1) return { variants, defaultVariants };

  // From cva(, find the matching closing paren by counting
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
  if (bodyStart === -1 || bodyEnd === -1) return { variants, defaultVariants };

  const body = source.slice(bodyStart, bodyEnd);

  // Find "variants: {" block
  const variantsStart = body.indexOf("variants:");
  if (variantsStart !== -1) {
    const openBrace = body.indexOf("{", variantsStart);
    if (openBrace !== -1) {
      const closeBrace = findMatchingClose(body, openBrace);
      if (closeBrace !== -1) {
        const inner = body.slice(openBrace + 1, closeBrace);
        // Each variant key: "name: { option: 'classes', ... }"
        const variantRe = /(\w+)\s*:\s*\{/g;
        let v;
        while ((v = variantRe.exec(inner)) !== null) {
          const variantName = v[1];
          const vOpen = v.index + v[0].length;
          const vClose = findMatchingClose(inner, vOpen - 1);
          if (vClose === -1) continue;
          const vBody = inner.slice(vOpen, vClose);
          const options = {};
          // Each option: "key: 'classes'" or 'key: "classes"'
          const optRe = /(\w+)\s*:\s*["'`]([^"'`]+)["'`]/g;
          let o;
          while ((o = optRe.exec(vBody)) !== null) {
            options[o[1]] = o[2];
          }
          variants[variantName] = options;
        }
      }
    }
  }

  // defaultVariants: { variant: "default", size: "default" }
  const dvMatch = body.match(/defaultVariants\s*:\s*\{([\s\S]*?)\}/);
  if (dvMatch) {
    const pairRe = /(\w+)\s*:\s*["'`]([^"'`]+)["'`]/g;
    let p;
    while ((p = pairRe.exec(dvMatch[1])) !== null) {
      defaultVariants[p[1]] = p[2];
    }
  }

  return { variants, defaultVariants };
}

/** Find the matching closing brace for an opening brace at the given index */
function findMatchingClose(s, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Extract the LAST JSDoc /** ... *\/ before the component declaration
 *  (skipping JSDocs that describe props, which are inline above the props) */
function extractJSDoc(source) {
  // Find the component declaration: "const X = React.forwardRef" or "export const X"
  const componentDecl = source.search(
    /export\s+(?:default\s+)?(?:const|function)\s+\w+|React\.forwardRef|export\s+\{/
  );
  if (componentDecl === -1) return null;

  // Find the last /** ... */ block before the component declaration
  const before = source.slice(0, componentDecl);
  const matches = [...before.matchAll(/\/\*\*([\s\S]*?)\*\//g)];
  if (matches.length === 0) return null;

  // Take the last one (closest to the component)
  const last = matches[matches.length - 1][1];
  return last
    .split("\n")
    .map((l) => l.replace(/^\s*\*\s?/, ""))
    .filter((l) => l.trim() && !l.trim().startsWith("@"))
    .join(" ")
    .trim();
}

/** Find a .tsx file by component name (tries shadcn/ then blocks/) */
async function findComponentFile(name) {
  const candidates = [
    join(SHADCN_DIR, `${name}.tsx`),
    join(BLOCKS_DIR, `${name}.tsx`),
  ];
  for (const p of candidates) {
    try {
      await readFile(p);
      return p;
    } catch {
      /* try next */
    }
  }
  return null;
}

// ------------------------------------------------------------------
// Tool implementations
// ------------------------------------------------------------------

async function listComponents({ capability = null }) {
  const graph = JSON.parse(await readFile(DESIGN_GRAPH, "utf8"));
  const caps = graph.capabilities || {};

  if (capability) {
    const cap = caps[capability.toUpperCase()];
    if (!cap) {
      return {
        error: `Capability '${capability}' not found. Available: ${Object.keys(caps).join(", ")}`,
      };
    }
    return {
      capability: cap.description,
      rules: cap.rules || [],
      components: cap.components || [],
    };
  }

  // No filter → all unique components across all capabilities
  const all = new Set();
  for (const cap of Object.values(caps)) {
    for (const c of cap.components || []) all.add(c);
  }
  return {
    totalCapabilities: Object.keys(caps).length,
    totalComponents: all.size,
    capabilities: Object.fromEntries(
      Object.entries(caps).map(([k, v]) => [k, { description: v.description, components: v.components }])
    ),
    components: [...all].sort(),
  };
}

async function getComponent({ name }) {
  const file = await findComponentFile(name);
  if (!file) {
    return { error: `Component '${name}' not found in shadcn/ or blocks/` };
  }
  const source = await readFile(file, "utf8");
  const { variants, defaultVariants } = parseCvaVariants(source);
  const description = extractJSDoc(source);

  // Extract import statements (to know which Radix icons it uses)
  const imports = [];
  const importRe = /import\s+(?:type\s+)?(?:\{([^}]+)\}|(\w+))\s+from\s+["']([^"']+)["']/g;
  let m;
  while ((m = importRe.exec(source)) !== null) {
    const names = m[1] ? m[1].split(",").map((s) => s.trim()) : [m[2]];
    imports.push({ from: m[3], imports: names });
  }

  // Extract lucide-react icons used
  const lucideIcons = imports
    .filter((i) => i.from === "lucide-react")
    .flatMap((i) => i.imports);

  return {
    name,
    path: file.replace(REPO_ROOT + "/", ""),
    description,
    variants,
    defaultVariants,
    lucideIcons,
    imports: imports.filter((i) => i.from !== "lucide-react"),
  };
}

async function getToken({ category, name, theme = null, mode = "light" }) {
  let cssPath = TOKENS_MANIFEST;
  if (theme) {
    const themed = join(THEMES_DIR, `theme-${theme}.css`);
    try {
      await readFile(themed);
      cssPath = themed;
    } catch {
      return { error: `Theme '${theme}' not found. Available: onebox, fintech, ecommerce` };
    }
  }
  const css = await readFile(cssPath, "utf8");
  const blockSelector = mode === "dark" ? ".dark" : ":root";
  const tokens = parseTokensFromCss(css, blockSelector);

  const fullName = category ? `${category}-${name}` : name;
  let value = tokens[fullName];

  if (!value) {
    // Fallback 1: try without category prefix
    value = tokens[name];
  }

  if (!value) {
    // Fallback 2: try just the category (for plain tokens like --background, --card)
    value = tokens[category];
  }

  if (!value) {
    return {
      error: `Token '${fullName}' not found in ${blockSelector}. Sample available: ${Object.keys(tokens).slice(0, 20).join(", ")}...`,
    };
  }

  return {
    token: fullName in tokens ? fullName : name,
    hsl: value,
    hex: value.includes("%") ? hslStringToHex(value) : value,
    mode,
    theme: theme || "default",
    source: cssPath.replace(REPO_ROOT + "/", ""),
  };
}

async function listTokens({ category = null, theme = null, mode = "light" }) {
  let cssPath = TOKENS_MANIFEST;
  if (theme) {
    const themed = join(THEMES_DIR, `theme-${theme}.css`);
    try {
      await readFile(themed);
      cssPath = themed;
    } catch {
      return { error: `Theme '${theme}' not found` };
    }
  }
  const css = await readFile(cssPath, "utf8");
  const blockSelector = mode === "dark" ? ".dark" : ":root";
  const tokens = parseTokensFromCss(css, blockSelector);

  const filtered = category
    ? Object.fromEntries(Object.entries(tokens).filter(([k]) => k.startsWith(category + "-") || k === category))
    : tokens;

  // Also produce a few HEX conversions for the most common ones
  const withHex = {};
  for (const [k, v] of Object.entries(filtered)) {
    withHex[k] = {
      hsl: v,
      hex: v.includes("%") ? hslStringToHex(v) : v,
    };
  }

  return {
    mode,
    theme: theme || "default",
    source: cssPath.replace(REPO_ROOT + "/", ""),
    count: Object.keys(withHex).length,
    tokens: withHex,
  };
}

async function listThemes() {
  return {
    themes: [
      {
        name: "onebox",
        file: "src/themes/theme-onebox.css",
        description: "Default OneBox brand theme (blue primary, light/dark modes)",
        primary: "#2563EB",
        primaryHsl: "221.2 83.2% 53.3%",
      },
      {
        name: "fintech",
        file: "src/themes/theme-fintech.css",
        description: "Fintech-focused theme (trust + precision, often dark by default)",
      },
      {
        name: "ecommerce",
        file: "src/themes/theme-ecommerce.css",
        description: "E-commerce theme (conversion-optimized, vibrant accent)",
      },
    ],
    default: "onebox",
  };
}

async function getDesignGraph() {
  return JSON.parse(await readFile(DESIGN_GRAPH, "utf8"));
}

// ------------------------------------------------------------------
// MCP Server setup
// ------------------------------------------------------------------

const server = new Server(
  {
    name: "ds-onebox-figma",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "list_components",
      description:
        "List all DS-OneBox components, optionally filtered by capability (FORMS, DATA, FEEDBACK, LAYOUT, NAVIGATION, OVERLAY, TYPOGRAPHY, AUTH, etc).",
      inputSchema: {
        type: "object",
        properties: {
          capability: {
            type: "string",
            description: "Optional capability to filter by (e.g., 'FORMS', 'DATA')",
          },
        },
      },
    },
    {
      name: "get_component",
      description:
        "Get the full definition of a component: variants, default values, props, JSDoc description, and which Lucide icons it uses. ALWAYS call this before designing a specific component.",
      inputSchema: {
        type: "object",
        required: ["name"],
        properties: {
          name: {
            type: "string",
            description: "Component name (e.g., 'Button', 'Alert', 'Card', 'Dialog')",
          },
        },
      },
    },
    {
      name: "get_token",
      description:
        "Get the exact value of a design token. Returns both HSL (CSS) and HEX (Figma-ready) representations. ALWAYS use this instead of guessing color values.",
      inputSchema: {
        type: "object",
        required: ["category", "name"],
        properties: {
          category: {
            type: "string",
            description: "Token category (e.g., 'primary', 'destructive', 'success', 'background', 'muted', 'border', 'ring', 'card')",
          },
          name: {
            type: "string",
            description: "Specific name (e.g., '500', '100', '800', 'foreground'). For neutrals, just use the name (e.g., 'background').",
          },
          theme: {
            type: "string",
            enum: ["onebox", "fintech", "ecommerce"],
            description: "Optional theme. Default = onebox.",
          },
          mode: {
            type: "string",
            enum: ["light", "dark"],
            description: "Color mode. Default = light. Use 'dark' for dark mode values.",
          },
        },
      },
    },
    {
      name: "list_tokens",
      description:
        "List ALL design tokens in a category or theme, with both HSL and HEX values. Use this to know the full palette before designing.",
      inputSchema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description: "Optional category filter (e.g., 'primary', 'destructive', 'success', 'warning', 'info')",
          },
          theme: {
            type: "string",
            enum: ["onebox", "fintech", "ecommerce"],
            description: "Optional theme. Default = onebox.",
          },
          mode: {
            type: "string",
            enum: ["light", "dark"],
            description: "Color mode. Default = light.",
          },
        },
      },
    },
    {
      name: "list_themes",
      description: "List all available themes in DS-OneBox (onebox, fintech, ecommerce).",
      inputSchema: {
        type: "object",
        properties: {},
      },
    },
    {
      name: "get_design_graph",
      description:
        "Get the full DS-OneBox design graph: which components belong to which capability, the rules for each capability, and stack recommendations.",
      inputSchema: {
        type: "object",
        properties: {},
      },
    },
    {
      name: "get_component_props",
      description:
        "Get the TypeScript Props interface of a component (name, type, optional, default, JSDoc). Use this when generating code that imports the component, to know the exact signature.",
      inputSchema: {
        type: "object",
        required: ["name"],
        properties: {
          name: {
            type: "string",
            description: "Component name (e.g., 'Button', 'DataTable')",
          },
        },
      },
    },
    {
      name: "get_usage_example",
      description:
        "Extract a real usage example (JSX) from a component's Storybook stories. ALWAYS prefer this over inventing a usage — it returns canonical code from the .stories.tsx.",
      inputSchema: {
        type: "object",
        required: ["name"],
        properties: {
          name: {
            type: "string",
            description: "Component name (e.g., 'Button', 'LoginForm')",
          },
        },
      },
    },
    {
      name: "compose_screen",
      description:
        "Get a JSX template for a common screen layout (login, dashboard, listing, detail, wizard). Returns a working skeleton with the right component composition, slot placement, and notes on when to use which pattern.",
      inputSchema: {
        type: "object",
        required: ["template"],
        properties: {
          template: {
            type: "string",
            enum: ["login", "dashboard", "listing", "detail", "wizard"],
            description: "Which screen template to retrieve",
          },
        },
      },
    },
    {
      name: "list_screen_templates",
      description: "List all available screen composition templates.",
      inputSchema: {
        type: "object",
        properties: {},
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  try {
    let result;
    switch (name) {
      case "list_components":
        result = await listComponents(args);
        break;
      case "get_component":
        result = await getComponent(args);
        break;
      case "get_token":
        result = await getToken(args);
        break;
      case "list_tokens":
        result = await listTokens(args);
        break;
      case "list_themes":
        result = await listThemes();
        break;
      case "get_design_graph":
      result = await getDesignGraph();
      break;
      case "get_component_props":
      result = await getComponentProps(args);
      break;
      case "get_usage_example":
      result = await getUsageExample(args);
      break;
      case "compose_screen":
      result = await composeScreen(args);
      break;
      case "list_screen_templates":
      result = listScreenTemplates();
      break;
      default:
        return {
          content: [{ type: "text", text: `Unknown tool: ${name}` }],
          isError: true,
        };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Error: ${err.message}\n${err.stack}` }],
      isError: true,
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);

// eslint-disable-next-line no-console
console.error("[ds-onebox-figma-mcp] Server started on stdio");
