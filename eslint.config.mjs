import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // O'zbekcha matnlarda apostrof (o'z, bo'lim) juda ko'p uchraydi
      "react/no-unescaped-entities": "off",
      // three.js obyektlari (kamera, material kesh) ataylab mutatsiya qilinadi;
      // effektlarda ma'lumot yuklash naqshi ham ataylab ishlatilgan
      "react-hooks/immutability": "warn",
      "react-hooks/set-state-in-effect": "warn",
    },
  },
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
