
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  createWFHRequest,
  getEmployeeWFHRequests,
} from '../../services/wfhServices'

import type { WFHRequest } from '../../services/wfhServices'

export default function ManagerWFHRequest() {
  const { user } = useAuth()

  const [requests, setRequests] = useState<WFHRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  const today = new Date().toLocaleDateString('en-CA')

  // Load manager's own WFH requests for status cards
  const loadRequests = async () => {
    if (!user) {
      setRequests([])
      setLoading(false)
      return
    }

    try {
      setError('')

      const data = await getEmployeeWFHRequests(user.employee_id)
      setRequests(data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to load WFH request counts.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [user?.employee_id])

  // Submit WFH request
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!user) {
      setError('Unable to identify your account. Please log in again.')
      return
    }

    if (!startDate || !endDate) {
      setError('Please select both start date and end date.')
      return
    }

    if (startDate < today) {
      setError('Start date must be today or a future date.')
      return
    }

    if (endDate < startDate) {
      setError('End date cannot be before start date.')
      return
    }

    if (!reason.trim()) {
      setError('Please enter a reason for your WFH request.')
      return
    }

    try {
      setSubmitting(true)

      await createWFHRequest({
        start_date: startDate,
        end_date: endDate,
        reason: reason.trim(),
      })

      setSuccess(
        'Your WFH request has been submitted successfully.'
      )

      setStartDate('')
      setEndDate('')
      setReason('')

      // Refresh status cards after submission
      await loadRequests()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to submit WFH request.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Status counts
  const pendingCount = requests.filter(
    (request) => request.status.toLowerCase() === 'pending'
  ).length

  const approvedCount = requests.filter(
    (request) => request.status.toLowerCase() === 'approved'
  ).length

  const rejectedCount = requests.filter(
    (request) => request.status.toLowerCase() === 'rejected'
  ).length

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            My WFH Request
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Apply for work from home and track your request status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRequests()}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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

      {/* WFH Status Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {/* Pending Card */}
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Pending Requests
              </p>

              <p className="mt-2 text-3xl font-bold text-amber-600">
                {loading ? '...' : pendingCount}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-3">
              <Clock size={24} className="text-amber-600" />
            </div>
          </div>
        </div>

        {/* Approved Card */}
        <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Approved Requests
              </p>

              <p className="mt-2 text-3xl font-bold text-green-600">
                {loading ? '...' : approvedCount}
              </p>
            </div>

            <div className="rounded-xl bg-green-50 p-3">
              <CheckCircle2 size={24} className="text-green-600" />
            </div>
          </div>
        </div>

        {/* Rejected Card */}
        <div className="rounded-xl border border-red-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Rejected Requests
              </p>

              <p className="mt-2 text-3xl font-bold text-red-600">
                {loading ? '...' : rejectedCount}
              </p>
            </div>

            <div className="rounded-xl bg-red-50 p-3">
              <XCircle size={24} className="text-red-600" />
            </div>
          </div>
        </div>

      </div>

      {/* WFH Application Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">

        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-3">
            <CalendarDays
              size={22}
              className="text-blue-700"
            />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Apply for Work From Home
            </h2>

            <p className="text-sm text-slate-500">
              Enter your preferred WFH dates and reason.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Date Fields */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Start Date
              </label>

              <input
                type="date"
                required
                min={today}
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)

                  if (endDate && e.target.value > endDate) {
                    setEndDate('')
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                End Date
              </label>

              <input
                type="date"
                required
                min={startDate || today}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

          </div>

          {/* Reason Field */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Reason for WFH
            </label>

            <textarea
              required
              rows={5}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you are requesting work from home..."
              className="w-full resize-y rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Approval Information */}
          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-800">
              Approval Information
            </p>

            <p className="mt-1 text-sm text-blue-700">
              Your WFH request will be submitted for HR review.
              You can check the approval status in your WFH History.
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={16} />

              {submitting
                ? 'Submitting...'
                : 'Submit WFH Request'}
            </button>
          </div>

        </form>
      </div>

    </div>
  )
}
