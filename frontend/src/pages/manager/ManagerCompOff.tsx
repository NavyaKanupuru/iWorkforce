
import { useEffect, useState, type FormEvent } from 'react'
import {
  RefreshCw,
  Send,
  Coffee,
  X,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  createCompOffRequest,
  getEmployeeCompOffRequests,
  getEmployeeCompOffBalance,
  type CompOffRequest,
  type CompOffBalance,
} from '../../services/compOffService'

export default function ManagerCompOff() {
  const { user } = useAuth()

  const [requests, setRequests] = useState<CompOffRequest[]>([])
  const [balance, setBalance] = useState<CompOffBalance | null>(null)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [workedDates, setWorkedDates] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [reason, setReason] = useState('')

  const today = new Date().toLocaleDateString('en-CA')

  // Load manager's own Comp-Off requests and balance
  const loadData = async () => {
    if (!user) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const [requestResult, balanceResult] = await Promise.allSettled([
        getEmployeeCompOffRequests(user.employee_id),
        getEmployeeCompOffBalance(user.employee_id),
      ])

      if (requestResult.status === 'fulfilled') {
        setRequests(requestResult.value)
      } else {
        throw requestResult.reason
      }

      if (balanceResult.status === 'fulfilled') {
        setBalance(balanceResult.value)
      } else {
        setBalance(null)
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to load Comp-Off information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [user?.employee_id])

  // Add a worked date
  const handleAddDate = () => {
    setError('')
    setSuccess('')

    if (!selectedDate) {
      setError('Please select a worked date.')
      return
    }

    if (selectedDate >= today) {
      setError('Worked date must be in the past.')
      return
    }

    const selected = new Date(`${selectedDate}T00:00:00`)

    if (selected.getDay() !== 0 && selected.getDay() !== 6) {
      setError(
        'Comp-Off can only be requested for eligible weekend dates.'
      )
      return
    }

    if (workedDates.includes(selectedDate)) {
      setError('This worked date has already been added.')
      return
    }

    const existingRequest = requests.find(
      (request) =>
        request.worked_date === selectedDate &&
        ['pending', 'approved'].includes(
          request.status.toLowerCase()
        )
    )

    if (existingRequest) {
      setError(
        'A pending or approved request already exists for this date.'
      )
      return
    }

    setWorkedDates((previous) =>
      [...previous, selectedDate].sort()
    )

    setSelectedDate('')
  }

  // Remove selected date
  const handleRemoveDate = (date: string) => {
    setWorkedDates((previous) =>
      previous.filter((item) => item !== date)
    )
  }

  // Submit Comp-Off request
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!user) {
      setError('Unable to identify your account. Please log in again.')
      return
    }

    if (workedDates.length === 0) {
      setError('Please add at least one worked date.')
      return
    }

    if (!reason.trim()) {
      setError('Please enter a reason.')
      return
    }

    try {
      setSubmitting(true)

      await createCompOffRequest({
        worked_dates: workedDates,
        reason: reason.trim(),
      })

      setSuccess(
        `${workedDates.length} Comp-Off worked date(s) submitted successfully.`
      )

      setWorkedDates([])
      setSelectedDate('')
      setReason('')

      await loadData()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to submit Comp-Off request.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Format date
  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  // Balance calculations
  const availableDays = balance
    ? Number(balance.granted_days) - Number(balance.used_days)
    : 0

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-slate-500">
          Loading Comp-Off information...
        </p>
      </div>
    )
  }

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            My Comp-Off Request
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Request compensatory time off for additional weekend work.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Comp-Off Balance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {/* Total Credited */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Total Credited
            </p>

            <Coffee size={22} className="text-blue-600" />
          </div>

          <p className="mt-2 text-3xl font-semibold text-slate-800">
            {balance ? balance.granted_days : '—'}

            <span className="ml-2 text-sm font-normal text-slate-500">
              days
            </span>
          </p>
        </div>

        {/* Used */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Comp-Off Used
            </p>

            <Coffee size={22} className="text-amber-600" />
          </div>

          <p className="mt-2 text-3xl font-semibold text-slate-800">
            {balance ? balance.used_days : '—'}

            <span className="ml-2 text-sm font-normal text-slate-500">
              days
            </span>
          </p>
        </div>

        {/* Remaining */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Remaining Balance
            </p>

            <Coffee size={22} className="text-green-600" />
          </div>

          <p className="mt-2 text-3xl font-semibold text-slate-800">
            {balance ? availableDays : '—'}

            <span className="ml-2 text-sm font-normal text-slate-500">
              days
            </span>
          </p>
        </div>

      </div>


      {/* Apply Comp-Off Form */}
      <div className="rounded-xl border border-slate-200 bg-white">

        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-800">
            Request Comp-Off
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Submit one or multiple dates when you worked on weekends.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">

          {/* Worked Date Selection */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Date You Worked *
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="date"
                max={today}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#15396B]"
              />

              <button
                type="button"
                onClick={handleAddDate}
                className="rounded-lg bg-[#15396B] px-5 py-3 text-sm font-medium text-white hover:bg-[#102e57]"
              >
                Add Date
              </button>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Select a past Saturday or Sunday and add each worked date.
            </p>
          </div>

          {/* Selected Worked Dates */}
          {workedDates.length > 0 && (
            <div className="rounded-lg border border-slate-200 p-4">

              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">
                  Selected Worked Dates
                </p>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {workedDates.length} date(s)
                </span>
              </div>

              <div className="space-y-2">
                {workedDates.map((date) => (
                  <div
                    key={date}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <span className="text-sm text-slate-700">
                      {formatDate(date)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveDate(date)}
                      className="rounded-md p-1 text-red-500 hover:bg-red-50"
                      aria-label={`Remove ${date}`}
                    >
                      <X size={17} />
                    </button>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-sm font-medium text-slate-700">
                Potential Comp-Off credit: {workedDates.length} day(s)
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Credit is added only after the worked dates are approved.
              </p>
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Reason *
            </label>

            <textarea
              required
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you worked on the selected weekend..."
              className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#15396B]"
            />
          </div>

          {/* Approval Information */}
          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-800">
              Approval Information
            </p>

            <p className="mt-1 text-sm text-blue-700">
              Your Comp-Off request will be submitted for HR review.
              Approved worked dates will be credited to your Comp-Off balance.
            </p>
          </div>

          {/* Submit */}
          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={submitting || workedDates.length === 0}
              className="flex items-center gap-2 rounded-lg bg-[#15396B] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#102e57] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={16} />

              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>

        </form>
      </div>

    </div>
  )
}