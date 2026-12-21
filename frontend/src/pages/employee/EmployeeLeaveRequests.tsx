
import { Fragment, useEffect, useState } from 'react'
import {
  CalendarDays,
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  XCircle,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  getEmployeeLeaveRequests,
  cancelLeaveRequest,
  getAllLeaveTypes,
  type LeaveRequest,
  type LeaveType,
} from '../../services/leaveService'

export default function EmployeeLeaveRequests() {
  const { user } = useAuth()

  const [requests, setRequests] = useState<LeaveRequest[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const loadRequests = async () => {
    if (!user) return

    try {
      setLoading(true)
      setError('')

      const [requestData, typeData] = await Promise.all([
        getEmployeeLeaveRequests(user.employee_id),
        getAllLeaveTypes(),
      ])

      setRequests(requestData)
      setLeaveTypes(typeData)
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to load leave requests.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [user?.employee_id])

  const handleCancel = async (requestId: number) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this leave request?'
    )

    if (!confirmed) return

    try {
      setCancellingId(requestId)
      setError('')
      setSuccess('')

      await cancelLeaveRequest(requestId)

      setSuccess('Leave request cancelled successfully.')
      setExpandedId(null)
      await loadRequests()
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to cancel leave request.'
      )
    } finally {
      setCancellingId(null)
    }
  }

  const getLeaveName = (leaveTypeId: number) =>
    leaveTypes.find(
      (type) => type.leave_type_id === leaveTypeId
    )?.leave_name || 'Leave'

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return 'bg-green-50 text-green-700'
      case 'rejected':
        return 'bg-red-50 text-red-700'
      case 'cancelled':
        return 'bg-slate-100 text-slate-600'
      default:
        return 'bg-amber-50 text-amber-700'
    }
  }

  const formatDate = (date: string) =>
    new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    )

  const filteredRequests = requests.filter((request) => {
    const matchesStatus =
      filter === 'all' || request.status.toLowerCase() === filter

    const leaveName = getLeaveName(request.leave_type_id)

    const searchText = [
      leaveName,
      request.reason || '',
      request.status,
      String(request.leave_request_id),
    ]
      .join(' ')
      .toLowerCase()

    const matchesSearch = searchText.includes(search.toLowerCase())

    return matchesStatus && matchesSearch
  })

  return (
    <div className="w-full min-w-0 space-y-7">

      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">
            My Leave Requests
          </h1>

          <p className="mt-1.5 text-[15px] text-slate-500">
            Review leave plans, track decisions and keep everyone in sync.
          </p>
        </div>

        <a
          href="/employee/apply-leave"
          className="inline-flex items-center gap-2 rounded-lg bg-[#173B70] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#102F5B]"
        >
          <Plus size={18} />
          Apply Leave
        </a>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Leave Requests Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        {/* Section Header */}
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Leave requests
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your requests and their current status
          </p>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="flex flex-1 flex-wrap items-center gap-3">

            {/* Search */}
            <div className="relative w-full max-w-md">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search requests or employees..."
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="h-11 min-w-40 appearance-none rounded-lg border border-slate-200 bg-white px-4 pr-10 text-sm text-slate-700 outline-none focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
            </div>
          </div>

          <p className="text-sm text-slate-500">
            {filteredRequests.length} requests
          </p>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex min-h-60 items-center justify-center">
            <p className="text-sm text-slate-500">
              Loading leave requests...
            </p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <CalendarDays size={38} className="mb-3 text-slate-400" />

            <h3 className="font-semibold text-slate-700">
              No leave requests found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Leave details
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Reason
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Leave period
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Status
                  </th>

                  <th className="px-5 py-4 text-right text-xs font-semibold text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((request) => {
                  const isExpanded =
                    expandedId === request.leave_request_id

                  const isApproved =
                    request.status.toLowerCase() === 'approved'

                  return (
                    <Fragment key={request.leave_request_id}>
                      <tr className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-slate-800">
                            {getLeaveName(request.leave_type_id)}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {formatDate(request.start_date)}
                            {' – '}
                            {formatDate(request.end_date)}
                            {' · '}
                            {request.total_days} days
                          </p>
                        </td>

                        <td className="max-w-xs px-5 py-4">
                          <p className="text-sm text-slate-700">
                            {request.reason || '—'}
                          </p>

                          {request.comments && (
                            <p className="mt-1 truncate text-xs text-slate-500">
                              Comment: {request.comments}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm text-slate-700">
                            {formatDate(request.start_date)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${getStatusStyle(request.status)}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {request.status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() =>
                              setExpandedId(
                                isExpanded
                                  ? null
                                  : request.leave_request_id
                              )
                            }
                            className="inline-flex items-center gap-1 text-sm font-medium text-[#173B70] transition hover:underline"
                          >
                            Details
                            <ChevronRight
                              size={15}
                              className={`transition-transform ${
                                isExpanded ? 'rotate-90' : ''
                              }`}
                            />
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={5}
                            className="bg-slate-50 px-6 py-5"
                          >
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

                              <div>
                                <p className="text-xs font-semibold text-slate-500">
                                  Request ID
                                </p>
                                <p className="mt-1 text-sm text-slate-800">
                                  #{request.leave_request_id}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-semibold text-slate-500">
                                  Total Days
                                </p>
                                <p className="mt-1 text-sm text-slate-800">
                                  {request.total_days} days
                                </p>
                              </div>

                              {/* Paid Days and LOP */}
                              {isApproved && (
                                <>
                                  <div>
                                    <p className="text-xs font-semibold text-slate-500">
                                      Paid Leave Days
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-green-700">
                                      {Number(request.paid_days ?? 0).toFixed(2)} days
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs font-semibold text-slate-500">
                                      LOP Days
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-red-600">
                                      {Number(request.lop_days ?? 0).toFixed(2)} days
                                    </p>
                                  </div>
                                </>
                              )}

                              {!isApproved && (
                                <div>
                                  <p className="text-xs font-semibold text-slate-500">
                                    Paid Days / LOP
                                  </p>
                                  <p className="mt-1 text-sm text-slate-500">
                                    Calculated after approval
                                  </p>
                                </div>
                              )}

                              {request.reason && (
                                <div className="sm:col-span-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    Reason
                                  </p>
                                  <p className="mt-1 text-sm text-slate-700">
                                    {request.reason}
                                  </p>
                                </div>
                              )}

                              {request.comments && (
                                <div className="sm:col-span-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    Manager / HR Comments
                                  </p>
                                  <p className="mt-1 text-sm text-slate-700">
                                    {request.comments}
                                  </p>
                                </div>
                              )}
                            </div>

                            {request.status.toLowerCase() === 'pending' && (
                              <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
                                <button
                                  onClick={() =>
                                    void handleCancel(request.leave_request_id)
                                  }
                                  disabled={
                                    cancellingId === request.leave_request_id
                                  }
                                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                >
                                  <XCircle size={16} />

                                  {cancellingId === request.leave_request_id
                                    ? 'Cancelling...'
                                    : 'Cancel Request'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {!loading && requests.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-6 py-4">
            <p className="text-xs text-slate-500">
              Only approved leave is deducted from regular leave balance.
              Pending, rejected and cancelled requests do not affect it.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
