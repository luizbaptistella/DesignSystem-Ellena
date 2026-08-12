# DS-OneBox Sync — Figma Plugin

Plugin que sincroniza componentes do **DS-OneBox** (via MCP server) para o Figma.

## Como instalar

1. Abre o Figma Desktop
2. Menu **Plugins → Development → Import plugin from manifest...**
3. Seleciona o arquivo: `/Users/baptistella/Desktop/Design System/DS-OneBox/figma-mcp-server/figma-plugin/manifest.json`
4. O plugin aparece em **Plugins → Development → DS-OneBox Sync**

## Como usar

1. Clica em **Plugins → Development → DS-OneBox Sync**
2. Clica em **"Sync ALL"** (ou um específico)
3. Os componentes aparecem no canvas com cores EXATAS do DS-OneBox

## Pré-requisito

- MCP server rodando em `https://luizs-macbook-air.tailb230c6.ts.net/mcp` (Tailscale Funnel)
- Figma Desktop aberto

## Arquitetura

```
┌─────────────┐  HTTPS Funnel   ┌──────────────┐
│ Figma Plugin│ ───────────────►│ MCP server   │
│ (code.js)   │  GET_TOKEN,     │ (Node.js)    │
│  in sandbox │  LIST_COMPONENTS│              │
└──────┬──────┘                 └──────────────┘
       │
       │  figma.createComponent() (Plugin API)
       ▼
┌─────────────┐
│  Figma file │
│  (canvas)   │
└─────────────┘
```
