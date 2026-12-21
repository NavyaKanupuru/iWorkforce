import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  House,
  Lock,
  Mail,
} from 'lucide-react'

function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
        const loggedInUser = await login({ email, password })

        navigate(`/${loggedInUser.role.toLowerCase()}`)
    } catch {
        setError('Invalid email or password.')
    } finally {
        setLoading(false)
    }
}

  const features = [
    { icon: Clock, label: 'attendance' },
    { icon: CalendarDays, label: 'Leave' },
    { icon: House, label: 'Work From Home' },
    { icon: Coffee, label: 'Comp Off' },
  ]

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">

      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#15396B] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <Logo light />
          <span className="text-2xl font-semibold tracking-tight">
            iWorkforce.
          </span>
        </div>

        <div className="max-w-md">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Employee attendance &amp; Leave Management System
          </h2>

          <div className="mt-10 flex flex-wrap gap-3">
            {features.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-blue-100"
              >
                <Icon size={16} />
                {label}
              </span>
            ))}
          </div>
        </div>

        <p className="text-xs text-blue-200/80">
          © 2026 iWorkforce. All rights reserved.
        </p>

        {/* Subtle background shapes */}
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -right-8 top-24 h-40 w-40 rounded-full bg-white/5" />
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="mb-10 flex items-center justify-center gap-3 lg:hidden">
            <Logo />
            <span className="text-2xl font-semibold tracking-tight text-slate-900">
              iWorkforce.
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <h1 className="text-[28px] font-semibold tracking-tight text-slate-900">
              Welcome Back
            </h1>

            <p className="mt-1.5 text-[15px] text-slate-500">
              Please sign in to continue.
            </p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your email"
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Password
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-11 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#15396B] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#102e57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15396B]/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>

            </form>
          </div>

          <p className="mt-8 text-center text-xs text-slate-400 lg:hidden">
            © 2026 iWorkforce. All rights reserved.
          </p>

        </div>
      </main>
    </div>
  )
}

const Logo = ({ light = false }: { light?: boolean }) => (
  <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
    <rect x="3" y="14" width="7" height="17" rx="2" fill={light ? '#ffffff' : '#15396B'} />
    <rect x="13.5" y="3" width="7" height="28" rx="2" fill={light ? '#93c5fd' : '#2563eb'} />
    <rect x="24" y="9" width="7" height="22" rx="2" fill={light ? '#ffffff' : '#15396B'} />
  </svg>
)

export default Login