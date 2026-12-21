import type { SwaggerUiPlugin } from 'swagger-ui-dist/swagger-ui-bundle.js'

export const unmountableSwaggerUi = (): { plugin: SwaggerUiPlugin; unmount: () => void } => {
    let mounted = true
    let hide = () => {}

    const plugin: SwaggerUiPlugin = {
        wrapComponents: {
            App: (App, { React }) =>
                function UnmountableApp(props) {
                    const [visible, setVisible] = React.useState(() => mounted)
                    React.useEffect(() => {
                        hide = () => setVisible(false)
                        if (!mounted) hide()
                    }, [])
                    return visible ? React.createElement(App, props) : null
                }
        }
    }

    const unmount = () => {
        mounted = false
        hide()
    }

    return { plugin, unmount }
}
