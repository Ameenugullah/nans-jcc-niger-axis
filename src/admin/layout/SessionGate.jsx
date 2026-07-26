import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { getSession } from '../api'
import { Alert, Spinner } from '../../components/ui'

/**
 * The frontend never decides whether a user is allowed in — it asks the
 * server once, on mount, and renders whatever the server already decided.
 * A session resolving with a user shows the dashboard; null or a 401 shows
 * the login screen; a 403 shows a denied screen without redirecting.
 */
export default function SessionGate() {
  const [state, setState] = useState({ status: 'loading', user: null })

  useEffect(() => {
    let cancelled = false
    getSession()
      .then((session) => {
        if (cancelled) return
        setState(
          session?.user
            ? { status: 'authed', user: session.user }
            : { status: 'unauthed', user: null },
        )
      })
      .catch((error) => {
        if (cancelled) return
        if (error?.status === 401) {
          setState({ status: 'unauthed', user: null })
        } else if (error?.status === 403) {
          setState({ status: 'denied', user: null })
        } else {
          setState({ status: 'error', user: null, error })
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (state.status === 'loading') {
    return (
      <div className="grid min-h-screen place-items-center bg-chalk">
        <Spinner label="Checking your session" />
      </div>
    )
  }

  if (state.status === 'unauthed') {
    return <Navigate to="/admin/login" replace />
  }

  if (state.status === 'denied') {
    return (
      <div className="grid min-h-screen place-items-center bg-chalk px-5">
        <div className="max-w-sm">
          <Alert kind="error" title="Access denied">
            Your account does not have permission to view this dashboard.
            Contact the association if you believe this is a mistake.
          </Alert>
        </div>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="grid min-h-screen place-items-center bg-chalk px-5">
        <div className="max-w-sm">
          <Alert kind="error" title="Could not check your session">
            {state.error?.message || 'Something went wrong. Reload the page to try again.'}
          </Alert>
        </div>
      </div>
    )
  }

  return <Outlet context={{ user: state.user }} />
}
