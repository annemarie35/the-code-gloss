import { useEffect, useRef, useState } from 'react'
import PageLayout from '@/src/pages/pageLayout'
import FoodForm from '@/src/components/food-form'
import FoodList from '@/src/components/food-list'
import GlossQuestion from '@/src/components/gloss-question.tsx'
import { deleteFood, listFood } from '@/src/client/api/food-api'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'

export default function FoodPage() {
    const [food, setFood] = useState<FoodItemDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const lastRead = useRef(0)
    const deletedIds = useRef(new Set<number>())

    const fetchFood = async () => {
        const read = ++lastRead.current
        const { food, error } = await listFood()
        if (read !== lastRead.current) return
        setLoading(false)
        setError(error ?? '')
        if (!error) setFood(food.filter(({ id }) => !deletedIds.current.has(id)))
    }

    useEffect(() => {
        fetchFood()
    }, [])

    const handleDelete = async (id: number) => {
        const { error } = await deleteFood(id)
        if (error) return error
        deletedIds.current.add(id)
        setFood((previous) => previous.filter((item) => item.id !== id))
        return null
    }

    const handleSaved = (saved: FoodItemDto) =>
        setFood((previous) => previous.map((item) => (item.id === saved.id ? saved : item)))

    return (
        <PageLayout title="Food">
            <GlossQuestion />
            <FoodList loading={loading} food={food} error={error} onDelete={handleDelete} onSaved={handleSaved} />
            <FoodForm onSaved={() => fetchFood()} />
        </PageLayout>
    )
}
