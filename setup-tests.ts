import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

console.log('Running setup tests...')

import '@testing-library/react'
import '@testing-library/jest-dom/vitest'

if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
        this.open = true
    }
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement, returnValue?: string) {
        if (!this.open) return
        this.open = false
        if (returnValue !== undefined) this.returnValue = returnValue
        this.dispatchEvent(new Event('close'))
    }
}

afterEach(() => {
    cleanup()
})
