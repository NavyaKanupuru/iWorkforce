import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, RefreshCw, Send, Coffee, X } from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  createCompOffRequest,
  getEmployeeCompOffRequests,
  getEmployeeCompOffBalance,
  type CompOffRequest,
  type CompOffBalance,
} from '../../services/compOffService'

export default function EmployeeCompOff() {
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

  // Load Comp Off requests and balance
  const loadData = async () => {
    if (!user) return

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
        'Unable to load Comp Off information.'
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

    if (!selectedDate) {
      setError('Please select a worked date.')
      return
    }

    if (selectedDate >= new Date().toLocaleDateString('en-CA')) {
      setError('Worked date must be in the past.')
      return
    }

    const selected = new Date(`${selectedDate}T00:00:00`)

    if (selected.getDay() !== 0 && selected.getDay() !== 6) {
      setError('Comp Off can only be requested for eligible weekend dates.')
      return
    }

    if (workedDates.includes(selectedDate)) {
      setError('This worked date has already been added.')
      return
    }

    const existingRequest = requests.find(
      (request) =>
        request.worked_date === selectedDate &&
        ['pending', 'approved'].includes(request.status.toLowerCase())
    )

    if (existingRequest) {
      setError('A pending or approved request already exists for this date.')
      return
    }

    setWorkedDates((previous) => [...previous, selectedDate].sort())
    setSelectedDate('')
  }

  // Remove a selected date
  const handleRemoveDate = (date: string) => {
    setWorkedDates((previous) =>
      previous.filter((item) => item !== date)
    )
  }

  // Submit Comp Off request
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess('')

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
        `${workedDates.length} Comp Off worked date(s) submitted successfully.`
      )

      setWorkedDates([])
      setSelectedDate('')
      setReason('')

      await loadData()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to submit Comp Off request.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Status colors
  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return 'bg-green-100 text-green-700'
      case 'rejected':
        return 'bg-red-100 text-red-700'
      case 'cancelled':
        return 'bg-slate-100 text-slate-600'
      default:
        return 'bg-amber-100 text-amber-700'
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

  const availableDays = balance
    ? Number(balance.granted_days) - Number(balance.used_days)
    : 0

  const pendingCount = requests.filter(
    (request) => request.status.toLowerCase() === 'pending'
  ).length

  const approvedCount = requests.filter(
    (request) => request.status.toLowerCase() === 'approved'
  ).length

  const rejectedCount = requests.filter(
    (request) => request.status.toLowerCase() === 'rejected'
  ).length

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-slate-500">
          Loading Comp Off information...
        </p>
      </div>
    )
  }

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Comp Off
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Recognise additional work and manage a separate time-off balance.
          </p>
        </div>

        <button
          onClick={() => void loadData()}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Balance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Credited</p>
            <Coffee size={22} className="text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-slate-800">
            {balance ? balance.granted_days : '—'}
            <span className="ml-2 text-sm font-normal text-slate-500">
              days
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Comp Off Used</p>
            <Coffee size={22} className="text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-slate-800">
            {balance ? balance.used_days : '—'}
            <span className="ml-2 text-sm font-normal text-slate-500">
              days
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Remaining Balance</p>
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

      {/* Apply Comp Off Form */}
      <div className="rounded-xl border border-slate-200 bg-white">

        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-800">
            Request Comp Off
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
                max={new Date().toLocaleDateString('en-CA')}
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

          {/* Selected Dates */}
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
                Potential Comp Off credit: {workedDates.length} day(s)
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Credit is added only after each worked date is approved.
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

      {/* Requests History */}
      <div className="rounded-xl border border-slate-200 bg-white">

        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-800">
            Requests, Allocations & Usage
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your requests and their current status.
          </p>
        </div>

        {requests.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarDays
              size={36}
              className="mx-auto mb-3 text-slate-400"
            />
            <h3 className="font-semibold text-slate-700">
              No Comp Off requests yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Your submitted requests will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">
                    Worked Date
                  </th>
                  <th className="px-5 py-4 font-medium">Reason</th>
                  <th className="px-5 py-4 font-medium">Submitted</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Days</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {requests.map((request) => (
                  <tr key={request.comp_off_request_id}>
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {formatDate(request.worked_date)}
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      <p>{request.reason || '—'}</p>
                      {request.comments && (
                        <p className="mt-1 text-xs text-slate-500">
                          Comment: {request.comments}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {request.created_at
                        ? formatDate(request.created_at.slice(0, 10))
                        : '—'}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(request.status)}`}
                      >
                        {request.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {request.requested_days}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Information */}
      <div className="flex flex-wrap gap-4 text-sm font-medium">
        <span className="text-amber-600">
          Pending: {pendingCount}
        </span>

        <span className="text-green-600">
          Approved: {approvedCount}
        </span>

        <span className="text-red-600">
          Rejected: {rejectedCount}
        </span>
      </div>

    </div>
  )
}
