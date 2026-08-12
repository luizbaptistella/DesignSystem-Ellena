# DS-OneBox MCP — Setup definitivo no macOS

Este pacote transforma o MCP server em um serviço **24/7 estável** que sobrevive a reboot, com URL HTTPS fixa.

## Arquitetura final

```
┌──────────────────────────────────────────────────────────┐
│  SEU MAC (boot → login → sempre rodando)                 │
│                                                          │
│  launchd (PID 1)                                         │
│    ├─ com.onebox.ds-mcp-supergateway                     │
│    │     → supergateway em :8765                         │
│    │     → carrega server.js (stdio MCP)                 │
│    │                                                     │
│    └─ com.onebox.ds-mcp-tailscale-funnel                 │
│          → tailscale funnel 8765 → :443 (HTTPS)          │
│                                                          │
│  URL pública:                                            │
│  https://<seu-mac>.<tailnet>.ts.net/mcp                  │
└──────────────────────────────────────────────────────────┘
         ↓
   ┌─────────────────────┐
   │  Figma Desktop      │ → consulta MCP → recebe dados DS-OneBox
   └─────────────────────┘
```

## Pré-requisitos

1. **Tailscale Desktop instalado e logado** com a mesma conta da sua VPS
   - Download: https://tailscale.com/download/mac
   - **Funnel habilitado na tailnet** (admin → DNS → enable Funnel)

2. **Node.js 20.x via nvm** (já instalado em `~/.nvm/versions/node/v20.20.2/bin/node`)

3. **Este repositório clonado** em `~/Desktop/Design System/DS-OneBox`

## Setup (3 comandos)

```bash
# 1. Instalar dependências do MCP server (se ainda não instalou)
cd "/Users/baptistella/Desktop/Design System/DS-OneBox/figma-mcp-server"
npm install

# 2. Rodar o setup (cria diretórios, instala launchd agents, habilita Funnel)
chmod +x deploy/setup-mac.sh
./deploy/setup-mac.sh

# 3. Reiniciar o Mac e validar que tudo voltou
sudo reboot
```

## O que o `setup-mac.sh` faz

1. Verifica Node e Tailscale
2. Descobre o nome do seu node no Tailscale
3. Para instâncias antigas do supergateway
4. Cria `~/Library/Logs/ds-onebox-mcp/`
5. Copia 2 plists para `~/Library/LaunchAgents/`
6. Carrega os agents com `launchctl load` (auto-start imediato)
7. Habilita Tailscale Funnel na porta 8765
8. Imprime a URL pública para colar no Figma

## Validar que está funcionando

```bash
# Ver se os serviços estão rodando
launchctl list | grep onebox
# Esperado:
# -	0	com.onebox.ds-mcp-supergateway
# -	0	com.onebox.ds-mcp-tailscale-funnel

# Ver logs em tempo real
tail -f ~/Library/Logs/ds-onebox-mcp/supergateway.log
tail -f ~/Library/Logs/ds-onebox-mcp/funnel.log

# Testar a URL pública (substitua pelo seu node)
curl -s "https://<seu-mac>.<tailnet>.ts.net/mcp" \
  -X POST -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | head -c 500
```

Deve retornar JSON com `list_components`, `get_component`, etc.

## Configurar no Figma Desktop

1. Abra o Figma Desktop
2. **Settings → MCP Servers → DS-OneBox → URL**
3. Cole: `https://<seu-mac>.<tailnet>.ts.net/mcp`
4. **A URL é estável** — não muda entre reboots, só muda se você renomear o Mac no Tailscale

## Segurança

A URL pública do Tailscale Funnel expõe o MCP server para a internet. Para travar o acesso:

1. **Tailscale ACLs** (recomendado): em https://login.tailscale.com/admin/acls, adicione uma regra que só permite o tráfego do seu IP/equipe
2. **Funnel com allowlist**: `tailscale funnel --set-permissions=<json>` com lista de emails/usuários autorizados

Exemplo de ACL para travar para só o seu email:
```json
{
  "acls": [
    {"action": "accept", "src": ["autogroup:members"], "dst": ["<seu-mac>:443"]}
  ]
}
```

## Comandos úteis

```bash
# Parar o supergateway
launchctl unload ~/Library/LaunchAgents/com.onebox.ds-mcp-supergateway.plist

# Subir de novo
launchctl load ~/Library/LaunchAgents/com.onebox.ds-mcp-supergateway.plist

# Desabilitar Funnel
tailscale funnel --off https

# Ver URL atual do Funnel
tailscale funnel status

# Ver logs
tail -f ~/Library/Logs/ds-onebox-mcp/supergateway.log
```

## Estrutura dos arquivos

- `deploy/setup-mac.sh` — script de instalação (idempotente)
- `deploy/launchd/com.onebox.ds-mcp-supergateway.plist` — agent que sobe o supergateway
- `deploy/launchd/com.onebox.ds-mcp-tailscale-funnel.plist` — agent que habilita o Funnel
- `deploy/README.md` — este arquivo

## Troubleshooting

### "Tailscale não encontrado"
Instale o Tailscale Desktop: https://tailscale.com/download/mac

### "Funnel não está habilitado na tailnet"
Acesse https://login.tailscale.com/admin/dns e ative o Funnel na seção "HTTPS".

### "permission denied" no supergateway
Verifique se o path do Node está correto:
```bash
ls -la /Users/baptistella/.nvm/versions/node/v20.20.2/bin/node
```
Se estiver em outro lugar, edite os plists e rode `setup-mac.sh` de novo.

### URL do Funnel muda a cada reboot
Isso não deveria acontecer com Tailscale. Se mudar, verifique se o node name do Tailscale mudou:
```bash
tailscale status
```
Se mudou, atualize a URL no Figma Desktop.

### Reinstalar do zero
```bash
launchctl unload ~/Library/LaunchAgents/com.onebox.ds-mcp-supergateway.plist 2>/dev/null
launchctl unload ~/Library/LaunchAgents/com.onebox.ds-mcp-tailscale-funnel.plist 2>/dev/null
rm ~/Library/LaunchAgents/com.onebox.ds-mcp-*.plist
tailscale funnel --off https
./deploy/setup-mac.sh
```
