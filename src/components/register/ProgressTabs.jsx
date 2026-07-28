import { useEffect, useState } from 'react'

/**
 * Sticky scroll-spy bar showing which of the three categories the user is
 * currently in view of, and how many participants each has so far. Driven
 * by a real IntersectionObserver against each category section's DOM node
 * rather than which section happens to be expanded — those are different
 * questions once a completed category can be re-opened to edit without
 * collapsing the one currently being filled in.
 */
export default function ProgressTabs({ categories, sectionRefs, completeMap, countsMap, skippedMap }) {
  const [activeKey, setActiveKey] = useState(categories[0].key)

  useEffect(() => {
    const nodes = categories
      .map((c) => sectionRefs[c.key]?.current)
      .filter(Boolean)
    if (nodes.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length === 0) return
        const top = visible.reduce((a, b) =>
          a.boundingClientRect.top < b.boundingClientRect.top ? a : b,
        )
        const key = top.target.dataset.categoryKey
        if (key) setActiveKey(key)
      },
      { rootMargin: '-136px 0px -55% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    nodes.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [categories, sectionRefs])

  return (
    <div className="sticky top-[70px] z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-5 py-3 sm:px-8">
        {categories.map((c) => {
          const isActive = c.key === activeKey
          const isSkipped = skippedMap?.[c.key]
          const isComplete = !isSkipped && completeMap[c.key]
          return (
            <div
              key={c.key}
              aria-current={isActive ? 'step' : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                isActive ? 'bg-pine-800 text-white' : isComplete ? 'text-pine-700' : 'text-muted'
              }`}
            >
              {isComplete && <span aria-hidden="true">✓</span>}
              {c.label}
              <span className="text-[11px] font-normal opacity-80">
                {isSkipped ? 'Skipped' : `${countsMap[c.key]}/${c.max}`}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
