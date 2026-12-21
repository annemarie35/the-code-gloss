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
    'src/adapters',
    'src/infrastructure',
    'src/composition',
    'src/pages',
    'src/client',
    'src/components',
    'src/actions',
    'src/mcp'
]

const outerLayersPattern = {
    regex: `^@/(?:${outerLayers.join('|')})/`,
    message:
        'Dependency rule (ARCHITECTURE.md): the core never imports an outer layer; declare a port in src/core/ports/ and let the container inject its adapter.'
}

const outerLayerNames = outerLayers.map((layer) => layer.replace(/^src\//, ''))

// A relative import that climbs out of the core, with or without a leading ./: no folder of src/core bears an outer layer's name
const relativeOuterLayersRegex = `^(?:\\./)?(?:\\.\\./)+(?:src/)?(?:${outerLayerNames.join('|')})(?:/|$)`

const relativeOuterLayersPattern = {
    regex: relativeOuterLayersRegex,
    message:
        'Dependency rule (ARCHITECTURE.md): this relative import leaves the core for an outer layer; declare a port in src/core/ports/ instead.'
}

const coreDependencyRule = [
    'error',
    { paths: frameworkPaths, patterns: [sdkPattern, outerLayersPattern, relativeOuterLayersPattern] }
]

// no-restricted-imports does not see import(): the same sources are refused there through no-restricted-syntax
const forbiddenSourceRegex = [
    '^(?:next|react|react-dom|pg)(?:/|$)',
    '^@(?:anthropic-ai|modelcontextprotocol)/',
    outerLayersPattern.regex,
    relativeOuterLayersRegex
].join('|')

// esquery ends a regex at the first slash, so slashes are written \x2F
// A template literal or a variable has no source.value to check: the core writes its import() with a plain string
const dynamicImportRestrictions = [
    {
        selector: `ImportExpression[source.value=/${forbiddenSourceRegex.replaceAll('/', '\\x2F')}/]`,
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
            'no-restricted-imports': coreDependencyRule,
            'no-restricted-syntax': ['error', ...dynamicImportRestrictions]
        }
    },
    // Sensor for ADR 003: extend the files to each slice as it migrates to Result.
    // It comes after the core block and repeats its import() restriction: a later no-restricted-syntax replaces an earlier one
    {
        files: [
            'src/core/usecases/feeds/**',
            'src/core/domain/feed/**',
            'src/core/usecases/gloses/**',
            'src/core/domain/question/**',
            'src/core/domain/glose/**',
            'src/core/usecases/people/**',
            'src/core/domain/person/**',
            'src/core/domain/revision-sheet/**',
            'src/core/domain/api-docs/**',
            'src/core/usecases/api-docs/**'
        ],
        rules: { 'no-restricted-syntax': ['error', throwRestriction, ...dynamicImportRestrictions] }
    },
    { ignores: ['**/node_modules/', '**/.next/', '.agents/', 'coverage/'] }
]

export default eslintConfig
