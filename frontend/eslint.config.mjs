import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // Product images are arbitrary admin-entered URLs, so plain <img> is intentional.
      '@next/next/no-img-element': 'off',
      // The admin panel still uses `any` in places; keep it visible without failing the build.
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'] },
];

export default config;
