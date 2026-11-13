import tseslint from 'typescript-eslint'
import sonarjs from 'eslint-plugin-sonarjs'
import reactHooks from 'eslint-plugin-react-hooks'

// Scope is deliberately limited to the comment policy (.claude/rules/comments.md); add other rule sets separately.
// react-hooks is registered (rule off) only because existing code carries `eslint-disable react-hooks/...` directives.
export default [
  { linterOptions: { reportUnusedDisableDirectives: 'off' } },
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { sonarjs, 'react-hooks': reactHooks },
    rules: {
      'sonarjs/no-commented-code': 'error',
      'no-warning-comments': ['error', { terms: ['todo', 'fixme', 'xxx', 'hack'], location: 'start' }],
      'spaced-comment': ['error', 'always', { markers: ['/'] }],
      'react-hooks/exhaustive-deps': 'off',
    },
  },
]
