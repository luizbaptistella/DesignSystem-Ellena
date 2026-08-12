/**
 * ESLint rule: no-hardcoded-colors
 *
 * Bloqueia o uso de classes utilitárias de cor hardcoded do Tailwind
 * (ex.: `bg-blue-500`, `text-red-400`) em favor do sistema de tokens
 * semânticos do DS-OneBox (ex.: `bg-primary`, `text-destructive`).
 *
 * Detecta tanto literais JSX (`className="bg-red-500"`) quanto expressões
 * template literais (`className={`bg-red-500`}`) e arrays comuns.
 *
 * @see CLAUDE.md → "Arquitetura de Cores e Tokens (White-Label)"
 */

const HARDCODED_COLOR_NAMES = [
  "slate", "gray", "zinc", "neutral", "stone",
  "red", "orange", "amber", "yellow", "lime",
  "green", "emerald", "teal", "cyan", "sky",
  "blue", "indigo", "violet", "purple", "fuchsia",
  "pink", "rose",
];

const COLOR_UTILS = [
  "bg", "text", "border", "fill", "stroke",
  "ring", "outline", "divide", "placeholder",
  "caret", "accent", "decoration", "shadow",
  "from", "via", "to",
];

// `white` e `black` são permitidos via tokens semânticos (foreground/background).
// Para ser conservador, também bloqueamos bg-white/bg-black explícitos, pois
// o DS já expõe tokens para isso.
const MONOCHROME = ["white", "black"];

const COLOR_GROUP = [
  ...HARDCODED_COLOR_NAMES,
  ...MONOCHROME,
].join("|");

// Casa `bg-blue-500`, `text-red-400`, `border-gray-200/50`, `ring-primary/40` etc.
// O shade numérico é opcional mas, se vier após a cor hardcoded, é bloqueado.
// Cores semânticas (primary, secondary, destructive, success, warning, info,
// accent, muted, foreground, background, card, popover, border, input, ring,
// current, transparent, inherit) passam livremente.
const HARDCODED_RE = new RegExp(
  String.raw`\b(?:${COLOR_UTILS.join("|")})-(?:${COLOR_GROUP})-\d{2,3}(?:\/\d{1,3})?\b`,
  "g",
);

function checkString(context, node, value) {
  if (typeof value !== "string" || value.length === 0) return;
  const matches = value.match(HARDCODED_RE);
  if (!matches) return;
  for (const cls of matches) {
    context.report({
      node,
      messageId: "hardcoded",
      data: { cls },
    });
  }
}

module.exports = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow hardcoded Tailwind color classes; use DS-OneBox semantic tokens instead.",
      category: "Design System",
      recommended: true,
    },
    schema: [],
    messages: {
      hardcoded:
        "Hardcoded color class '{{cls}}' is forbidden. Use semantic tokens (e.g. `bg-primary`, `text-destructive`, `border-border`) defined in src/themes/tokens-manifest.css.",
    },
  },

  create(context) {
    return {
      // className="bg-red-500"  →  JSXAttribute com Literal
      JSXAttribute(node) {
        if (
          node.name &&
          (node.name.name === "className" || node.name.name === "class") &&
          node.value &&
          node.value.type === "Literal"
        ) {
          checkString(context, node.value, node.value.value);
        }
      },

      // className={`bg-red-500`}  ou  className={cn("bg-red-500")}
      TemplateLiteral(node) {
        if (node.expressions.length === 0) {
          checkString(context, node, node.quasis[0].value.cooked);
        } else {
          for (const quasi of node.quasis) {
            checkString(context, quasi, quasi.value.cooked);
          }
        }
      },

      // className={cn("bg-red-500", "text-gray-700")}
      CallExpression(node) {
        for (const arg of node.arguments) {
          if (arg.type === "Literal") {
            checkString(context, arg, arg.value);
          } else if (arg.type === "TemplateLiteral" && arg.expressions.length === 0) {
            checkString(context, arg, arg.quasis[0].value.cooked);
          }
        }
      },

      // className={["bg-red-500", "text-white"].join(" ")}
      ArrayExpression(node) {
        for (const el of node.elements) {
          if (!el) continue;
          if (el.type === "Literal") {
            checkString(context, el, el.value);
          } else if (el.type === "TemplateLiteral" && el.expressions.length === 0) {
            checkString(context, el, el.quasis[0].value.cooked);
          }
        }
      },
    };
  },
};
