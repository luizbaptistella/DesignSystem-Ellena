// ============================================================
// DS-OneBox Sync — Figma Plugin Code
// ============================================================
// Roda no sandbox do Figma. Recebe comandos do UI (ui.html)
// e executa via Plugin API real (figma.createComponent etc).
//
// Fluxo:
//  1. UI chama "fetch_tools" → busca lista do MCP server
//  2. UI chama "sync" + componente → busca definição + tokens
//  3. Code cria nodes Figma com cores HEX
// ============================================================

const MCP_URL = 'https://luizs-macbook-air.tailb230c6.ts.net/mcp';

let _requestId = 0;
async function mcpCall(method, params = {}) {
  _requestId += 1;
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: _requestId,
      method,
      params,
    }),
  });
  const text = await res.text();
  const dataLine = text.split('\n').find((l) => l.startsWith('data: '));
  if (!dataLine) throw new Error(`MCP no data: ${text.slice(0, 200)}`);
  const json = JSON.parse(dataLine.slice(6));
  if (json.error) throw new Error(JSON.stringify(json.error));
  return json.result;
}

async function mcpTool(name, args = {}) {
  const r = await mcpCall('tools/call', { name, arguments: args });
  return JSON.parse(r.content[0].text);
}

function hexToRgbFigma(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}

// Carrega todas as fontes que vamos usar (Figma exige await antes de set_fontName)
const FONTS_TO_LOAD = [
  { family: 'Inter', style: 'Regular' },
  { family: 'Inter', style: 'Medium' },
  { family: 'Inter', style: 'Semi Bold' },
  { family: 'Inter', style: 'Bold' },
];
let _fontsLoaded = false;
async function ensureFonts() {
  if (_fontsLoaded) return;
  await Promise.all(FONTS_TO_LOAD.map((f) => figma.loadFontAsync(f).catch(() => null)));
  _fontsLoaded = true;
}

// ============================================================
// UI message handler
// ============================================================
figma.ui.onmessage = async (msg) => {
  try {
    if (msg.type === 'list_components') {
      const r = await mcpTool('list_components');
      figma.ui.postMessage({ type: 'components', data: r });
    } else if (msg.type === 'get_token') {
      const r = await mcpTool('get_token', msg.args);
      figma.ui.postMessage({ type: 'token', data: r });
    } else if (msg.type === 'sync_button') {
      const count = await syncButton();
      figma.ui.postMessage({ type: 'sync_done', component: 'Button', count });
    } else if (msg.type === 'sync_alert') {
      const count = await syncAlert();
      figma.ui.postMessage({ type: 'sync_done', component: 'Alert', count });
    } else if (msg.type === 'sync_card') {
      const count = await syncCard();
      figma.ui.postMessage({ type: 'sync_done', component: 'Card', count });
    } else if (msg.type === 'sync_badge') {
      const count = await syncBadge();
      figma.ui.postMessage({ type: 'sync_done', component: 'Badge', count });
    } else if (msg.type === 'sync_all') {
      let total = 0;
      total += await syncButton();
      total += await syncAlert();
      total += await syncCard();
      total += await syncBadge();
      figma.ui.postMessage({ type: 'sync_all_done', count: total });
    }
  } catch (e) {
    figma.ui.postMessage({ type: 'error', message: e.message, stack: e.stack });
  }
};

// ============================================================
// BUILDERS — convertem tokens do MCP → nodes Figma reais
// ============================================================

async function getToken(category, name) {
  return mcpTool('get_token', { category, name, theme: 'onebox', mode: 'light' });
}

