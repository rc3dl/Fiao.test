import globals from "globals";
import pluginJs from "@eslint/js";
import pluginReact from "eslint-plugin-react";
import pluginReactHooks from "eslint-plugin-react-hooks";
import pluginUnusedImports from "eslint-plugin-unused-imports";

// Los conjuntos recomendados van como entradas propias: si se mezclan con "...", el "rules" de abajo los borra.
export default [
  { ignores: [".claude/", "dist/", "android/", "coverage/", "test-results/", "playwright-report/"] },
  pluginJs.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2024, sourceType: "module" },
    plugins: { "unused-imports": pluginUnusedImports },
    rules: {
      "no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": ["warn", { vars: "all", varsIgnorePattern: "^_", args: "after-used", argsIgnorePattern: "^_" }],
    },
  },
  // La web y la app
  { files: ["src/**/*.{js,jsx}"], ...pluginReact.configs.flat.recommended },
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: { globals: globals.browser },
    settings: { react: { version: "detect" } },
    plugins: { "react-hooks": pluginReactHooks },
    rules: {
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
      "react/no-unescaped-entities": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  // Node: funciones de Vercel, pruebas, scripts y configuración
  {
    files: ["api/**/*.js", "tests/**/*.mjs", "scripts/**/*.mjs", "*.config.{js,mjs}"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
