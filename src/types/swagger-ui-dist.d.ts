declare module 'swagger-ui-dist/swagger-ui-bundle.js' {
    type SwaggerUiComponent = import('react').ComponentType<Record<string, unknown>>
    type SwaggerUiSystem = { React: typeof import('react') }

    export type SwaggerUiPlugin = {
        wrapComponents: Record<string, (Original: SwaggerUiComponent, system: SwaggerUiSystem) => SwaggerUiComponent>
    }

    const SwaggerUIBundle: (options: { domNode: HTMLElement; spec: object; plugins?: SwaggerUiPlugin[] }) => unknown
    export default SwaggerUIBundle
}
