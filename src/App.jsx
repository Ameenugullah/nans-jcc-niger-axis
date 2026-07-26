import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import Home from './pages/Home'
import About from './pages/About'
import CompetitionPage from './pages/CompetitionPage'
import EligibilityPage from './pages/EligibilityPage'
import ContactPage from './pages/ContactPage'
import Register from './pages/Register'
import RegistrationSuccess from './pages/RegistrationSuccess'
import NotFound from './pages/NotFound'
import { Spinner } from './components/ui'

const AdminApp = lazy(() => import('./admin/AdminApp'))

function AdminBootFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-chalk">
      <Spinner label="Loading" />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/competition" element={<CompetitionPage />} />
        <Route path="/eligibility" element={<EligibilityPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/success" element={<RegistrationSuccess />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<AdminBootFallback />}>
            <AdminApp />
          </Suspense>
        }
      />
    </Routes>
  )
}
