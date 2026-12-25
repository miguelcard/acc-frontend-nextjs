import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
    ...nextCoreWebVitals,
    globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "android/**", "ios/**", "coverage/**"]),
    {
        rules: {
            "no-unused-vars": "warn",
            // TEMPORARY: new in eslint-plugin-react-hooks v7 (Next 16). Kept as warnings so the
            // framework upgrade stays isolated from code changes. Fix the warnings, then remove these.
            "react-hooks/set-state-in-effect": "warn",
            "react-hooks/refs": "warn",
            "react-hooks/static-components": "warn",
            "react-hooks/purity": "warn",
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
