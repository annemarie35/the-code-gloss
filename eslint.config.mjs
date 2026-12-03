import coreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import unusedImports from 'eslint-plugin-unused-imports'

const isReactRule = (key) => key.startsWith('react/') || key.startsWith('react-hooks/')

const eslintConfig = [
    ...coreWebVitals.map((config) => {
        if (config.plugins?.react) {
            const otherPlugins = Object.fromEntries(
                Object.entries(config.plugins).filter(([k]) => !isReactRule(k) && k !== 'react')
            )
            const otherRules = Object.fromEntries(Object.entries(config.rules || {}).filter(([k]) => !isReactRule(k)))
            return { ...config, plugins: otherPlugins, rules: otherRules }
        }
        return config
    }),
    ...nextTypescript,
    {
        plugins: { 'unused-imports': unusedImports },
        rules: {
            'unused-imports/no-unused-imports': 'error',
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }]
        }
    },
    {
        files: [
            'src/core/usecases/feeds/**',
            'src/core/domain/feed/**',
            'src/core/usecases/gloses/ask-gloses.ts',
            'src/core/domain/question/**'
        ],
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'ThrowStatement',
                    message:
                        'No throw here: return the error as a Result (ADR 003, documentation/adr/003-error-handling-result-vs-exceptions.md).'
                }
            ]
        }
    },
    {
        files: ['src/core/**'],
        ignores: [
            'src/core/usecases/gloses/search-gloses.ts',
            'src/core/domain/usecases/add-person.ts',
            'src/core/domain/usecases/delete-person.ts'
        ],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: ['next', 'react', 'react-dom', 'pg'].map((name) => ({
                        name,
                        message:
                            'Dependency rule (CLAUDE.md): the core imports no framework nor driver, only its ports.'
                    })),
                    patterns: [
                        {
                            group: [
                                'next/*',
                                'react/*',
                                'react-dom/*',
                                'pg/*',
                                '@anthropic-ai/*',
                                '@modelcontextprotocol/*'
                            ],
                            message:
                                'Dependency rule (CLAUDE.md): the core imports no framework, driver nor SDK, only its ports.'
                        },
                        {
                            group: [
                                '@/infra/**',
                                '@/src/lib/**',
                                '@/src/adapters/**',
                                '@/src/infrastructure/**',
                                '@/src/composition/**',
                                '@/src/pages/**',
                                '@/src/client/**',
                                '@/src/components/**',
                                '@/src/actions/**',
                                '@/src/mcp/**'
                            ],
                            message:
                                'Dependency rule (CLAUDE.md): the core never imports an outer layer; declare a port in src/core/ports/ and let the container inject its adapter.'
                        }
                    ]
                }
            ]
        }
    },
    { ignores: ['**/node_modules/', '**/.next/', '.agents/', 'coverage/'] }
]

export default eslintConfig
