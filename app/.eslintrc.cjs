module.exports = {
  root: true,
  extends: ["next/core-web-vitals", "plugin:@typescript-eslint/recommended", "prettier"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: "./tsconfig.json"
  },
  plugins: ["@typescript-eslint", "testing-library"],
  rules: {
    "@typescript-eslint/explicit-function-return-type": "off",
    "@typescript-eslint/no-misused-promises": ["error", { "checksVoidReturn": false }],
    "testing-library/no-unnecessary-act": "warn"
  },
  overrides: [
    {
      files: ["*.test.tsx", "*.test.ts"],
      extends: ["plugin:testing-library/react"]
    }
  ]
};
