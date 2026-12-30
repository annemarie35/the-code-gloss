import { useEffect, useRef, useState } from 'react'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import { layoutTimeline, TimelineScale, toTimeline } from '@/src/core/domain/glose/timeline'

export type TimelineGlose = Pick<GloseDto, 'id' | 'title' | 'introductionYear'>

type GlossTimelineProps = {
    gloses: TimelineGlose[]
    emptyMessage?: string
}

const LABEL_TEXT = 'text-[13px]'

const LABEL_SCALE: TimelineScale = { pxPerYear: 40, charWidth: 6.9, wideCharWidth: 9.8, labelPadding: 30, gap: 10 }

const AXIS_BOTTOM = 60
const FIRST_LANE_BOTTOM = 80
const LANE_HEIGHT = 32
const TOP_MARGIN = 16
const STEM_INSET = 12

const labelBottom = (lane: number) => FIRST_LANE_BOTTOM + lane * LANE_HEIGHT

const timelineName = (first: number, last: number) =>
    first === last ? `Frise des gloses de ${first}` : `Frise des gloses, de ${first} à ${last}`

const glosesCount = (count: number) => (count === 1 ? '1 glose' : `${count} gloses`)

export default function GlossTimeline({ gloses, emptyMessage = 'Aucune glose pour le moment' }: GlossTimelineProps) {
    const { dated, undated } = toTimeline(gloses)
    const { items, lanes, width, decades } = layoutTimeline(dated, LABEL_SCALE)
    const scrollerRef = useRef<HTMLDivElement>(null)
    const [scrollable, setScrollable] = useState(false)

    useEffect(() => {
        const scroller = scrollerRef.current
        if (!scroller) return
        const measure = () => setScrollable(scroller.scrollWidth > scroller.clientWidth)
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(scroller)
        return () => observer.disconnect()
    }, [width])

    return (
        <div className="flex flex-col gap-10 p-6 bg-gray-100 rounded-lg shadow-md">
            <h1 className="text-3xl font-bold text-center text-gray-800">Timeline</h1>
            {gloses.length === 0 ? (
                <p className="text-center text-gray-600">{emptyMessage}</p>
            ) : items.length === 0 ? (
                <p className="text-center text-gray-600">Aucune glose datée à placer sur la frise.</p>
            ) : (
                <div
                    ref={scrollerRef}
                    role="region"
                    aria-label={timelineName(items[0].introductionYear, items[items.length - 1].introductionYear)}
                    tabIndex={scrollable ? 0 : undefined}
                    className="timeline-scroller overflow-x-auto pb-2 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C4338E]"
                >
                    <div
                        className="relative"
                        style={{
                            width: width + STEM_INSET + 1,
                            height: FIRST_LANE_BOTTOM + lanes * LANE_HEIGHT + TOP_MARGIN
                        }}
                    >
                        <div aria-hidden="true">
                            {items.map((glose) => (
                                <span
                                    key={glose.id}
                                    className="absolute w-px bg-[#F2B8D4]"
                                    style={{
                                        left: glose.left + STEM_INSET,
                                        bottom: AXIS_BOTTOM,
                                        height: labelBottom(glose.lane) - AXIS_BOTTOM
                                    }}
                                />
                            ))}
                        </div>
                        <ol className="list-none m-0 p-0">
                            {items.map((glose) => (
                                <li
                                    key={glose.id}
                                    className={`absolute whitespace-nowrap rounded-full bg-[#FFECF5] px-3 py-1 ${LABEL_TEXT} leading-snug text-[#780068]`}
                                    style={{ left: glose.left, bottom: labelBottom(glose.lane) }}
                                >
                                    <time dateTime={String(glose.introductionYear)} className="text-[#9A2470]">
                                        {glose.introductionYear}
                                    </time>{' '}
                                    {glose.title}
                                </li>
                            ))}
                        </ol>
                        <div aria-hidden="true">
                            <div
                                className="absolute right-0 h-0.5 bg-[#C4338E]"
                                style={{ left: STEM_INSET, bottom: AXIS_BOTTOM - 1 }}
                            />
                            {decades.map(({ year, left }) => (
                                <div
                                    key={year}
                                    className="absolute flex flex-col items-start gap-1"
                                    style={{ left: left + STEM_INSET, top: `calc(100% - ${AXIS_BOTTOM + 1}px)` }}
                                >
                                    <span className="block h-3 w-0.5 bg-[#C4338E]" />
                                    <span className="text-sm text-gray-600">{year}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {undated.length > 0 && (
                <section aria-labelledby="gloses-sans-annee">
                    <h2 id="gloses-sans-annee" className="text-xl mb-4 text-gray-800">
                        Date inconnue <span className="text-base text-gray-600">· {glosesCount(undated.length)}</span>
                    </h2>
                    <ul className="flex flex-wrap gap-2 list-none m-0 p-0">
                        {undated.map((glose) => (
                            <li
                                key={glose.id}
                                className="rounded-full border border-[#E8D6DF] bg-white px-3 py-1 text-sm text-gray-700"
                            >
                                {glose.title}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    )
}
