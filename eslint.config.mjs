import coreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import unusedImports from 'eslint-plugin-unused-imports'

const isReactRule = (key) => key.startsWith('react/') || key.startsWith('react-hooks/')

const frameworkPaths = ['next', 'react', 'react-dom', 'pg'].map((name) => ({
    name,
    message: 'Dependency rule (ARCHITECTURE.md): the core imports no framework nor driver, only its ports.'
}))

const sdkPattern = {
    group: ['next/*', 'react/*', 'react-dom/*', 'pg/*', '@anthropic-ai/*', '@modelcontextprotocol/*'],
    message: 'Dependency rule (ARCHITECTURE.md): the core imports no framework, driver nor SDK, only its ports.'
}

const outerLayers = [
    'infra',
    'src/lib',
    'src/adapters',
    'src/infrastructure',
    'src/composition',
    'src/pages',
    'src/client',
    'src/components',
    'src/actions',
    'src/mcp'
]

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// A regex rather than a gitignore group: a negated group cannot re-include a file whose parent folder is excluded
const outerLayersPattern = (tolerated) => ({
    regex: `^${tolerated ? `(?!${escapeRegExp(tolerated)}$)` : ''}@/(?:${outerLayers.join('|')})/`,
    message:
        'Dependency rule (ARCHITECTURE.md): the core never imports an outer layer; declare a port in src/core/ports/ and let the container inject its adapter.'
})

// Remove a file from here once its import is gone
const toleratedCoreImports = {
    'src/core/usecases/gloses/search-gloses.ts': '@/src/lib/filter-by-themes',
    'src/core/domain/usecases/add-person.ts': '@/infra/repositories/person_repository.ts',
    'src/core/domain/usecases/delete-person.ts': '@/infra/repositories/person_repository.ts'
}

const outerLayerNames = outerLayers.map((layer) => layer.replace(/^src\//, ''))

// A relative import that climbs out of the core, with or without a leading ./: no folder of src/core bears an outer layer's name
const relativeOuterLayersRegex = `^(?:\\./)?(?:\\.\\./)+(?:src/)?(?:${outerLayerNames.join('|')})(?:/|$)`

const relativeOuterLayersPattern = {
    regex: relativeOuterLayersRegex,
    message:
        'Dependency rule (ARCHITECTURE.md): this relative import leaves the core for an outer layer; declare a port in src/core/ports/ instead.'
}

// The tolerated import goes through, and nothing else
const coreDependencyRule = (tolerated) => [
    'error',
    { paths: frameworkPaths, patterns: [sdkPattern, outerLayersPattern(tolerated), relativeOuterLayersPattern] }
]

// no-restricted-imports does not see import(): the same sources are refused there through no-restricted-syntax
const forbiddenSourceRegex = (tolerated) =>
    [
        '^(?:next|react|react-dom|pg)(?:/|$)',
        '^@(?:anthropic-ai|modelcontextprotocol)/',
        outerLayersPattern(tolerated).regex,
        relativeOuterLayersRegex
    ].join('|')

// esquery ends a regex at the first slash, so slashes are written \x2F
// A template literal or a variable has no source.value to check: the core writes its import() with a plain string
const dynamicImportRestrictions = (tolerated) => [
    {
        selector: `ImportExpression[source.value=/${forbiddenSourceRegex(tolerated).replaceAll('/', '\\x2F')}/]`,
        message:
            'Dependency rule (ARCHITECTURE.md): the core imports no outer layer, framework nor SDK, not even with import().'
    },
    {
        selector: "ImportExpression[source.type!='Literal']",
        message:
            'Dependency rule (ARCHITECTURE.md): write the source of import() as a plain string in the core, so that ESLint can check it.'
    }
]

const throwRestriction = {
    selector: 'ThrowStatement',
    message:
        'No throw here: return the error as a Result (ADR 003, documentation/adr/003-error-handling-result-vs-exceptions.md).'
}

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
    // Sensor for the dependency rule (ARCHITECTURE.md): the core speaks to the outside world only through its ports
    {
        files: ['src/core/**'],
        rules: {
            'no-restricted-imports': coreDependencyRule(),
            'no-restricted-syntax': ['error', ...dynamicImportRestrictions()]
        }
    },
    // Known exceptions named in ARCHITECTURE.md, not to copy: each one keeps every other restriction
    ...Object.entries(toleratedCoreImports).map(([file, tolerated]) => ({
        files: [file],
        rules: {
            'no-restricted-imports': coreDependencyRule(tolerated),
            'no-restricted-syntax': ['error', ...dynamicImportRestrictions(tolerated)]
        }
    })),
    // Sensor for ADR 003: extend the files to each slice as it migrates to Result.
    // It comes after the core blocks and repeats their import() restriction: a later no-restricted-syntax replaces an earlier one
    {
        files: [
            'src/core/usecases/feeds/**',
            'src/core/domain/feed/**',
            'src/core/usecases/gloses/ask-gloses.ts',
            'src/core/domain/question/**',
            'src/core/usecases/gloses/add-glose.ts',
            'src/core/domain/glose/**'
        ],
        rules: { 'no-restricted-syntax': ['error', throwRestriction, ...dynamicImportRestrictions()] }
    },
    { ignores: ['**/node_modules/', '**/.next/', '.agents/', 'coverage/'] }
]

export default eslintConfig
