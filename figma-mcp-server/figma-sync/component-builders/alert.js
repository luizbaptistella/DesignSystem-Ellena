// ============================================================
// Alert Builder — shadcn Alert → Figma Component
// ============================================================

async function buildAlert({ tokens }) {
  const variants = ['default', 'destructive', 'success', 'warning', 'info'];
  const components = [];

  // Plain tokens
  const bg = await tokens.getPlain('background', 'onebox', 'light');
  const fg = await tokens.getPlain('foreground', 'onebox', 'light');
  const border = await tokens.getPlain('border', 'onebox', 'light');

  for (const variant of variants) {
    const variantColor = await tokens.getVariantColor(variant === 'default' ? 'info' : variant, 'fg');

    const bgFill = variant === 'default'
      ? { type: 'SOLID', color: hexToRgb(bg.hex) }
      : { type: 'SOLID', color: hexToRgb(bg.hex), opacity: 0.1 };

    const borderColor = variant === 'default'
      ? hexToRgb(border.hex)
      : (variantColor ? hexToRgb(variantColor.hex) : hexToRgb(border.hex));

    components.push({
      name: `Alert/${variant}`,
      type: 'COMPONENT',
      width: 400,
      height: 64,
      cornerRadius: 8,
      layoutMode: 'HORIZONTAL',
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
      itemSpacing: 12,
      paddingLeft: 16,
      paddingRight: 16,
      paddingTop: 12,
      paddingBottom: 12,
      fills: [bgFill],
      strokes: [{ type: 'SOLID', color: borderColor, opacity: 0.5 }],
      strokeWeight: 1,
      description: `DS-OneBox Alert | variant=${variant} | fg=${variantColor?.hex || fg.hex} | bg=${bg.hex}`,
    });
  }

  return components;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
}

module.exports = { buildAlert };
