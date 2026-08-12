// ============================================================
// Badge Builder — shadcn Badge → Figma Component
// ============================================================

async function buildBadge({ tokens }) {
  const variants = ['default', 'secondary', 'destructive', 'success', 'warning', 'info', 'outline'];
  const components = [];

  for (const variant of variants) {
    const bg = await tokens.getVariantColor(variant === 'default' ? 'primary' : variant, 'bg');
    const fg = await tokens.getVariantColor(variant === 'default' ? 'primary' : variant, 'fg');

    components.push({
      name: `Badge/${variant}`,
      type: 'COMPONENT',
      width: 80,
      height: 22,
      cornerRadius: 9999,
      layoutMode: 'HORIZONTAL',
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
      itemSpacing: 4,
      paddingLeft: 10,
      paddingRight: 10,
      paddingTop: 2,
      paddingBottom: 2,
      fills: bg ? [{ type: 'SOLID', color: hexToRgb(bg.hex) }] : [],
      strokes:
        variant === 'outline' && fg
          ? [{ type: 'SOLID', color: hexToRgb(fg.hex) }]
          : [],
      strokeWeight: variant === 'outline' ? 1 : 0,
      description: `DS-OneBox Badge | variant=${variant} | bg=${bg?.hex || 'transparent'} | fg=${fg?.hex || 'inherit'}`,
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

module.exports = { buildBadge };
