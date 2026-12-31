import type { Ref } from 'react'
import type { NewFoodRequest } from '@/src/client/api/food-api'
import { MEDIA_TYPES, mediaTypeLabel } from '@/src/core/domain/food/MediaType'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'

export const FIELD_CLASSES =
    'peer py-2 px-3 rounded-sm border border-gray-500 bg-white text-base aria-[invalid=true]:border-red-700 aria-[invalid=true]:border-2'
const HELP_CLASSES = 'text-sm text-gray-600'
const ERROR_CLASSES = 'hidden text-sm text-red-700 peer-aria-[invalid=true]:block'
const URL_HINTS = { autoCorrect: 'off', autoCapitalize: 'none', spellCheck: false } as const

type FoodFieldsProps = {
    idPrefix: string
    values: Partial<NewFoodRequest> | null
    thumbnailHelp: string
    titleRef?: Ref<HTMLInputElement>
}

export default function FoodFields({ idPrefix, values, thumbnailHelp, titleRef }: FoodFieldsProps) {
    const id = (name: string) => `${idPrefix}-${name}`
    const checkedMediaType = values?.mediaType ?? 'ARTICLE'

    return (
        <>
            <p className={HELP_CLASSES}>
                Fields marked <span className="font-bold text-[#BF2F81]">*</span> are required
            </p>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('title')}>
                    Title{' '}
                    <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                        *
                    </span>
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
                    defaultValue={values?.title ?? ''}
                />
                <p id={id('title-error')} className={ERROR_CLASSES}>
                    Error: the title is required.
                </p>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('url')}>
                    Link{' '}
                    <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                        *
                    </span>
                </label>
                <p id={id('url-help')} className={HELP_CLASSES}>
                    Full address, for example https://martinfowler.com/articles/is-tdd-dead/
                </p>
                <input
                    type="url"
                    id={id('url')}
                    name="url"
                    required
                    maxLength={2000}
                    aria-describedby={id('url-help')}
                    data-error={id('url-error')}
                    className={FIELD_CLASSES}
                    defaultValue={values?.url ?? ''}
                    {...URL_HINTS}
                />
                <p id={id('url-error')} className={ERROR_CLASSES}>
                    Error: the link is required and must start with http:// or https://.
                </p>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('description')}>Description</label>
                <textarea
                    id={id('description')}
                    name="description"
                    maxLength={2000}
                    rows={3}
                    className={FIELD_CLASSES}
                    defaultValue={values?.description ?? ''}
                />
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={id('author')}>Author</label>
                <input
                    type="text"
                    id={id('author')}
                    name="author"
                    maxLength={200}
                    className={FIELD_CLASSES}
                    defaultValue={values?.author ?? ''}
                />
            </div>
            <fieldset>
                <legend>Media type</legend>
                <div className="flex flex-wrap gap-x-4">
                    {MEDIA_TYPES.map((mediaType) => (
                        <div key={mediaType} className="flex items-center gap-2">
                            <input
                                type="radio"
                                id={id(`media-${mediaType}`)}
                                name="mediaType"
                                value={mediaType}
                                defaultChecked={checkedMediaType === mediaType}
                                className="size-5 accent-[#C4338E]"
                            />
                            <label htmlFor={id(`media-${mediaType}`)} className="flex items-center min-h-11 pe-2">
                                {mediaTypeLabel(mediaType)}
                            </label>
                        </div>
                    ))}
                </div>
            </fieldset>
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
                    defaultValue={values?.tags ?? ''}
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
                <label htmlFor={id('thumbnailUrl')}>Thumbnail address</label>
                <p id={id('thumbnailUrl-help')} className={HELP_CLASSES}>
                    {thumbnailHelp}
                </p>
                <input
                    type="url"
                    id={id('thumbnailUrl')}
                    name="thumbnailUrl"
                    maxLength={2000}
                    aria-describedby={id('thumbnailUrl-help')}
                    data-error={id('thumbnailUrl-error')}
                    className={FIELD_CLASSES}
                    defaultValue={values?.thumbnailUrl ?? ''}
                    {...URL_HINTS}
                />
                <p id={id('thumbnailUrl-error')} className={ERROR_CLASSES}>
                    Error: the thumbnail address must start with http:// or https://.
                </p>
            </div>
        </>
    )
}
