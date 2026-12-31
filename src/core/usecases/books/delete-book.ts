import { BookRepository } from '@/src/core/ports/book-repository'

type Deps = { bookRepository: BookRepository }

export const deleteBook =
    ({ bookRepository }: Deps) =>
    async (id: number): Promise<void> => {
        await bookRepository.delete(id)
    }
