import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Photos are already resized to WebP on upload and served from access-checked routes,
      // which next/image's optimizer can't fetch without the visitor's session.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "data/**", "next-env.d.ts"]),
]);

export default eslintConfig;
