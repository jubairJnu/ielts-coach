import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Layer boundaries (SPEC 3.2). Globs match both "@/..." and relative imports.
const under = (...dirs) => dirs.flatMap((d) => [`**/${d}`, `**/${d}/**`]);

const restrict = (files, ...patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

const frontendLimits = {
  group: under("backend/services", "backend/models", "backend/db"),
  message: "frontend/ may only reach the backend through backend/actions.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  restrict(["src/app/**"], {
    group: under("backend/models", "backend/db"),
    message: "app/ reads data through backend/services.",
  }),
  restrict(["src/frontend/**"], frontendLimits),
  // A later block replaces the rule for the same file, so repeat frontendLimits.
  restrict(["src/frontend/features/**"], frontendLimits, {
    group: ["dialog", "alert-dialog", "select"].map((n) => `**/components/ui/${n}`),
    message: "Use AppModal, ConfirmDialog or AppSelect.",
  }),
  restrict(["src/backend/**"], {
    group: under("frontend"),
    message: "backend/ must not import frontend/.",
  }),
  restrict(["src/shared/**"], {
    group: [
      ...under("app", "backend", "frontend"),
      "react",
      "react-dom",
      "next",
      "next/**",
      "mongoose",
      "server-only",
    ],
    message: "shared/ is pure code and may import only shared/.",
  }),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