async function syncButton() {
  await ensureFonts();
  const variants = ['default', 'destructive', 'success', 'outline', 'secondary', 'ghost', 'link'];
  const sizes = [
    { name: 'sm', w: 96, h: 32, fontSize: 14, padX: 12, padY: 4 },
    { name: 'default', w: 120, h: 36, fontSize: 14, padX: 16, padY: 8 },
    { name: 'lg', w: 144, h: 40, fontSize: 16, padX: 32, padY: 8 },
  ];

  const container = figma.createComponent();
  container.name = 'Button';
  container.layoutMode = 'VERTICAL';
  container.itemSpacing = 16;
  container.paddingLeft = container.paddingRight = 24;
  container.paddingTop = container.paddingBottom = 24;
  container.primaryAxisSizingMode = 'AUTO';
  container.counterAxisSizingMode = 'AUTO';
  container.fills = [{ type: 'SOLID', color: { r: 0.98, g: 0.98, b: 0.98 } }];

  let col = 0;
  let row = 0;
  for (const variant of variants) {
    for (const size of sizes) {
      // Get tokens for this variant
      let bgHex = null, fgHex = null, borderHex = null;
      try {
        if (variant === 'default') {
          const bg = await getToken('primary', '500');
          const fg = await getToken('primary', 'foreground');
          bgHex = bg.hex; fgHex = fg.hex;
        } else if (variant === 'destructive' || variant === 'success' || variant === 'info') {
          const bg = await getToken(variant, '500');
          const fg = await getToken(variant, 'foreground');
          bgHex = bg.hex; fgHex = fg.hex;
        } else if (variant === 'outline') {
          const bg = await getToken('background', '');
          const fg = await getToken('foreground', '');
          bgHex = bg.hex; fgHex = fg.hex;
          borderHex = fg.hex;
        } else if (variant === 'secondary') {
          const bg = await getToken('secondary', '');
          const fg = await getToken('secondary-foreground', '');
          bgHex = bg.hex; fgHex = fg.hex;
        } else if (variant === 'ghost') {
          const fg = await getToken('foreground', '');
          fgHex = fg.hex;
        } else if (variant === 'link') {
          const fg = await getToken('primary', '500');
          fgHex = fg.hex;
        }
      } catch (e) {
        figma.ui.postMessage({ type: 'warn', message: `Token miss for ${variant}: ${e.message}` });
      }

      const btn = figma.createComponent();
      btn.name = `Variant=${variant}, Size=${size.name}`;
      btn.resize(size.w, size.h);
      btn.cornerRadius = 6;
      btn.layoutMode = 'HORIZONTAL';
      btn.primaryAxisAlignItems = 'CENTER';
      btn.counterAxisAlignItems = 'CENTER';
      btn.itemSpacing = 8;
      btn.paddingLeft = btn.paddingRight = size.padX;
      btn.paddingTop = btn.paddingBottom = size.padY;
      btn.primaryAxisSizingMode = 'FIXED';
      btn.counterAxisSizingMode = 'FIXED';

      if (bgHex) btn.fills = [{ type: 'SOLID', color: hexToRgbFigma(bgHex) }];
      else btn.fills = [];
      if (borderHex) {
        btn.strokes = [{ type: 'SOLID', color: hexToRgbFigma(borderHex) }];
        btn.strokeWeight = 1;
      }

      const text = figma.createText();
      text.fontName = { family: 'Inter', style: 'Medium' };
      text.fontSize = size.fontSize;
      text.characters = 'Button';
      if (fgHex) text.fills = [{ type: 'SOLID', color: hexToRgbFigma(fgHex) }];
      btn.appendChild(text);

      container.appendChild(btn);
      col++;
    }
  }

  return variants.length * sizes.length;
}

async function syncAlert() {
  await ensureFonts();
  const variants = ['default', 'destructive', 'success', 'warning', 'info'];
  const bg = await getToken('background', '');
  const border = await getToken('border', '');

  const container = figma.createComponent();
  container.name = 'Alert';
  container.layoutMode = 'VERTICAL';
  container.itemSpacing = 16;
  container.paddingLeft = container.paddingRight = 24;
  container.paddingTop = container.paddingBottom = 24;
  container.primaryAxisSizingMode = 'AUTO';
  container.counterAxisSizingMode = 'AUTO';
  container.fills = [{ type: 'SOLID', color: { r: 0.98, g: 0.98, b: 0.98 } }];

  for (const variant of variants) {
    const fg = await getToken(variant === 'default' ? 'info' : variant, 'foreground');

    const alert = figma.createComponent();
    alert.name = `Variant=${variant}`;
    alert.resize(400, 64);
    alert.cornerRadius = 8;
    alert.layoutMode = 'HORIZONTAL';
    alert.primaryAxisAlignItems = 'CENTER';
    alert.counterAxisAlignItems = 'CENTER';
    alert.itemSpacing = 12;
    alert.paddingLeft = alert.paddingRight = 16;
    alert.paddingTop = alert.paddingBottom = 12;
    alert.primaryAxisSizingMode = 'FIXED';
    alert.counterAxisSizingMode = 'FIXED';
    alert.fills = variant === 'default'
      ? [{ type: 'SOLID', color: hexToRgbFigma(bg.hex) }]
      : [{ type: 'SOLID', color: hexToRgbFigma(bg.hex), opacity: 0.1 }];
    alert.strokes = [{ type: 'SOLID', color: hexToRgbFigma(fg.hex), opacity: 0.5 }];
    alert.strokeWeight = 1;

    const text = figma.createText();
    text.fontName = { family: 'Inter', style: 'Regular' };
    text.fontSize = 14;
    text.characters = `This is a ${variant} alert.`;
    text.fills = [{ type: 'SOLID', color: hexToRgbFigma(fg.hex) }];
    alert.appendChild(text);

    container.appendChild(alert);
  }

  return variants.length;
}

