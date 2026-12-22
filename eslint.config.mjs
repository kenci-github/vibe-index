import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

// eslint-config-next v16 exports flat-config arrays. `core-web-vitals` already
// spreads the base config, so spreading it plus `typescript` matches what the
// old .eslintrc.json expressed via extends.
export default [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: ['.claude/**', '.worktrees/**', '.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'public/sw.js'],
  },
]
