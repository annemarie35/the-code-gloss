import DeletionDialog from '@/src/components/deletion-dialog'

type PersonDeletionProps = {
    fullName: string
    onConfirm: () => Promise<string | null>
    onDeleted: () => void
}

export default function PersonDeletion({ fullName, onConfirm, onDeleted }: PersonDeletionProps) {
    return (
        <DeletionDialog
            name={fullName}
            failureMessage="Une erreur est survenue dans la suppression d'une personne"
            onConfirm={onConfirm}
            onDeleted={onDeleted}
        />
    )
}
