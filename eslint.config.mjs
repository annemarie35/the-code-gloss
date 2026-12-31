import { builtinModules } from 'node:module'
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

const nodeModuleNames = builtinModules.filter((name) => !name.includes('/') && !name.startsWith('node:'))

const nodeModulesPattern = {
    regex: `^(?:node:|(?:${nodeModuleNames.join('|')})(?:/|$))`,
    message:
        'Dependency rule (ARCHITECTURE.md): the core imports no Node module; declare a port in src/core/ports/ and implement it in src/infrastructure/.'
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
    {
        paths: frameworkPaths,
        patterns: [sdkPattern, nodeModulesPattern, outerLayersPattern, relativeOuterLayersPattern]
    }
]

// no-restricted-imports does not see import(): the same sources are refused there through no-restricted-syntax
const forbiddenSourceRegex = [
    '^(?:next|react|react-dom|pg)(?:/|$)',
    '^@(?:anthropic-ai|modelcontextprotocol)/',
    nodeModulesPattern.regex,
    outerLayersPattern.regex,
    relativeOuterLayersRegex
].join('|')

const unreadableDynamicImport = {
    selector: "ImportExpression[source.type!='Literal']",
    message:
        'Dependency rule (ARCHITECTURE.md): write the source of import() as a plain string, so that ESLint can check it.'
}

// esquery ends a regex at the first slash, so slashes are written \x2F
// A template literal or a variable has no source.value to check: the core writes its import() with a plain string
const dynamicImportRestrictions = [
    {
        selector: `ImportExpression[source.value=/${forbiddenSourceRegex.replaceAll('/', '\\x2F')}/]`,
        message:
            'Dependency rule (ARCHITECTURE.md): the core imports no outer layer, framework, Node module nor SDK, not even with import().'
    },
    unreadableDynamicImport
]

const serverLayers = ['infrastructure', 'mcp', 'core/usecases', 'core/ports', 'adapters/(?!presenters/)']

const serverSourceRegex = (layers) => {
    const names = layers.join('|')
    return [
        `^@/(?:infra/|src/(?:${names}))`,
        `^(?:\\./)?(?:\\.\\./)+(?:infra/|(?:src/)?(?:${names}))`,
        '^pg(?:/|$)',
        '^@(?:anthropic-ai|modelcontextprotocol)/',
        nodeModulesPattern.regex
    ].join('|')
}

const browserRules = (layers) => {
    const regex = serverSourceRegex(layers)
    const message =
        'Dependency rule (ARCHITECTURE.md): the code of the browser never imports server code; put pure code in src/core/domain/ and call the API through src/client/api/.'
    return {
        'no-restricted-imports': ['error', { patterns: [{ regex, message }] }],
        'no-restricted-syntax': [
            'error',
            { selector: `ImportExpression[source.value=/${regex.replaceAll('/', '\\x2F')}/]`, message },
            unreadableDynamicImport
        ]
    }
}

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
            'src/core/usecases/quotes/**',
            'src/core/domain/quote/**',
            'src/core/usecases/food/**',
            'src/core/domain/food/**',
            'src/core/usecases/books/**',
            'src/core/domain/book/**',
            'src/core/usecases/tags/**',
            'src/core/domain/theme/**',
            'src/core/domain/tag/**',
            'src/core/domain/revision-sheet/**',
            'src/core/domain/api-documentation/**',
            'src/core/usecases/api-documentation/**'
        ],
        rules: { 'no-restricted-syntax': ['error', throwRestriction, ...dynamicImportRestrictions] }
    },
    {
        files: ['src/components/**', 'src/client/**', 'src/helpers/**', 'src/pages/**'],
        ignores: ['src/pages/api/**'],
        rules: browserRules([...serverLayers, 'composition'])
    },
    {
        files: ['src/pages/api-documentation.tsx'],
        rules: browserRules(serverLayers)
    },
    { ignores: ['**/node_modules/', '**/.next/', '.agents/', 'coverage/'] }
]

export default eslintConfig
