"use strict";

const path = require("path");
const js = require("@eslint/js");
const tseslint = require("typescript-eslint");
const globals = require("globals");

const noHardcodedColors = require("./eslint-rules/no-hardcoded-colors");

/** @type {import("eslint").Linter.Config[]} */
module.exports = [
  // Ignorar artefatos e dependências
  {
    ignores: [
      "dist/**",
      "storybook-static/**",
      "node_modules/**",
      "public/**",
      ".storybook/**",
      "coverage/**",
      "**/*.mdx",
      "*.config.js",
      "*.config.cjs",
      "vite.config.js",
      "tailwind.config.js",
      "tailwind-preset.js",
      "postcss.config.js",
      "plopfile.js",
      "scripts/**",
      "eslint-rules/**",
      "figma-mcp-server/**",
    ],
  },

  // Base recomendado
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Globais de browser + node para os arquivos do DS
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: "module",
      },
    },
  },

  // Regra customizada do DS-OneBox
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    ignores: ["**/*.stories.tsx", "**/*.stories.jsx", "**/*.test.{ts,tsx,js,jsx}"],
    plugins: {
      ds: {
        rules: {
          "no-hardcoded-colors": noHardcodedColors,
        },
      },
    },
    rules: {
      "ds/no-hardcoded-colors": "error",
    },
  },

  // Stories são exemplos isolados — sem regras estritas
  {
    files: ["**/*.stories.tsx", "**/*.stories.jsx"],
    rules: {
      "ds/no-hardcoded-colors": "off",
    },
  },
];