async function syncCard() {
  await ensureFonts();
  const bg = await getToken('card', '');
  const fg = await getToken('card-foreground', '');
  const border = await getToken('border', '');

  const card = figma.createComponent();
  card.name = 'Card/Default';
  card.resize(320, 200);
  card.cornerRadius = 8;
  card.layoutMode = 'VERTICAL';
  card.primaryAxisAlignItems = 'MIN';
  card.counterAxisAlignItems = 'MIN';
  card.itemSpacing = 12;
  card.paddingLeft = card.paddingRight = 24;
  card.paddingTop = card.paddingBottom = 24;
  card.primaryAxisSizingMode = 'FIXED';
  card.counterAxisSizingMode = 'FIXED';
  card.fills = [{ type: 'SOLID', color: hexToRgbFigma(bg.hex) }];
  card.strokes = [{ type: 'SOLID', color: hexToRgbFigma(border.hex) }];
  card.strokeWeight = 1;

  const title = figma.createText();
  title.fontName = { family: 'Inter', style: 'Semi Bold' };
  title.fontSize = 18;
  title.characters = 'Card Title';
  title.fills = [{ type: 'SOLID', color: hexToRgbFigma(fg.hex) }];
  card.appendChild(title);

  const body = figma.createText();
  body.fontName = { family: 'Inter', style: 'Regular' };
  body.fontSize = 14;
  body.characters = 'Card description goes here. Uses card-foreground token for text color.';
  body.fills = [{ type: 'SOLID', color: hexToRgbFigma(fg.hex) }];
  card.appendChild(body);

  return 1;
}

async function syncBadge() {
  await ensureFonts();
  const variants = ['default', 'secondary', 'destructive', 'success', 'warning', 'info', 'outline'];

  const container = figma.createComponent();
  container.name = 'Badge';
  container.layoutMode = 'HORIZONTAL';
  container.itemSpacing = 8;
  container.paddingLeft = container.paddingRight = 24;
  container.paddingTop = container.paddingBottom = 24;
  container.primaryAxisSizingMode = 'AUTO';
  container.counterAxisSizingMode = 'AUTO';
  container.fills = [{ type: 'SOLID', color: { r: 0.98, g: 0.98, b: 0.98 } }];

  for (const variant of variants) {
    const bg = await getToken(variant === 'default' ? 'primary' : variant, variant === 'outline' ? '' : '500');
    const fg = await getToken(variant === 'default' ? 'primary' : variant, 'foreground');

    const badge = figma.createComponent();
    badge.name = `Variant=${variant}`;
    badge.cornerRadius = 9999;
    badge.layoutMode = 'HORIZONTAL';
    badge.primaryAxisAlignItems = 'CENTER';
    badge.counterAxisAlignItems = 'CENTER';
    badge.itemSpacing = 4;
    badge.paddingLeft = badge.paddingRight = 10;
    badge.paddingTop = badge.paddingBottom = 2;
    badge.primaryAxisSizingMode = 'AUTO';
    badge.counterAxisSizingMode = 'AUTO';
    if (variant === 'outline') {
      badge.fills = [];
      badge.strokes = [{ type: 'SOLID', color: hexToRgbFigma(fg.hex) }];
      badge.strokeWeight = 1;
    } else {
      badge.fills = [{ type: 'SOLID', color: hexToRgbFigma(bg.hex) }];
    }

    const text = figma.createText();
    text.fontName = { family: 'Inter', style: 'Medium' };
    text.fontSize = 12;
    text.characters = variant;
    text.fills = [{ type: 'SOLID', color: hexToRgbFigma(fg.hex) }];
    badge.appendChild(text);

    container.appendChild(badge);
  }

  return variants.length;
}

// Show UI
figma.showUI(__html__, { width: 360, height: 480 });
