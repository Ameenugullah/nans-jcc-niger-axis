import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSettings, saveSettings } from '../api'
import { useAdminQuery } from '../lib/useAdminQuery'
import { Alert, Button } from '../../components/ui'
import { FieldGrid, TextField } from '../../components/form'
import { DeniedScreen, LoadingScreen } from '../components'

const COMPETITION_FIELDS = [
  ['registrationOpens', 'Registration opens'],
  ['registrationDeadline', 'Registration deadline'],
  ['openingDate', 'Opening date'],
  ['closingDate', 'Closing date'],
  ['venue', 'Venue'],
  ['hostInstitution', 'Host institution'],
  ['format', 'Format'],
  ['institutionCap', 'Institution cap'],
  ['entryFee', 'Entry fee'],
]

const ASSOCIATION_FIELDS = [
  ['email', 'Email'],
  ['phonePrimary', 'Primary phone'],
  ['phoneSecondary', 'Secondary phone'],
  ['address', 'Address'],
  ['socialFacebook', 'Facebook URL'],
  ['socialInstagram', 'Instagram URL'],
  ['socialX', 'X (Twitter) URL'],
  ['socialWhatsapp', 'WhatsApp link'],
]

export default function SettingsPage() {
  const navigate = useNavigate()
  const { status, data, error } = useAdminQuery(() => getSettings(), [])
  const [values, setValues] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [savedPatch, setSavedPatch] = useState(null)

  useEffect(() => {
    if (data) setValues(data)
  }, [data])

  if (status === 'loading' || !values) return <LoadingScreen label="Loading settings" />
  if (status === 'denied') return <DeniedScreen>You do not have permission to view settings.</DeniedScreen>
  if (status === 'error') {
    return (
      <Alert kind="error" title="Could not load settings">
        {error?.message || 'Something went wrong. Try again in a moment.'}
      </Alert>
    )
  }

  const set = (key) => (v) => setValues((s) => ({ ...s, [key]: v }))

  const save = async (e) => {
    e.preventDefault()
    setSaveError('')
    setSavedPatch(null)
    setSaving(true)
    try {
      const updated = await saveSettings(values)
      setValues(updated)
      setSavedPatch(updated)
    } catch (err) {
      if (err.status === 401) {
        navigate('/admin/login', { replace: true })
        return
      }
      if (err.status === 403) {
        setSaveError('You do not have permission to change settings.')
      } else {
        setSaveError(err.message || 'Could not save settings. Try again in a moment.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="space-y-6" onSubmit={save}>
      <div>
        <h1 className="font-display text-xl font-extrabold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Edits the confirmed competition and association details shown on the public site.
        </p>
      </div>

      {saveError && (
        <Alert kind="error" title="Not saved">
          {saveError}
        </Alert>
      )}

      {savedPatch && (
        <div role="status">
          <Alert kind="success" title="Saved">
            While mocked, nothing is written to a file — this is the JSON that would be sent:
          </Alert>
          <pre className="mt-3 overflow-x-auto rounded-sm border border-line bg-chalk p-4 text-[12px] text-ink">
            {JSON.stringify(savedPatch, null, 2)}
          </pre>
        </div>
      )}

      <section className="rounded-sm border border-line bg-white p-5">
        <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
          Competition
        </h2>
        <div className="mt-4 space-y-5">
          <FieldGrid>
            {COMPETITION_FIELDS.map(([key, label]) => (
              <TextField key={key} label={label} value={values[key]} onChange={set(key)} />
            ))}
          </FieldGrid>
        </div>
      </section>

      <section className="rounded-sm border border-line bg-white p-5">
        <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
          Association contact
        </h2>
        <div className="mt-4 space-y-5">
          <FieldGrid>
            {ASSOCIATION_FIELDS.map(([key, label]) => (
              <TextField key={key} label={label} value={values[key]} onChange={set(key)} />
            ))}
          </FieldGrid>
        </div>
      </section>

      <Button type="submit" variant="solid" disabled={saving}>
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  )
}
