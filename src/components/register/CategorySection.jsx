import RosterRow from './RosterRow'
import { OfficialFields } from './index'

/**
 * One category's accordion section. Rows are only rendered while
 * `expanded` is true — data lives in the parent's roster reducer, not in
 * the row components, so collapsing/re-expanding never loses anything, and
 * a category the user hasn't reached yet never mounts its rows in the
 * first place (up to 37 controlled inputs across all three categories on
 * initial load would be needless render cost for a section no one has
 * touched).
 */
export default function CategorySection({
  category,
  sectionRef,
  players,
  dispatch,
  official,
  officialDispatch,
  expanded,
  onToggleExpand,
  onAdd,
  onRemoveRequest,
  onContinue,
  isLast,
  nextLabel,
  complete,
  skipped,
  onToggleSkip,
}) {
  const count = players.length
  const isFixed = category.min === category.max
  const canAdd = !isFixed && count < category.max
  const disableRemove = isFixed || count <= category.min

  return (
    <section
      ref={sectionRef}
      data-category-key={category.key}
      className="scroll-mt-32 rounded-sm border border-line bg-white"
    >
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={expanded}
        className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
      >
        <div>
          <h2 className="font-display text-base font-bold tracking-tight text-ink">
            {category.label}
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">
            {skipped
              ? 'Not entering this category'
              : isFixed
                ? `${count} of ${category.max} added`
                : `${count} of ${category.max} added · minimum ${category.min}`}
            {!skipped && complete && <span className="ml-2 font-semibold text-pine-700">✓ Ready</span>}
          </p>
        </div>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
        >
          <path
            d="M3 6l5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {expanded && (
        <div className="border-t border-line px-5 py-5">
          <label className="flex min-h-11 items-center gap-2.5 text-[14px] font-semibold text-ink">
            <input
              type="checkbox"
              checked={!skipped}
              onChange={onToggleSkip}
              className="h-5 w-5 shrink-0 rounded-sm border-line text-pine-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
            />
            Entering {category.label}
          </label>

          {skipped ? (
            <p className="mt-3 text-sm text-muted">
              You're not entering {category.label}. Check the box above if you change your mind.
            </p>
          ) : (
            <>
              <h3 className="mt-5 font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
                {category.label} official
              </h3>
              <div className="mt-3">
                <OfficialFields
                  official={official}
                  dispatch={officialDispatch}
                  officialRoles={category.officialRoles}
                  categoryLabel={category.label}
                />
              </div>

              <h3 className="mt-6 font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
                Participants
              </h3>

              <ul className="mt-3 space-y-4 pb-24">
                {players.map((p) => (
                  <RosterRow
                    key={p.id}
                    player={p}
                    dispatch={dispatch}
                    positions={category.positions}
                    disableRemove={disableRemove}
                    onRemoveRequest={onRemoveRequest}
                  />
                ))}
              </ul>

              {canAdd && (
                <div
                  className="sticky bottom-4 z-10 flex justify-center"
                  style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
                >
                  <button
                    type="button"
                    onClick={onAdd}
                    className="min-h-11 rounded-sm border border-pine-800 bg-white px-5 font-display text-[13px] font-semibold text-pine-800 shadow-md transition-colors hover:bg-chalk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
                  >
                    + Add participant
                  </button>
                </div>
              )}
            </>
          )}

          <div className="mt-6 border-t border-line pt-5">
            <button
              type="button"
              onClick={onContinue}
              className="min-h-11 w-full rounded-sm bg-gold-500 px-5 font-display text-sm font-semibold text-pine-950 transition-colors hover:bg-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 sm:w-auto"
            >
              {isLast ? 'Submit entry' : `Continue to ${nextLabel}`}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
