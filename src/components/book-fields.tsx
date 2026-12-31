import type { Ref } from 'react'
import type { NewBookRequest } from '@/src/client/api/books-api'
import { FIELD_CLASSES } from '@/src/components/food-fields'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'

const HELP_CLASSES = 'text-sm text-gray-600'
const ERROR_CLASSES = 'hidden text-sm text-red-700 peer-aria-[invalid=true]:block'
const CODE_HINTS = { autoComplete: 'off', autoCorrect: 'off', autoCapitalize: 'none', spellCheck: false } as const
export const ISBN_PATTERN = '[0-9Xx\\- ]{10,17}'
export const ISBN_HELP = '10 or 13 digits, hyphens and spaces allowed, for example 978-0-321-12521-7'

type BookFieldsProps = {
    idPrefix: string
    values: Partial<NewBookRequest> | null
    coverHelp: string
    titleRef?: Ref<HTMLInputElement>
}

const textOf = (value: string | number | null | undefined) =>
    value === null || value === undefined ? '' : String(value)

export default function BookFields({ idPrefix, values, coverHelp, titleRef }: BookFieldsProps) {
    const id = (name: string) => `${idPrefix}-${name}`

    return (
        <>
            <p className={HELP_CLASSES}>Fields marked * are required</p>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('isbn')}>
                    ISBN <span aria-hidden="true">*</span>
                </label>
                <p id={id('isbn-help')} className={HELP_CLASSES}>
                    {ISBN_HELP}
                </p>
                <input
                    type="text"
                    id={id('isbn')}
                    name="isbn"
                    required
                    pattern={ISBN_PATTERN}
                    maxLength={17}
                    aria-describedby={id('isbn-help')}
                    data-error={id('isbn-error')}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.isbn)}
                    {...CODE_HINTS}
                />
                <p id={id('isbn-error')} className={ERROR_CLASSES}>
                    Error: the ISBN is required and has 10 or 13 digits.
                </p>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('title')}>
                    Title <span aria-hidden="true">*</span>
                </label>
                <input
                    ref={titleRef}
                    type="text"
                    id={id('title')}
                    name="title"
                    required
                    maxLength={300}
                    data-error={id('title-error')}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.title)}
                />
                <p id={id('title-error')} className={ERROR_CLASSES}>
                    Error: the title is required.
                </p>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('subtitle')}>Subtitle</label>
                <input
                    type="text"
                    id={id('subtitle')}
                    name="subtitle"
                    maxLength={300}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.subtitle)}
                />
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('authors')}>Authors</label>
                <p id={id('authors-help')} className={HELP_CLASSES}>
                    Separated by commas
                </p>
                <input
                    type="text"
                    id={id('authors')}
                    name="authors"
                    maxLength={300}
                    aria-describedby={id('authors-help')}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.authors)}
                />
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('publisher')}>Publisher</label>
                <input
                    type="text"
                    id={id('publisher')}
                    name="publisher"
                    maxLength={200}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.publisher)}
                />
            </div>
            <div className="flex flex-wrap gap-4">
                <div className="flex flex-col gap-1">
                    <label htmlFor={id('publishedYear')}>Year</label>
                    <input
                        type="text"
                        inputMode="numeric"
                        id={id('publishedYear')}
                        name="publishedYear"
                        pattern="[0-9]{4}"
                        maxLength={4}
                        data-error={id('publishedYear-error')}
                        className={`${FIELD_CLASSES} w-32`}
                        defaultValue={textOf(values?.publishedYear)}
                    />
                    <p id={id('publishedYear-error')} className={ERROR_CLASSES}>
                        Error: a year of 4 digits.
                    </p>
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor={id('pageCount')}>Pages</label>
                    <input
                        type="text"
                        inputMode="numeric"
                        id={id('pageCount')}
                        name="pageCount"
                        pattern="[1-9][0-9]{0,4}"
                        maxLength={5}
                        data-error={id('pageCount-error')}
                        className={`${FIELD_CLASSES} w-32`}
                        defaultValue={textOf(values?.pageCount)}
                    />
                    <p id={id('pageCount-error')} className={ERROR_CLASSES}>
                        Error: a whole number of pages.
                    </p>
                </div>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('note')}>Note</label>
                <textarea
                    id={id('note')}
                    name="note"
                    maxLength={2000}
                    rows={3}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.note)}
                />
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('tags')}>Tags</label>
                <p id={id('tags-help')} className={HELP_CLASSES}>
                    Separated by commas
                </p>
                <input
                    type="text"
                    id={id('tags')}
                    name="tags"
                    maxLength={200}
                    aria-describedby={id('tags-help')}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.tags)}
                />
            </div>
            <fieldset>
                <legend>Themes</legend>
                <div className="flex flex-wrap gap-x-4">
                    {THEMES.map((theme) => (
                        <div key={theme} className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id={id(`theme-${theme}`)}
                                name="themes"
                                value={theme}
                                defaultChecked={values?.themes?.includes(theme) ?? false}
                                className="size-5 accent-[#C4338E]"
                            />
                            <label htmlFor={id(`theme-${theme}`)} className="flex items-center min-h-11 pe-2">
                                {themeLabel(theme)}
                            </label>
                        </div>
                    ))}
                </div>
            </fieldset>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('coverUrl')}>Cover address</label>
                <p id={id('coverUrl-help')} className={HELP_CLASSES}>
                    {coverHelp}
                </p>
                <input
                    type="url"
                    id={id('coverUrl')}
                    name="coverUrl"
                    maxLength={2000}
                    aria-describedby={id('coverUrl-help')}
                    data-error={id('coverUrl-error')}
                    className={FIELD_CLASSES}
                    defaultValue={textOf(values?.coverUrl)}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                />
                <p id={id('coverUrl-error')} className={ERROR_CLASSES}>
                    Error: the cover address starts with http:// or https://.
                </p>
            </div>
        </>
    )
}
