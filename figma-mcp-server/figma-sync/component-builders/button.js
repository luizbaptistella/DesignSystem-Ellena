// ============================================================
// Button Builder — shadcn Button → Figma Component
// ============================================================
// Cria 1 Component Set com todos os variants x sizes
// ============================================================

async function buildButton({ tokens }) {
  const variants = ['default', 'destructive', 'success', 'outline', 'secondary', 'ghost', 'link'];
  const sizes = ['sm', 'default', 'lg'];

  const components = [];

  for (const variant of variants) {
    for (const size of sizes) {
      const bgToken = await tokens.getVariantColor(variant, 'bg');
      const fgToken = await tokens.getVariantColor(variant, 'fg');

      const sizeMap = {
        sm: { w: 96, h: 32, fontSize: 14, paddingX: 12, paddingY: 4 },
        default: { w: 120, h: 36, fontSize: 14, paddingX: 16, paddingY: 8 },
        lg: { w: 144, h: 40, fontSize: 16, paddingX: 32, paddingY: 8 },
      };
      const s = sizeMap[size];

      const fills = bgToken
        ? [{ type: 'SOLID', color: hexToRgb(bgToken.hex) }]
        : [];
      const strokes =
        variant === 'outline' || variant === 'destructiveOutline'
          ? [
              {
                type: 'SOLID',
                color: hexToRgb(fgToken?.hex || '#000000'),
              },
            ]
          : [];

      components.push({
        name: `Button/${variant}/${size}`,
        type: 'COMPONENT',
        x: 0, // será posicionado pelo orquestrador
        y: 0,
        width: s.w,
        height: s.h,
        cornerRadius: 6,
        layoutMode: 'HORIZONTAL',
        primaryAxisAlignItems: 'CENTER',
        counterAxisAlignItems: 'CENTER',
        itemSpacing: 8,
        paddingLeft: s.paddingX,
        paddingRight: s.paddingX,
        paddingTop: s.paddingY,
        paddingBottom: s.paddingY,
        fills,
        strokes,
        strokeWeight: strokes.length ? 1 : 0,
        characters: 'Button', // Figma cria TextNode como child
        // Token metadata (será salvo como description)
        description: `DS-OneBox Button | variant=${variant} | size=${size} | bg=${bgToken?.hex || 'transparent'} | fg=${fgToken?.hex || 'inherit'}`,
      });
    }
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

module.exports = { buildButton };
