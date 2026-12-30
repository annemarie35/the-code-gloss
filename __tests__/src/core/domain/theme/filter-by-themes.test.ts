import { describe, it, expect } from 'vitest'
import { filterByThemes, toggleTheme } from '@/src/core/domain/theme/filter-by-themes'
import { GloseComplete } from '@/src/core/domain/models/Glose'
import { Theme } from '@/src/core/domain/theme/Theme'

const gloses: GloseComplete[] = [
    {
        id: 1,
        title: 'TDD',
        description: 'Test Driven Development',
        created_at: '2024-01-01',
        tags: '',
        themes: ['CRAFT'],
        introduction_year: null
    },
    {
        id: 2,
        title: 'Kubernetes',
        description: 'Container orchestration',
        created_at: '2024-01-02',
        tags: '',
        themes: ['OPS'],
        introduction_year: null
    },
    {
        id: 3,
        title: 'PostgreSQL',
        description: 'Relational database',
        created_at: '2024-01-03',
        tags: '',
        themes: ['DATABASE'],
        introduction_year: null
    },
    {
        id: 4,
        title: 'Scrum',
        description: 'Agile framework',
        created_at: '2024-01-04',
        tags: '',
        themes: ['AGILE', 'CRAFT'],
        introduction_year: null
    },
    {
        id: 5,
        title: 'Glossaire',
        description: 'No theme',
        created_at: '2024-01-05',
        tags: '',
        themes: [],
        introduction_year: null
    }
]

describe('filterByThemes', () => {
    it('devrait retourner tous les gloses quand aucun thème est sélectionné', () => {
        expect(filterByThemes(gloses, [])).toEqual(gloses)
    })

    it('devrait filtrer les gloses par un seul thème', () => {
        const result = filterByThemes(gloses, ['CRAFT'])
        expect(result).toHaveLength(2)
        expect(result.map((g) => g.id)).toEqual([1, 4])
    })

    it('devrait filtrer les gloses par plusieurs thèmes', () => {
        const result = filterByThemes(gloses, ['OPS', 'DATABASE'])
        expect(result).toHaveLength(2)
        expect(result.map((g) => g.id)).toEqual([2, 3])
    })

    it('devrait inclure un glose si au moins un de ses thèmes correspond', () => {
        const result = filterByThemes(gloses, ['AGILE'])
        expect(result).toHaveLength(1)
        expect(result[0].id).toBe(4)
    })

    it('devrait retourner une liste vide si aucun glose ne correspond', () => {
        const result = filterByThemes(gloses, ['DDD'])
        expect(result).toHaveLength(0)
    })

    it('devrait gérer les gloses sans thèmes', () => {
        const result = filterByThemes(gloses, ['CRAFT'])
        expect(result.find((g) => g.id === 5)).toBeUndefined()
    })

    it('devrait filtrer tout objet qui porte des thèmes, sans perdre ses autres champs', () => {
        const craft: { createdAt: string; themes: Theme[] } = { createdAt: '2024-01-01', themes: ['CRAFT'] }
        const ops: { createdAt: string; themes: Theme[] } = { createdAt: '2024-01-02', themes: ['OPS'] }

        expect(filterByThemes([craft, ops], ['OPS']).map(({ createdAt }) => createdAt)).toEqual(['2024-01-02'])
    })
})

describe('toggleTheme', () => {
    it('devrait ajouter un thème qui n’est pas encore sélectionné, à la fin', () => {
        expect(toggleTheme(['CRAFT'], 'DDD')).toEqual(['CRAFT', 'DDD'])
    })

    it('devrait retirer un thème déjà sélectionné', () => {
        expect(toggleTheme(['CRAFT', 'DDD', 'OPS'], 'DDD')).toEqual(['CRAFT', 'OPS'])
    })

    it('devrait sélectionner un premier thème quand aucun ne l’est', () => {
        expect(toggleTheme([], 'OPS')).toEqual(['OPS'])
    })

    it('ne devrait pas modifier la sélection qu’il reçoit', () => {
        const selected: Theme[] = ['CRAFT']

        toggleTheme(selected, 'DDD')

        expect(selected).toEqual(['CRAFT'])
    })
})
