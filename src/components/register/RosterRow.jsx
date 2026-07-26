import { memo } from 'react'
import { dateOfBirth, matricNumber, required, runAll } from '../../lib/validation'
import { SelectField, TextField } from '../form'
import { FieldSlot } from './index'

/**
 * One participant card. Memoized: `player` only gets a new object reference
 * from the reducer when this exact row changes, `dispatch` is a stable
 * reference from useReducer, and `positions`/`onRemoveRequest` are stable
 * across renders — so untouched rows skip re-rendering on every keystroke
 * in a sibling row, which matters once a roster reaches 22-37 rows.
 */
function RosterRow({ player, dispatch, positions, disableRemove, onRemoveRequest }) {
  const set = (field) => (value) => dispatch({ type: 'update', id: player.id, field, value })
  const blur = (field, validators) => () => {
    dispatch({ type: 'touchField', id: player.id, field })
    dispatch({
      type: 'validateField',
      id: player.id,
      field,
      message: runAll(player[field], validators),
    })
  }

  return (
    <li className="rounded-sm border border-line bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
          Participant
        </span>
        <button
          type="button"
          onClick={() => onRemoveRequest(player)}
          disabled={disableRemove}
          className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-sm px-3 text-[13px] font-semibold text-clay transition-colors hover:bg-clay/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay/40 disabled:cursor-not-allowed disabled:text-muted/40 disabled:hover:bg-transparent"
        >
          Remove
        </button>
      </div>

      <div className={`grid gap-4 ${positions ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
        <FieldSlot>
          <TextField
            label="Full name"
            required
            placeholder="Participant name"
            value={player.name}
            onChange={set('name')}
            onBlur={blur('name', [required('Name')])}
            error={player.errors.name}
            touched={player.touched.name}
          />
        </FieldSlot>
        <FieldSlot>
          <TextField
            label="Matric number"
            required
            autoComplete="off"
            placeholder="e.g. 2021/1/12345CT"
            value={player.matric}
            onChange={set('matric')}
            onBlur={blur('matric', [matricNumber])}
            error={player.errors.matric}
            touched={player.touched.matric}
          />
        </FieldSlot>
        {positions && (
          <FieldSlot>
            <SelectField
              label="Position"
              required
              options={positions}
              value={player.position}
              onChange={set('position')}
              onBlur={blur('position', [required('Position')])}
              error={player.errors.position}
              touched={player.touched.position}
            />
          </FieldSlot>
        )}
        <FieldSlot>
          <TextField
            label="Date of birth"
            required
            type="date"
            value={player.dob}
            onChange={set('dob')}
            onBlur={blur('dob', [dateOfBirth])}
            error={player.errors.dob}
            touched={player.touched.dob}
          />
        </FieldSlot>
      </div>
    </li>
  )
}

export default memo(RosterRow)
