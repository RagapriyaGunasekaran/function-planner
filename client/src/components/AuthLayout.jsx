import { Link } from 'react-router-dom'

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-maroon-dark lg:block">
        <img
          src="/images/bg/marriage.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-40"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-maroon-dark via-maroon-dark/60 to-maroon-dark/30" />
        <div className="relative flex h-full flex-col justify-between p-12 text-cream">
          <Link to="/" className="font-display text-3xl text-gold">
            Mangalam <span className="font-tamil text-base text-cream/80">மங்களம்</span>
          </Link>
          <div>
            <p className="font-display text-4xl leading-tight">Plan every Tamil celebration in one place.</p>
            <p className="mt-4 max-w-md text-cream/85">
              Venues, services, invitations, guests and gifts, from the first quote to the final account.
            </p>
          </div>
          <p className="text-xs text-cream/70">Demo project. Vendors and prices are sample data.</p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-cream px-4 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 block font-display text-2xl text-maroon lg:hidden">
            Mangalam
          </Link>
          <h1 className="font-display text-3xl text-maroon">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-stone-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <p className="mt-6 text-center text-sm text-stone-600">{footer}</p>}
        </div>
      </div>
    </div>
  )
}