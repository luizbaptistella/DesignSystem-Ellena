# DS-OneBox → Figma MCP Server

Local MCP server that exposes the **DS-OneBox** design system to Figma AI. The AI in Figma Desktop can call 6 tools to query the live component definitions, design tokens, and capability rules from this repository.

## What the AI can ask

| Tool | What it returns |
|---|---|
| `list_themes()` | Available themes: `onebox`, `fintech`, `ecommerce` |
| `list_components(capability?)` | All components, filtered by capability (FORMS, DATA, FEEDBACK, LAYOUT, etc.) |
| `get_component(name)` | Full definition: variants, defaults, JSDoc, Lucide icons used, imports |
| `get_token(category, name, theme?, mode?)` | Exact HSL + HEX for any design token |
| `list_tokens(category?, theme?, mode?)` | Full palette of a category or theme, with HEX |
| `get_design_graph()` | The complete `public/design-graph.json` (capabilities + components + rules) |

## Example: what the AI sees when designing a Button

```json
{
  "name": "Button",
  "description": "Botão Principal da OneBox. **REGRAS PARA A IA:** ...",
  "variants": {
    "variant": {
      "default": "bg-primary text-primary-foreground shadow ...",
      "destructive": "bg-destructive text-destructive-foreground shadow ...",
      "success": "bg-success text-success-foreground shadow ...",
      "outline": "border border-input bg-background shadow-sm ...",
      "secondary": "bg-secondary text-secondary-foreground shadow-sm ...",
      "ghost": "hover:bg-accent hover:text-accent-foreground",
      "link": "text-primary underline-offset-4 hover:underline"
    },
    "size": {
      "default": "h-9 px-4 py-2",
      "sm": "h-8 rounded-md px-3 text-label-sm",
      "lg": "h-10 rounded-md px-8",
      "icon": "h-9 w-9"
    }
  },
  "defaultVariants": { "variant": "default", "size": "default" },
  "lucideIcons": ["Loader2"]
}
```

So when the user asks *"create a primary button with a Mail icon"*, the AI knows:
- Use `bg-primary` (queries `get_token(primary, 500)` → gets `#2463EB`)
- Use `h-9 px-4 py-2` (36px height, 16px horizontal padding)
- Use `text-primary-foreground` (white)
- Use Mail icon from `lucide-react`
- Never combine two `default` variants on the same row

## How to connect to Figma Desktop

### Prerequisites
- **Figma Desktop** (latest) — MCP is a desktop feature, not available in browser
- **Node.js 18+** — you already have v20.20.2 via nvm
- This folder: `DS-OneBox/figma-mcp-server/`

### Step 1 — start the server (for testing)

The server uses **stdio** transport, so it runs as a child process of Figma. You don't need to start it manually for normal use. But to test:

```bash
cd "/Users/baptistella/Desktop/Design System/DS-OneBox/figma-mcp-server"
npm start
# → [ds-onebox-figma-mcp] Server started on stdio
```

Press `Ctrl+C` to stop.

### Step 2 — connect in Figma Desktop

1. Open **Figma Desktop** (download from https://www.figma.com/downloads/ if you don't have it)
2. Open your file: [Design System - Ellena](https://www.figma.com/design/MvNaoT3lUfXzRB8rOH5srI)
3. Go to **Settings** (top-left menu) → **MCP Servers** (or "AI" → "MCP")
4. Click **"Add custom server"** → choose **"URL"** as the transport
5. Fill in:
   - **Name:** `DS-OneBox`
   - **MCP server URL:** `http://localhost:8765/mcp`
6. Click **Create / Save**

### Step 3 — start the HTTP bridge (every time before using Figma)

The Figma URL connector needs an HTTP endpoint, but our MCP server speaks stdio. **`supergateway`** bridges them.

In a terminal, with the nvm-loaded Node:
```bash
cd "/Users/baptistella/Desktop/Design System/DS-OneBox/figma-mcp-server"
npm run start:http
```

Expected output:
```
[supergateway] Listening on port 8765
[supergateway] StreamableHttp endpoint: http://localhost:8765/mcp
```

Leave this terminal open. To stop, press `Ctrl+C`.

### Step 4 — test it in Figma

Open the AI panel (`Cmd/Ctrl + /`) and try:

> "Use the get_component tool to fetch the Button component from DS-OneBox, then create a primary button with a Mail icon"

The AI will:
1. Call `get_component({name: "Button"})` → gets the full definition
2. Call `get_token({category: "primary", name: "500"})` → gets `#2463EB`
3. Create the button with the exact primary color, correct padding, and Mail icon

## Token resolution examples

| What you want | Tool call | Returns |
|---|---|---|
| Primary color (light) | `get_token("primary", "500")` | `#2463EB` |
| Primary color (dark) | `get_token("primary", "500", null, "dark")` | `#3C83F6` |
| Destructive bg (light) | `get_token("destructive", "100")` | `#FEE2E2` |
| Destructive text (light) | `get_token("destructive", "800")` | `#981B1B` |
| Card background | `get_token("card", "")` → no, use list | `#FFFFFF` |
| Border | `get_token("border", "")` | `#E2E8F0` |
| Whole primary palette | `list_tokens("primary")` | 11 colors (50-950) + base |
| Whole destructive palette | `list_tokens("destructive")` | 11 colors |

## Troubleshooting

### "Server not found" in Figma
- Make sure the path in Figma's MCP config matches the absolute path of `server.js`
- Make sure `node` is on Figma's PATH (use the wrapper script)
- Restart Figma Desktop after changing MCP config

### "Module not found" errors
- Run `npm install` in `figma-mcp-server/` first
- The server needs `@modelcontextprotocol/sdk` installed

### AI doesn't seem to use the server
- The MCP server is consulted by Figma AI only when relevant tools are listed
- Skills uploaded earlier + MCP together = best results
- Skills give the rules, MCP gives the exact values

## Files in this folder

- `server.js` — the MCP server (Node.js, stdio transport)
- `package.json` — Node dependencies (`@modelcontextprotocol/sdk` only)
- `node_modules/` — installed dependencies
- `test-mcp.mjs` — local test script to verify the server works
- `README.md` — this file
