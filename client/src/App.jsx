import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar'
import PageTransition from './components/PageTransition'
import Home from './pages/Home'
import Venues from './pages/Venues'
import Decor from './pages/Decor'
import Food from './pages/Food'
import Cards from './pages/Cards'
import Services from './pages/Services'
import Cart from './pages/Cart'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'
import NewFunction from './pages/NewFunction'
import FunctionDetail from './pages/FunctionDetail'
import Browse from './pages/Browse'

const page = (el) => <PageTransition>{el}</PageTransition>

export default function App() {
  const location = useLocation()

  return (
    <>
      <Navbar />
      <AnimatePresence
        mode="wait"
        onExitComplete={() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })}
      >
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={page(<Home />)} />
          <Route path="/venues" element={page(<Venues />)} />
          <Route path="/decor" element={page(<Decor />)} />
          <Route path="/food" element={page(<Food />)} />
          <Route path="/cards" element={page(<Cards />)} />
          <Route path="/services" element={page(<Services />)} />
          <Route path="/cart" element={page(<Cart />)} />
          <Route path="/login" element={page(<Login />)} />
          <Route path="/register" element={page(<Register />)} />
          <Route
            path="/dashboard"
            element={page(
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            )}
          />
          <Route
  path="/functions/new"
  element={page(
    <ProtectedRoute roles={['HOST']}>
      <NewFunction />
    </ProtectedRoute>
  )}
/>
<Route
  path="/functions/:id"
  element={page(
    <ProtectedRoute roles={['HOST']}>
      <FunctionDetail />
    </ProtectedRoute>
  )}
/>
          <Route
  path="/browse"
  element={page(
    <ProtectedRoute roles={['HOST']}>
      <Browse />
    </ProtectedRoute>
  )}
/>
        </Routes>
      </AnimatePresence>
    </>
  )
}