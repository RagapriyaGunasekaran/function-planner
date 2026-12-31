import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  FileText,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Search,
  Store,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

const HOST_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, match: ['/dashboard', '/functions', '/invoices'] },
  { to: '/browse', label: 'Browse vendors', icon: Search, match: ['/browse'] },
  { to: '/requests', label: 'Requests', icon: Inbox, match: ['/requests', '/quotations'] },
  { to: '/families', label: 'Families', icon: Users, match: ['/families'] },
  { label: 'Budget', icon: Wallet, soon: true },
  { label: 'Moi records', icon: BookOpen, soon: true },
]

const VENDOR_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, match: ['/dashboard'] },
  { to: '/listing', label: 'My listing', icon: Store, match: ['/listing'] },
  { to: '/vendor/requests', label: 'Requests', icon: Inbox, match: ['/vendor/requests'] },
  { to: '/vendor/calendar', label: 'Calendar', icon: CalendarDays, match: ['/vendor/calendar'] },
  { to: '/vendor/quotations', label: 'Quotations', icon: FileText, match: ['/vendor/quotations', '/quotations'] },
  { to: '/vendor/invoices', label: 'Invoices', icon: Receipt, match: ['/vendor/invoices', '/vendor/bookings', '/invoices'] },
]

function NavItem({ item, pathname }) {
  const Icon = item.icon
  const base = 'flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm transition'

  if (item.soon) {
    return (
      <div aria-disabled="true" className={`${base} cursor-not-allowed text-cream/45`}>
        <Icon size={18} aria-hidden="true" />
        <span className="flex-1">{item.label}</span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide">Soon</span>
      </div>
    )
  }

  const active = item.match.some((m) => pathname === m || pathname.startsWith(m + '/'))
  return (
    <Link
      to={item.to}
      aria-current={active ? 'page' : undefined}
      className={`${base} ${active ? 'bg-gold/20 font-semibold text-gold' : 'text-cream/85 hover:bg-white/10'}`}
    >
      <Icon size={18} aria-hidden="true" />
      {item.label}
    </Link>
  )
}

function Sidebar({ nav, user, pathname, onLogout }) {
  return (
    <div className="flex h-full flex-col bg-maroon-dark px-4 py-6 text-cream">
      <Link to="/dashboard" className="px-2 pb-6">
        <span className="block font-display text-2xl text-gold">Mangalam</span>
        <span className="block font-tamil text-xs text-cream/70">மங்களம்</span>
      </Link>

      <nav aria-label="Main" className="flex flex-col gap-1">
        {nav.map((item) => (
          <NavItem key={item.label} item={item} pathname={pathname} />
        ))}
      </nav>

      <div className="mt-auto border-t border-white/15 pt-4">
        <Link
          to="/"
          className="mb-3 flex min-h-[40px] items-center gap-2 rounded-lg px-2 text-sm text-cream/80 hover:text-gold"
        >
          <Globe size={16} aria-hidden="true" /> Visit website
        </Link>
        <div className="flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/25 font-semibold text-gold">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{user.name}</div>
            <div className="text-xs text-cream/70">{user.role === 'VENDOR' ? 'Vendor' : 'Host'}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-sm text-cream/85 hover:bg-white/10"
        >
          <LogOut size={16} aria-hidden="true" /> Log out
        </button>
      </div>
    </div>
  )
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const nav = user.role === 'VENDOR' ? VENDOR_NAV : HOST_NAV

  useEffect(() => {
    setOpen(false)
    window.scrollTo({ top: 0, left: 0 })
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="min-h-screen bg-cream lg:flex print:bg-white">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 lg:block print:hidden">
        <Sidebar nav={nav} user={user} pathname={pathname} onLogout={logout} />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-maroon-dark px-4 text-cream lg:hidden print:hidden">
          <Link to="/dashboard" className="font-display text-xl text-gold">
            Mangalam
          </Link>
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/50 text-gold"
          >
            <Menu size={20} />
          </button>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 print:max-w-none print:p-0">{children}</main>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="absolute inset-y-0 left-0 w-64">
            <Sidebar nav={nav} user={user} pathname={pathname} onLogout={logout} />
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute right-2 top-3 flex h-10 w-10 items-center justify-center text-cream"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}