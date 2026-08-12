# DS-OneBox → Figma Sync

Sincroniza componentes do **DS-OneBox** (Storybook) para o **Figma** usando:
- **MCP server** (já rodando) → consome tokens EXATOS (HEX + HSL) e definições de componentes
- **Figma REST API** → cria os nodes no arquivo Figma

## Pré-requisitos

1. **MCP server rodando** via supergateway em `http://localhost:8765/mcp`
2. **Figma Personal Access Token** com scope `file:write` (e idealmente `file_variables:read`)
3. **Figma File Key** do arquivo destino

## Setup

```bash
cd "/Users/baptistella/Desktop/Design System/DS-OneBox/figma-mcp-server/figma-sync"

# Sem dependências externas (Node 20+ com fetch nativo)
node --version  # deve ser >= 20
```

## Uso

```bash
# Sincroniza TODOS os componentes disponíveis
# Configure via env (NUNCA commite o token real):
#   export FIGMA_TOKEN=figd_xxx
#   export FIGMA_FILE_KEY=MvNaoT3lUfXzRB8rOH5srI
node sync.js

# Sincroniza só o Button
FIGMA_TOKEN=figd_xxx FIGMA_FILE_KEY=MvNaoT3lUfXzRB8rOH5srI \
node sync.js Button
```

## Como funciona

```
┌──────────────┐    HTTP localhost:8765/mcp     ┌──────────────┐
│   sync.js    │ ─────────────────────────────► │  MCP server  │
│              │ ◄───────────────────────────── │  (Node.js)   │
│              │     tokens EXATOS (HEX)        │              │
│              │     + component definitions    │              │
└──────┬───────┘                                └──────────────┘
       │
       │  REST API (X-Figma-Token header)
       ▼
┌──────────────┐
│  Figma file  │
│  /v1/files/  │
│  .../nodes   │
└──────────────┘
```

## Adicionando novos componentes

1. Crie `component-builders/<nome>.js` exportando `build<Name>({ tokens })` que retorna array de nodes
2. Adicione em `BUILDERS` no `sync.js`
3. Adicione script no `package.json`

## Limitação conhecida

A Figma REST API (`POST /v1/files/:key/nodes`) tem um subset limitado de node types. Recursos avançados (auto-layout variants, properties panel, etc) só estão disponíveis via **Figma Plugin API** (WebSocket). Pra esses casos, criar um Figma plugin é o próximo passo.
