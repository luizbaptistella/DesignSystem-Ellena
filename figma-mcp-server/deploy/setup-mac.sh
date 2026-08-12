#!/bin/bash
# ============================================================================
# DS-OneBox MCP — Setup definitivo no macOS
# ============================================================================
# O que este script faz:
#   1. Verifica se Tailscale Desktop está instalado
#   2. Verifica se o Tailscale está logado e qual é o node name
#   3. Habilita Tailscale Funnel na porta 8765
#   4. Instala 2 launchd agents para auto-start no boot:
#      - com.onebox.ds-mcp-supergateway   → sobe o supergateway
#      - com.onebox.ds-mcp-tailscale-funnel → habilita o Funnel
#   5. Mostra a URL estável para colar no Figma
#
# Uso:
#   chmod +x setup-mac.sh
#   ./setup-mac.sh
# ============================================================================

set -e

REPO_ROOT="/Users/baptistella/Desktop/Design System/DS-OneBox"
SERVER_DIR="$REPO_ROOT/figma-mcp-server"
DEPLOY_DIR="$SERVER_DIR/deploy"
LAUNCHD_DIR="$DEPLOY_DIR/launchd"
LOGS_DIR="$HOME/Library/Logs/ds-onebox-mcp"
LAUNCH_AGENTS_DIR="$HOME/Library/LaunchAgents"
NODE_BIN="/Users/baptistella/.nvm/versions/node/v20.20.2/bin/node"

# Find tailscale binary
TAILSCALE_BIN=""
for candidate in \
  /usr/local/bin/tailscale \
  /opt/homebrew/bin/tailscale \
  "/Applications/Tailscale.app/Contents/MacOS/Tailscale"; do
  if [ -x "$candidate" ]; then
    TAILSCALE_BIN="$candidate"
    break
  fi
done

# Color helpers
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ok()   { printf "${GREEN}✓${NC} %s\n" "$*"; }
warn() { printf "${YELLOW}!${NC} %s\n" "$*"; }
fail() { printf "${RED}✗${NC} %s\n" "$*"; exit 1; }
info() { printf "${BLUE}→${NC} %s\n" "$*"; }

echo
echo "============================================================"
echo "  DS-OneBox MCP — Setup definitivo (macOS + Tailscale Funnel)"
echo "============================================================"
echo

# 1. Check Node
info "Verificando Node.js..."
if [ ! -x "$NODE_BIN" ]; then
  fail "Node.js não encontrado em $NODE_BIN. Rode: nvm install 20 && nvm use 20"
fi
NODE_VERSION=$("$NODE_BIN" --version)
ok "Node.js $NODE_VERSION em $NODE_BIN"

# 2. Check Tailscale
info "Verificando Tailscale..."
if [ -z "$TAILSCALE_BIN" ]; then
  warn "Tailscale não encontrado."
  echo
  echo "  Instale agora:"
  echo "    brew install --cask tailscale    # se você tiver Homebrew"
  echo "    OU baixe em: https://tailscale.com/download/mac"
  echo
  echo "  Depois faça login com a mesma conta que sua VPS usa."
  echo "  Quando terminar, rode este script de novo."
  exit 1
fi
ok "Tailscale encontrado em $TAILSCALE_BIN"

# 3. Check Tailscale status
info "Verificando status do Tailscale..."
if ! "$TAILSCALE_BIN" status >/dev/null 2>&1; then
  fail "Tailscale não está rodando. Abra o app Tailscale e faça login primeiro."
fi
TAILSCALE_STATUS=$("$TAILSCALE_BIN" status --json 2>/dev/null || echo "")
if [ -z "$TAILSCAPE_STATUS" ]; then
  # Fallback to plain text
  NODE_NAME=$("$TAILSCALE_BIN" status 2>&1 | head -1 | awk '{print $2}' | tr -d ',')
else
  NODE_NAME=$(echo "$TAILSCALE_STATUS" | "$NODE_BIN" -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{console.log(JSON.parse(d).SelfNode.Name||'')}catch(e){console.log('')}})")
fi

if [ -z "$NODE_NAME" ]; then
  # Fallback: parse from text output
  NODE_NAME=$("$TAILSCALE_BIN" status 2>&1 | head -1 | awk '{print $2}' | tr -d ',')
fi

if [ -z "$NODE_NAME" ]; then
  fail "Não consegui descobrir o nome do seu node Tailscale. Rode: $TAILSCALE_BIN status"
