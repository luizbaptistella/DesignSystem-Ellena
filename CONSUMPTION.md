# DS-OneBox — Guia de Consumo

Este documento descreve como consumir o DS-OneBox em diferentes ambientes, com versionamento, canais de distribuição e budget de bundle.

## Canais de consumo

| Canal | Quando usar | Formato |
|---|---|---|
| **NPM (produção)** | Apps React que usam bundler (Vite, Webpack, Next) | `import { Button } from 'ds-onebox'` |
| **IIFE via CDN** | Ferramentas no-build (Claude Design, Figma plugins, prototipagem) | `<script src="https://unpkg.com/ds-onebox@1/dist/ds-onebox.iife.js">` |
| **MCP server** | Claude Code, Cursor, Figma Desktop | stdio ou HTTP via supergateway |
| **Tokens-only** | Quando você só quer a paleta | `<link rel="stylesheet" href="ds-onebox/dist/tokens.css">` |

## Instalação (NPM)

```bash
npm install ds-onebox
# ou
pnpm add ds-onebox
```

### Tree-shakeable (recomendado para produção)

```tsx
// Importa só o que você usa
import { Button, Card } from "ds-onebox"
import "ds-onebox/style.css"
```

Bundle resultante: ~5-15 KB por componente, depende das deps Radix que ele arrasta.

### IIFE (Claude Design, Figma plugins)

```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="https://unpkg.com/ds-onebox@1/dist/style.css">
</head>
<body>
  <div id="root"></div>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/ds-onebox@1/dist/ds-onebox.iife.js"></script>
  <script>
    const { Button } = window.DSOneBox
    const root = ReactDOM.createRoot(document.getElementById("root"))
    root.render(React.createElement(Button, { variant: "default" }, "Salvar"))
  </script>
</body>
</html>
```

**Atenção:** o IIFE embute Radix, lucide-react, recharts, cva, cmdk, react-hook-form, zod. Bundle: ~1.5-2.5 MB minificado, ~400-600 KB gzip. **Não use em produção.** Use ES (tree-shakeable) para produção.

### Tokens-only (sem componentes)

```html
<link rel="stylesheet" href="https://unpkg.com/ds-onebox@1/dist/tokens.css">
```

Use quando você só quer as cores, fontes e radii como CSS custom properties. Não inclui utilities do Tailwind.

## Versionamento

Seguimos [SemVer](https://semver.org/) estrito. Quebra de API = major bump.

### Pinned (recomendado para produção)

```
https://unpkg.com/ds-onebox@1.0.0/dist/style.css
https://unpkg.com/ds-onebox@1.0.0/dist/ds-onebox.iife.js
```

### Major flutuante (atualizações compatíveis)

```
https://unpkg.com/ds-onebox@1/dist/style.css
```

Recebe minor + patch automaticamente. Use quando você confia na qualidade do DS.

### Latest (perigoso, só para dev)

```
https://unpkg.com/ds-onebox/dist/style.css
```

Cache-busting via query string:

```html
<link rel="stylesheet" href="ds-onebox/dist/style.css?v=1.0.0">
```

## Temas

O DS-OneBox exporta 3 temas. Use o que combina com seu produto:

| Tema | Arquivo | Quando usar |
|---|---|---|
| `onebox` | `dist/theme-onebox.css` (alias `tokens.css`) | Default. B2B admin, app interno. |
| `fintech` | `dist/theme-fintech.css` | Financeiro, trust + precisão. |
| `ecommerce` | `dist/theme-ecommerce.css` | Conversão, accent vibrante. |

```html
<!-- Carrega o DS + tema fintech -->
<link rel="stylesheet" href="ds-onebox/dist/tokens.css">
<link rel="stylesheet" href="ds-onebox/dist/theme-fintech.css">
```

## MCP Server (Claude Code, Cursor, Figma)

Para integrar com ferramentas de IA que suportam MCP:

```bash
# Roda local
cd figma-mcp-server
npm install
npm start

# Expõe via HTTP (para Figma Desktop)
npm run start:http  # escuta em http://localhost:8765/mcp
```

Tools disponíveis:

| Tool | Função |
|---|---|
| `list_themes` | Lista temas disponíveis |
| `list_components(capability?)` | Lista componentes, filtrado por capability |
| `get_component(name)` | Definição completa (variants, defaults, JSDoc, ícones) |
| `get_token(category, name, theme?, mode?)` | Valor exato HSL + HEX de um token |
| `list_tokens(category?, theme?, mode?)` | Paleta completa de uma categoria |
| `get_design_graph()` | Grafo de capabilities + componentes + regras |
| `get_component_props(name)` | Assinatura TS de props (parse de interface) |
| `get_usage_example(name)` | Exemplo JSX canônico de uma story |
| `compose_screen(template)` | Template de tela (login, dashboard, listing, detail, wizard) |
| `list_screen_templates()` | Lista templates disponíveis |

## Bundle budget

Targets em produção (gzip):

| Artefato | Tamanho alvo | Conteúdo |
|---|---|---|
| `tokens.css` | < 10 KB | Apenas CSS custom properties |
| `style.css` | < 50 KB | Tailwind utilities + tokens |
| Tree-shake por componente | < 5 KB | `import { Button } from 'ds-onebox'` (ES) |
| IIFE | < 600 KB | Tudo embutido (só para prototipagem) |

## Exports disponíveis (v1.0+)

```json
{
  "ds-onebox": "ES + UMD + tipos",
  "ds-onebox/style.css": "Tailwind utilities + tokens (full)",
  "ds-onebox/tokens.css": "Só CSS custom properties",
  "ds-onebox/theme-onebox.css": "Tema OneBox",
  "ds-onebox/theme-fintech.css": "Tema Fintech",
  "ds-onebox/theme-ecommerce.css": "Tema E-commerce",
  "ds-onebox/manifest.json": "Manifest legível por máquina",
  "ds-onebox/components-index.json": "Índice leve para RAG/tooling",
  "ds-onebox/iife.js": "Bundle IIFE (no-build)",
  "ds-onebox/tailwind-preset": "Preset Tailwind v4"
}
```

## Próximos passos

- Veja `COMPOSITION_GUIDE.md` para padrões de composição de tela.
- Veja `templates/PAGE_TEMPLATES.md` para templates de página.
- Veja `public/llms.txt` para o índice consolidado de componentes (gerado automaticamente).
