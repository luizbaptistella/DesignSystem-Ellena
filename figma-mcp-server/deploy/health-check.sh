#!/bin/bash
# ============================================================
# DS-OneBox MCP Health Check
# ============================================================
# Garante que o Tailscale GUI está aberto, que o Funnel está
# ativo na porta 8765, e que o supergateway está respondendo.
#
# Roda a cada 60s via launchd. Auto-recupera qualquer falha.
# ============================================================

set -e

LOG="$HOME/Library/Logs/ds-onebox-mcp/health.log"
TS_APP="/Applications/Tailscale.app/Contents/MacOS/Tailscale"
URL="https://luizs-macbook-air.tailb230c6.ts.net/mcp"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" >> "$LOG"; }

# 1. Garante que o Tailscale GUI está aberto (o CLI precisa dele)
if ! pgrep -f "Tailscale.app/Contents/MacOS/Tailscale" > /dev/null; then
  log "Tailscale GUI não está rodando — abrindo..."
  open -ga Tailscale 2>/dev/null || true
  sleep 3
fi

# 2. Garante que o Tailscale está autenticado
if ! "$TS_APP" status >/dev/null 2>&1; then
  log "Tailscale não está autenticado"
  exit 1
fi

# 3. Garante que o Funnel está ativo na porta 8765
if ! "$TS_APP" funnel status 2>/dev/null | grep -q "8765"; then
  log "Funnel não está ativo na 8765 — ativando..."
  "$TS_APP" funnel --bg 8765 >> "$LOG" 2>&1 || log "Falha ao ativar Funnel"
  sleep 2
fi

# 4. Garante que o supergateway está respondendo (HTTP 200)
HTTP_CODE=$(curl -sS -o /dev/null -w "%{http_code}" --max-time 5 "http://localhost:8765/mcp" 2>/dev/null || echo "000")
if [ "$HTTP_CODE" != "200" ] && [ "$HTTP_CODE" != "405" ]; then
  log "supergateway não respondeu (HTTP $HTTP_CODE) — kickstart"
  launchctl kickstart -k "gui/$(id -u)/com.onebox.ds-mcp-supergateway" 2>/dev/null || true
fi

# 5. Health check final via HTTPS público
HTTPS_CODE=$(curl -sS -o /dev/null -w "%{http_code}" --max-time 8 -X POST -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' "$URL" 2>/dev/null || echo "000")
if [ "$HTTPS_CODE" = "200" ]; then
  log "OK (HTTPS $HTTPS_CODE)"
else
  log "HTTPS não respondeu ($HTTPS_CODE) — forçando restart completo"
  launchctl kickstart -k "gui/$(id -u)/com.onebox.ds-mcp-supergateway" 2>/dev/null || true
  sleep 2
  "$TS_APP" funnel --bg 8765 >> "$LOG" 2>&1 || true
fi
