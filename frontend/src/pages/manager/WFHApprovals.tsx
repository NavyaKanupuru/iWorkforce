
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'

import {
  getAllWFHRequests,
  reviewWFHRequest,
  type WFHRequest,
} from '../../services/wfhServices'

import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

type EmployeeWithManager = Employee & {
  reporting_manager_id?: number | null
}

type TabType = 'all' | 'pending' | 'approved' | 'rejected' | 'expired'

const WFHApprovals = () => {
  const { user } = useAuth()

  const [requests, setRequests] = useState<WFHRequest[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [activeTab, setActiveTab] = useState<TabType>('pending')
  const [comments, setComments] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [reviewingId, setReviewingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      if (!user?.employee_id) {
        setError('Unable to identify the logged-in manager.')
        return
      }

      const [requestData, employeeData] = await Promise.all([
        getAllWFHRequests(),
        getAllEmployees(),
      ])

      // Get only employees reporting to the logged-in manager.
      // Exclude the manager's own employee record.
      const teamEmployees = (employeeData as EmployeeWithManager[]).filter(
        employee =>
          employee.reporting_manager_id === user.employee_id &&
          employee.employee_id !== user.employee_id
      )

      const teamEmployeeIds = new Set(
        teamEmployees.map(employee => employee.employee_id)
      )

      // Show only WFH requests submitted by assigned team members.
      const teamRequests = requestData.filter(request =>
        teamEmployeeIds.has(request.employee_id)
      )

      setEmployees(teamEmployees)
      setRequests(teamRequests)

    } catch (err: any) {
      console.error('Error loading WFH requests:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to load WFH requests. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [user?.employee_id])

  const employeeMap = useMemo(() => {
    return new Map(
      employees.map(employee => [employee.employee_id, employee])
    )
  }, [employees])

  const pendingCount = requests.filter(
    request => request.status === 'pending'
  ).length

  const approvedCount = requests.filter(
    request => request.status === 'approved'
  ).length

  const rejectedCount = requests.filter(
    request => request.status === 'rejected'
  ).length

  const expiredCount = requests.filter(
    request => request.status === 'expired'
  ).length

  const filteredRequests = requests.filter(request => {
    if (activeTab === 'all') return true
    return request.status === activeTab
  })

  const handleReview = async (
    requestId: number,
    status: 'approved' | 'rejected'
  ) => {
    const selectedRequest = requests.find(
      request => request.wfh_request_id === requestId
    )

    // Prevent reviewing expired requests.
    if (!selectedRequest || selectedRequest.status !== 'pending') {
      setError('This WFH request is no longer available for review.')
      return
    }

    try {
      setReviewingId(requestId)
      setError('')
      setSuccess('')

      await reviewWFHRequest(
        requestId,
        status,
        comments[requestId]?.trim() || undefined
      )

      setSuccess(
        status === 'approved'
          ? 'WFH request approved successfully.'
          : 'WFH request rejected successfully.'
      )

      setComments(previous => {
        const updated = { ...previous }
        delete updated[requestId]
        return updated
      })

      await fetchData()

    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to review this WFH request.'
      )
    } finally {
      setReviewingId(null)
    }
  }

  const formatDate = (value: string) => {
    if (!value) return '—'

    return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    )
  }

  const getStatusLabel = (status: string) => {
    if (status === 'expired') return 'Expired – Not Reviewed'
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-100 text-amber-700'

      case 'approved':
        return 'bg-green-100 text-green-700'

      case 'rejected':
        return 'bg-red-100 text-red-700'

      case 'expired':
        return 'bg-slate-200 text-slate-700'

      default:
        return 'bg-slate-100 text-slate-600'
    }
  }

  const tabs: { label: string; value: TabType; count: number }[] = [
    { label: 'All Requests', value: 'all', count: requests.length },
    { label: 'Pending', value: 'pending', count: pendingCount },
    { label: 'Approved', value: 'approved', count: approvedCount },
    { label: 'Rejected', value: 'rejected', count: rejectedCount },
    { label: 'Expired', value: 'expired', count: expiredCount },
  ]

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            WFH Approvals
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review and manage WFH requests from your team members.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {/* Messages */}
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

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Requests</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-800">
            {requests.length}
          </h2>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-700">Pending</p>
          <h2 className="mt-2 text-3xl font-bold text-amber-800">
            {pendingCount}
          </h2>
        </div>

        <div className="rounded-xl border border-green-200 bg-green-50 p-5">
          <p className="text-sm text-green-700">Approved</p>
          <h2 className="mt-2 text-3xl font-bold text-green-800">
            {approvedCount}
          </h2>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-700">Rejected</p>
          <h2 className="mt-2 text-3xl font-bold text-red-800">
            {rejectedCount}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-100 p-5">
          <p className="text-sm text-slate-600">Expired</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-700">
            {expiredCount}
          </h2>
        </div>

      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        {tabs.map(tab => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`rounded-t-lg px-4 py-3 text-sm font-medium ${
              activeTab === tab.value
                ? 'border-b-2 border-blue-700 text-blue-700'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Requests */}
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
            Loading WFH requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="font-semibold text-slate-700">
              No WFH requests found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              There are no requests in this category.
            </p>
          </div>
        ) : (
          filteredRequests.map(request => {
            const employee = employeeMap.get(request.employee_id)
            const isPending = request.status === 'pending'
            const isExpired = request.status === 'expired'

            return (
              <div
                key={request.wfh_request_id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      {employee?.full_name || `Employee #${request.employee_id}`}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {employee?.employee_code || 'Employee code unavailable'}
                      {employee?.designation
                        ? ` • ${employee.designation}`
                        : ''}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(request.status)}`}
                  >
                    {getStatusLabel(request.status)}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-400">
                      Start Date
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {formatDate(request.start_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase text-slate-400">
                      End Date
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-700">
                      {formatDate(request.end_date)}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-medium uppercase text-slate-400">
                    Reason
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {request.reason || 'No reason provided'}
                  </p>
                </div>

                {request.comments && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-medium text-slate-500">
                      Review Comments
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {request.comments}
                    </p>
                  </div>
                )}

                {/* Expired request information */}
                {isExpired && (
                  <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-sm font-medium text-slate-700">
                      Expired – Not Reviewed
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      This request was not reviewed before the requested start
                      date. Manager approval is no longer available.
                    </p>
                  </div>
                )}

                {/* Manager review actions - pending only */}
                {isPending && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Manager Comments (Optional)
                    </label>

                    <textarea
                      rows={2}
                      value={comments[request.wfh_request_id] || ''}
                      onChange={event =>
                        setComments(previous => ({
                          ...previous,
                          [request.wfh_request_id]: event.target.value,
                        }))
                      }
                      placeholder="Add comments..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />

                    <div className="mt-3 flex flex-wrap justify-end gap-3">
                      <button
                        onClick={() =>
                          handleReview(request.wfh_request_id, 'rejected')
                        }
                        disabled={reviewingId !== null}
                        className="rounded-lg border border-red-300 px-5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {reviewingId === request.wfh_request_id &&
                        !success.includes('approved')
                          ? 'Processing...'
                          : 'Reject'}
                      </button>

                      <button
                        onClick={() =>
                          handleReview(request.wfh_request_id, 'approved')
                        }
                        disabled={reviewingId !== null}
                        className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        {reviewingId === request.wfh_request_id &&
                        success.includes('approved')
                          ? 'Processing...'
                          : 'Approve'}
                      </button>
                    </div>
                  </div>
                )}

                {!isPending && !isExpired && request.reviewed_at && (
                  <p className="mt-4 text-xs text-slate-400">
                    Reviewed on:{' '}
                    {new Date(request.reviewed_at).toLocaleString('en-IN')}
                  </p>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default WFHApprovals