fi
ok "Seu node Tailscale: $NODE_NAME"

# 4. Check if Tailscale daemon is running
info "Verificando se o daemon Tailscale está rodando..."
BACKEND_STATE=$("$TAILSCALE_BIN" status --json 2>/dev/null | "$NODE_BIN" -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const j=JSON.parse(d);console.log(j.BackendState||'')}catch(e){console.log('')}})")
if [ "$BACKEND_STATE" != "Running" ]; then
  warn "Tailscale não está rodando (BackendState: '$BACKEND_STATE'). Abra o app Tailscale e conecte."
  exit 1
fi
ok "Tailscale rodando (BackendState: Running)"

# 5. Stop existing supergateway
info "Parando instâncias antigas do supergateway (se houver)..."
pkill -f "supergateway.*8765" 2>/dev/null && ok "Encerrado" || ok "Nenhuma instância rodando"
launchctl unload "$LAUNCH_AGENTS_DIR/com.onebox.ds-mcp-supergateway.plist" 2>/dev/null || true
launchctl unload "$LAUNCH_AGENTS_DIR/com.onebox.ds-mcp-tailscale-funnel.plist" 2>/dev/null || true

# 6. Create logs directory
mkdir -p "$LOGS_DIR"
ok "Diretório de logs: $LOGS_DIR"

# 7. Update launchd plists with correct paths (already done, but verify)
info "Verificando paths nos launchd plists..."
grep -q "$NODE_BIN" "$LAUNCHD_DIR/com.onebox.ds-mcp-supergateway.plist" || fail "Path do Node errado no plist"
ok "Paths OK"

# 8. Install launchd agents
info "Instalando launchd agents em $LAUNCH_AGENTS_DIR..."
cp "$LAUNCHD_DIR/com.onebox.ds-mcp-supergateway.plist" "$LAUNCH_AGENTS_DIR/"
cp "$LAUNCHD_DIR/com.onebox.ds-mcp-tailscale-funnel.plist" "$LAUNCH_AGENTS_DIR/"
ok "Plists copiados"

# 9. Load launchd agents
info "Carregando launchd agents (auto-start)..."
launchctl load "$LAUNCH_AGENTS_DIR/com.onebox.ds-mcp-supergateway.plist"
ok "supergateway agent carregado"
launchctl load "$LAUNCH_AGENTS_DIR/com.onebox.ds-mcp-tailscale-funnel.plist"
ok "tailscale-funnel agent carregado"

# 10. Wait for services to come up
sleep 3

# 11. Enable Funnel manually (one-time, persisted)
info "Habilitando Tailscale Funnel na porta 8765..."
"$TAILSCALE_BIN" funnel --https=8765 http://localhost:8765 2>&1 | head -10 || true
sleep 2

# 12. Get the public URL
FUNNEL_URL=$("$TAILSCALE_BIN" funnel status 2>/dev/null | grep -Eo "https://[a-z0-9.-]+\.ts\.net" | head -1)
if [ -z "$FUNNEL_URL" ]; then
  FUNNEL_URL="https://$NODE_NAME.tail<hash>.ts.net"
fi

echo
echo "============================================================"
echo -e "  ${GREEN}Setup completo!${NC}"
echo "============================================================"
echo
echo "  URL estável do MCP server:"
echo -e "  ${BLUE}${FUNNEL_URL}/mcp${NC}"
echo
echo "  Cole esse valor no Figma Desktop:"
echo "    Settings → MCP Servers → DS-OneBox → URL"
echo
echo "  Auto-start instalado:"
echo "    ✓ com.onebox.ds-mcp-supergateway     (sobe o supergateway)"
echo "    ✓ com.onebox.ds-mcp-tailscale-funnel (expõe via Funnel)"
echo
echo "  Logs em: $LOGS_DIR"
echo
echo "  Comandos úteis:"
echo "    launchctl list | grep onebox          # ver status"
echo "    launchctl unload $LAUNCH_AGENTS_DIR/com.onebox.ds-mcp-supergateway.plist   # parar"
echo "    launchctl load $LAUNCH_AGENTS_DIR/com.onebox.ds-mcp-supergateway.plist     # subir"
echo
echo "  Teste final:"
echo "    curl -s $FUNNEL_URL/mcp -X POST -H 'Content-Type: application/json' -d '{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}' | head -c 300"
echo
