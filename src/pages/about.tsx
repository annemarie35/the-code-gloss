import React from 'react'
import Link from 'next/link'
import { Paragraph } from '@/src/components/ui/paragraph'
import PageLayout from '@/src/pages/pageLayout'

const textsToDisplay: string[] = [
    'Je prends beaucoup de notes en travaillant : parfois un lien, un mot, une notion ou une citation liés à ma pratique quotidienne de développeuse.',
    "Mais ces notes sont éparpillées entre des papiers, des carnets, un TIL public et un TIL privé. J'ai aussi essayé Evernote, Joplin, Zettlr, les cartes mentales, en français ou en anglais, et divers autres outils.",
    'Résultat : autant de sources de vérité différentes.',
    '💎 Mon objectif est donc de créer un glossaire définitif du code : le glossaire du code. 💎',
    "C'est un travail en cours. Peut-être trouverai-je un jour la méthode ultime pour prendre des notes.",
    "Mon format préféré reste un simple fichier Markdown : il demeure mon entière propriété (exporter des fichiers d'un outil à l'autre est parfois un cauchemar, ou du moins une perte de temps).",
    'Code Gloss prendra donc une forme simple pour le moment.'
]

const About = () => (
    <PageLayout title="À propos">
        <div>
            {textsToDisplay.map((textToDisplay, index) => (
                <Paragraph key={index} text={textToDisplay} />
            ))}
            <p className="mb-2">
                <Link href="/api-documentation" className="underline">
                    Documentation de l'API
                </Link>
            </p>
        </div>
    </PageLayout>
)
export default About
