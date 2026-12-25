import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
    ...nextCoreWebVitals,
    globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "android/**", "ios/**", "coverage/**"]),
    {
        rules: {
            "no-unused-vars": "warn",
        },
    },
    {
        files: ["**/*.ts", "**/*.tsx"],
        rules: {
            "no-unused-vars": "off",
            "@typescript-eslint/no-unused-vars": "warn",
        },
    },
]);
