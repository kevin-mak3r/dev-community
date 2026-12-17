import tseslint from "typescript-eslint";
export default tseslint.config(
  { ignores: ["**/demo-out/**", "**/dist/**", "**/.next/**", "**/next-env.d.ts"] },
  ...tseslint.configs.recommended,
);
