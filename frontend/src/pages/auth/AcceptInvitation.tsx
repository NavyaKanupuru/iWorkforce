
import { useState } from 'react'
import { LockKeyhole, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import api from '../../services/api'

function AcceptInvitation() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (!token) {
      setError('Invalid invitation link. Invitation token is missing.')
      return
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)

      await api.post('/employees/invitation/accept', {
        token,
        password,
        confirm_password: confirmPassword,
      })

      setSuccess(true)
      setPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to complete registration. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8">

        <div className="flex justify-center mb-5">
          <div className="bg-blue-100 p-4 rounded-xl">
            <LockKeyhole className="w-8 h-8 text-blue-700" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-800 text-center">
          Complete Your Registration
        </h1>

        <p className="text-sm text-slate-500 text-center mt-2 mb-7">
          Create your password to activate your iWorkforce account.
        </p>

        {success ? (
          <div className="text-center">
            <CheckCircle2 className="w-14 h-14 text-green-600 mx-auto mb-4" />

            <h2 className="text-xl font-semibold text-slate-800">
              Account Created Successfully!
            </h2>

            <p className="text-sm text-slate-600 mt-2">
              Your employee account is now active. You can log in using
              your registered email and new password.
            </p>

            <p className="text-sm text-blue-700 mt-5">
              Please go to the iWorkforce login page.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                New Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 pr-12 outline-none focus:ring-2 focus:ring-blue-600"
                  required
                  minLength={8}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-slate-500"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Confirm Password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 pr-12 outline-none focus:ring-2 focus:ring-blue-600"
                  required
                  minLength={8}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-3 top-3.5 text-slate-500"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold rounded-lg py-3 transition"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

          </form>
        )}

        <p className="text-xs text-slate-400 text-center mt-7">
          © iWorkforce. All rights reserved.
        </p>

      </div>
    </div>
  )
}

export default AcceptInvitation