import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar'
import PageTransition from './components/PageTransition'
import Workspace from './components/Workspace'
import ProtectedRoute from './components/ProtectedRoute'
import VendorListing from './components/VendorListing'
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
import NewFunction from './pages/NewFunction'
import FunctionDetail from './pages/FunctionDetail'
import Browse from './pages/Browse'
import HostRequests from './pages/HostRequests'
import VendorRequests from './pages/VendorRequests'
import VendorCalendar from './pages/VendorCalendar'
import QuotationView from './pages/QuotationView'
import QuotationBuilder from './pages/QuotationBuilder'
import VendorQuotations from './pages/VendorQuotations'
import InvoiceView from './pages/InvoiceView'
import VendorInvoices from './pages/VendorInvoices'
import VendorBooking from './pages/VendorBooking'
import Guests from './pages/Guests'
import Families from './pages/Families'
import PublicInvite from './pages/PublicInvite'

const page = (el) => <PageTransition>{el}</PageTransition>

const AUTH = ['/login', '/register']
const PUBLIC_INVITE = ['/i']
const WORKSPACE = [
  '/dashboard',
  '/functions',
  '/browse',
  '/requests',
  '/listing',
  '/vendor',
  '/quotations',
  '/invoices',
  '/families',
]
const startsWith = (path, list) => list.some((p) => path === p || path.startsWith(p + '/'))

const host = (el) => <ProtectedRoute roles={['HOST']}>{el}</ProtectedRoute>
const vendor = (el) => <ProtectedRoute roles={['VENDOR']}>{el}</ProtectedRoute>
const both = (el) => <ProtectedRoute roles={['HOST', 'VENDOR']}>{el}</ProtectedRoute>

export default function App() {
  const location = useLocation()
  const { pathname } = location

  // a guest's invitation: no login, no navbar
  if (startsWith(pathname, PUBLIC_INVITE)) {
    return (
      <Routes>
        <Route path="/i/:token" element={<PublicInvite />} />
      </Routes>
    )
  }

  // sign-in pages: their own layout, no public navbar
  if (startsWith(pathname, AUTH)) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    )
  }

  // logged-in workspace: sidebar layout, no public navbar
  if (startsWith(pathname, WORKSPACE)) {
    return (
      <Routes>
        <Route element={<Workspace />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/functions/new" element={host(<NewFunction />)} />
          <Route path="/functions/:id" element={host(<FunctionDetail />)} />
          <Route path="/functions/:id/guests" element={host(<Guests />)} />
          <Route path="/families" element={host(<Families />)} />
          <Route path="/browse" element={host(<Browse />)} />
          <Route path="/requests" element={host(<HostRequests />)} />
          <Route path="/quotations/:id" element={both(<QuotationView />)} />
          <Route path="/invoices/:id" element={both(<InvoiceView />)} />
          <Route path="/listing" element={vendor(<VendorListing />)} />
          <Route path="/vendor/requests" element={vendor(<VendorRequests />)} />
          <Route path="/vendor/requests/:id/quote" element={vendor(<QuotationBuilder />)} />
          <Route path="/vendor/quotations" element={vendor(<VendorQuotations />)} />
          <Route path="/vendor/calendar" element={vendor(<VendorCalendar />)} />
          <Route path="/vendor/invoices" element={vendor(<VendorInvoices />)} />
          <Route path="/vendor/bookings/:id" element={vendor(<VendorBooking />)} />
        </Route>
      </Routes>
    )
  }

  // public website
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
        </Routes>
      </AnimatePresence>
    </>
  )
}