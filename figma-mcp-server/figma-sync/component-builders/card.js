// ============================================================
// Card Builder — shadcn Card → Figma Component
// ============================================================

async function buildCard({ tokens }) {
  const bg = await tokens.getPlain('card', 'onebox', 'light');
  const fg = await tokens.getPlain('card-foreground', 'onebox', 'light');
  const border = await tokens.getPlain('border', 'onebox', 'light');

  return [
    {
      name: 'Card/Default',
      type: 'COMPONENT',
      width: 320,
      height: 200,
      cornerRadius: 8,
      layoutMode: 'VERTICAL',
      primaryAxisAlignItems: 'MIN',
      counterAxisAlignItems: 'MIN',
      itemSpacing: 12,
      paddingLeft: 24,
      paddingRight: 24,
      paddingTop: 24,
      paddingBottom: 24,
      fills: [{ type: 'SOLID', color: hexToRgb(bg.hex) }],
      strokes: [{ type: 'SOLID', color: hexToRgb(border.hex) }],
      strokeWeight: 1,
      description: `DS-OneBox Card | bg=${bg.hex} | fg=${fg.hex} | border=${border.hex}`,
    },
  ];
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}

module.exports = { buildCard };
