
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

  // Load manager's own WFH requests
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
        'Unable to load WFH request details.'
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

      setSuccess('Your WFH request has been submitted successfully.')

      setStartDate('')
      setEndDate('')
      setReason('')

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

  // Request counts
  const pendingCount = requests.filter(
    request => request.status?.toLowerCase() === 'pending'
  ).length

  const approvedCount = requests.filter(
    request => request.status?.toLowerCase() === 'approved'
  ).length

  const rejectedCount = requests.filter(
    request => request.status?.toLowerCase() === 'rejected'
  ).length

  return (
    <div className="space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          My WFH Request
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Apply for work from home and track your request status.
        </p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

        {/* Pending */}
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Pending
              </p>

              <h2 className="mt-2 text-3xl font-bold text-amber-600">
                {loading ? '—' : pendingCount}
              </h2>
            </div>

            <div className="rounded-xl bg-amber-50 p-3">
              <Clock className="h-6 w-6 text-amber-600" />
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Waiting for HR review
          </p>
        </div>

        {/* Approved */}
        <div className="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Approved
              </p>

              <h2 className="mt-2 text-3xl font-bold text-emerald-600">
                {loading ? '—' : approvedCount}
              </h2>
            </div>

            <div className="rounded-xl bg-emerald-50 p-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Approved by HR
          </p>
        </div>

        {/* Rejected */}
        <div className="rounded-xl border border-red-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Rejected
              </p>

              <h2 className="mt-2 text-3xl font-bold text-red-600">
                {loading ? '—' : rejectedCount}
              </h2>
            </div>

            <div className="rounded-xl bg-red-50 p-3">
              <XCircle className="h-6 w-6 text-red-600" />
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Rejected by HR
          </p>
        </div>

      </div>

      {/* Application Form */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5">
              <CalendarDays className="h-5 w-5 text-blue-700" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                Apply for Work From Home
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Enter the dates and reason for your request.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">

          {/* Start and End Date */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Start Date <span className="text-red-500">*</span>
              </label>

              <input
                type="date"
                value={startDate}
                min={today}
                onChange={e => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                End Date <span className="text-red-500">*</span>
              </label>

              <input
                type="date"
                value={endDate}
                min={startDate || today}
                onChange={e => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>

          </div>

          {/* Reason */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Reason for WFH <span className="text-red-500">*</span>
            </label>

            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              rows={4}
              placeholder="Enter the reason for requesting work from home..."
              className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              required
            />
          </div>

          {/* Approval Information */}
          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-800">
              Approval Information
            </p>

            <p className="mt-1 text-sm leading-6 text-blue-700">
              Your WFH request will be sent directly to HR for review.
              You can track the request status using the status cards above.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {success}
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit WFH Request
                </>
              )}
            </button>
          </div>

        </form>
      </div>

    </div>
  )
}