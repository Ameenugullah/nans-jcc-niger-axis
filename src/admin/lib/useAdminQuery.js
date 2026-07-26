import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

/**
 * Runs an async read (listEntries/getEntry/listInstitutions/getSettings)
 * on mount and whenever `deps` changes, and standardises the status/error
 * branches every screen needs: loading, success, a 401 redirect to login,
 * a 403 "denied" state, and a generic error state.
 *
 * This does not decide who is allowed in — SessionGate already did that.
 * It only interprets the status the server already attached to a thrown
 * error, so screens don't each hand-roll the same try/catch.
 */
export function useAdminQuery(fn, deps = []) {
  const navigate = useNavigate()
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  const [tick, setTick] = useState(0)

  const refetch = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, status: 'loading' }))

    fn()
      .then((data) => {
        if (cancelled) return
        setState({ status: 'success', data, error: null })
      })
      .catch((error) => {
        if (cancelled) return
        if (error?.status === 401) {
          navigate('/admin/login', { replace: true })
          return
        }
        if (error?.status === 403) {
          setState({ status: 'denied', data: null, error })
          return
        }
        setState({ status: 'error', data: null, error })
      })

    return () => {
      cancelled = true
    }
  }, [tick, ...deps])

  return { ...state, refetch }
}
