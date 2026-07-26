import { Route, Routes } from 'react-router-dom'
import SessionGate from './layout/SessionGate'
import AdminLayout from './layout/AdminLayout'
import LoginPage from './pages/LoginPage'
import EntriesPage from './pages/EntriesPage'
import EntryDetailPage from './pages/EntryDetailPage'
import InstitutionsPage from './pages/InstitutionsPage'
import SettingsPage from './pages/SettingsPage'
import AdminNotFound from './pages/AdminNotFound'

// Mounted at /admin/* by App.jsx, so every path below is relative to that.
export default function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<SessionGate />}>
        <Route element={<AdminLayout />}>
          <Route index element={<EntriesPage />} />
          <Route path="entries/:id" element={<EntryDetailPage />} />
          <Route path="institutions" element={<InstitutionsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<AdminNotFound />} />
    </Routes>
  )
}
