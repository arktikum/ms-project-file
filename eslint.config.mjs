import js from '@eslint/js'
import perfectionist from 'eslint-plugin-perfectionist'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist'] },
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: { perfectionist },
    rules: {
      'no-console': 'error',
      'perfectionist/sort-imports': [
        'error',
        {
          type: 'alphabetical',
          newlinesBetween: 'always',
          groups: ['type', ['builtin', 'external'], ['parent-type', 'sibling-type'], ['parent', 'sibling']],
        },
      ],
    },
  }
)
