import { useEffect, useState } from 'react'
import { CalendarDays, RefreshCw, Send } from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  createWFHRequest,
  getEmployeeWFHRequests,
} from '../../services/wfhServices'

import type { WFHRequest } from '../../services/wfhServices'

export default function EmployeeWFH() {
  const { user } = useAuth()

  const [requests, setRequests] = useState<WFHRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  const loadRequests = async () => {
    if (!user) return

    try {
      setLoading(true)
      setError('')

      const data = await getEmployeeWFHRequests(user.employee_id)
      setRequests(data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to load WFH requests.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [user?.employee_id])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess('')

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
        err.response?.data?.detail || 'Unable to submit WFH request.'
      )
    } finally {
      setSubmitting(false)
    }
  }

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

  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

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
        <p className="text-slate-500">Loading WFH requests...</p>
      </div>
    )
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Work From Home
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Apply for WFH and track your request status.
          </p>
        </div>

        <button
          onClick={() => void loadRequests()}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Pending</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Approved</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {approvedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Rejected</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {rejectedCount}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-5 text-lg font-semibold text-slate-800">
          Apply for Work From Home
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Start Date
              </label>
              <input
                type="date"
                required
                min={new Date().toLocaleDateString('en-CA')}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                End Date
              </label>
              <input
                type="date"
                required
                min={startDate || new Date().toLocaleDateString('en-CA')}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Reason for WFH
            </label>
            <textarea
              required
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you are requesting work from home..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Send size={16} />
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-slate-800">
          My WFH Requests
        </h2>

        {requests.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <CalendarDays
              size={36}
              className="mx-auto mb-3 text-slate-400"
            />
            <h3 className="font-semibold text-slate-700">
              No WFH requests yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Your submitted requests will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div
                key={request.wfh_request_id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      WFH Request #{request.wfh_request_id}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatDate(request.start_date)} – {formatDate(request.end_date)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(request.status)}`}
                  >
                    {request.status}
                  </span>
                </div>

                {request.reason && (
                  <div className="mt-4">
                    <p className="text-xs text-slate-500">Reason</p>
                    <p className="mt-1 text-sm text-slate-700">
                      {request.reason}
                    </p>
                  </div>
                )}

                {request.comments && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-600">
                      Manager / HR Comments
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {request.comments}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}