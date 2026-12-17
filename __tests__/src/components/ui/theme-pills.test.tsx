import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemePills } from '@/src/components/ui/theme-pills'

describe('ThemePills', () => {
    it('devrait afficher une pastille non cliquable par thème, dans leur ordre', () => {
        const { container } = render(<ThemePills themes={['DDD', 'CRAFT']} />)

        expect(screen.getByText('DDD')).toHaveClass('rounded-full')
        expect(screen.getByText('CRAFT')).toHaveClass('rounded-full')
        expect(container).toHaveTextContent(/^DDDCRAFT$/)
        expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it("ne devrait rien afficher quand la glose n'a pas de thème", () => {
        const { container } = render(<ThemePills themes={[]} />)

        expect(container).toBeEmptyDOMElement()
    })
})
