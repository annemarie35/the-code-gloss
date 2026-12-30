import { describe, expect, it } from 'vitest'
import { compareLabels } from '@/src/core/domain/tag/compare-labels'

describe('compareLabels', () => {
    it('should sort the labels in alphabetical order, whatever their case', () => {
        expect(['testing', 'Design', 'agile'].sort(compareLabels)).toEqual(['agile', 'Design', 'testing'])
    })

    it('should sort an accented letter with its plain letter', () => {
        expect(['Fonction', 'Élégance', 'Design'].sort(compareLabels)).toEqual(['Design', 'Élégance', 'Fonction'])
    })

    it('should order in code order two labels that differ only by their accents', () => {
        expect(['Café', 'Cafe'].sort(compareLabels)).toEqual(['Cafe', 'Café'])
    })
})
