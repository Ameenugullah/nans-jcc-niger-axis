import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signIn } from '../api'
import { required, runAll } from '../../lib/validation'
import { Alert, Button, Spinner } from '../../components/ui'
import { TextField } from '../../components/form'

export default function LoginPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState({ email: '', password: '' })
  const [touched, setTouched] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const set = (k) => (v) => setValues((s) => ({ ...s, [k]: v }))
  const blur = (k) => () => setTouched((s) => ({ ...s, [k]: true }))

  const errors = {
    email: runAll(values.email, [required('Email address')]),
    password: runAll(values.password, [required('Password')]),
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (errors.email || errors.password) {
      setTouched({ email: true, password: true })
      return
    }
    setSubmitting(true)
    try {
      await signIn(values.email, values.password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setFormError(err.message || 'Sign in failed. Check your details and try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-chalk px-5 font-body">
      <div className="w-full max-w-sm rounded-sm border border-line bg-white p-7">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
          Admin
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink">
          Sign in
        </h1>

        <form className="mt-6 space-y-5" onSubmit={submit} noValidate>
          {formError && (
            <Alert kind="error" title="Not signed in">
              {formError}
            </Alert>
          )}
          <TextField
            label="Email address"
            type="email"
            required
            autoComplete="email"
            value={values.email}
            onChange={set('email')}
            onBlur={blur('email')}
            error={errors.email}
            touched={touched.email}
          />
          <TextField
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            value={values.password}
            onChange={set('password')}
            onBlur={blur('password')}
            error={errors.password}
            touched={touched.password}
          />
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? <Spinner label="Signing in" /> : null}
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  )
}
