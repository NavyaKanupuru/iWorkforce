
import { useEffect, useMemo, useState } from 'react'
import {
    CheckCircle,
    XCircle,
    Clock,
    CalendarDays,
    RefreshCw,
    MessageSquare,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'
import api from '../../services/api'

import {
    getAllLeaveRequests,
    managerReviewLeaveRequest,
    type LeaveRequest,
    type LeaveReviewStatus,
} from '../../services/leaveService'

interface Employee {
    employee_id: number
    full_name: string
    reporting_manager_id: number | null
}

type TabStatus = 'all' | 'pending' | 'approved' | 'rejected' | 'expired'

function LeaveApprovals() {
    const { user } = useAuth()

    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
    const [employees, setEmployees] = useState<Employee[]>([])
    const [comments, setComments] = useState<Record<number, string>>({})
    const [activeTab, setActiveTab] = useState<TabStatus>('pending')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [processingId, setProcessingId] = useState<number | null>(null)

    const loadData = async () => {
        try {
            setLoading(true)
            setError('')

            if (!user?.employee_id) {
                setError('Unable to identify the logged-in manager.')
                return
            }

            const [leaveData, employeeResponse] = await Promise.all([
                getAllLeaveRequests(),
                api.get<Employee[]>('/employees/'),
            ])

            const teamEmployees = employeeResponse.data.filter(
                (employee) =>
                    employee.reporting_manager_id === user.employee_id &&
                    employee.employee_id !== user.employee_id
            )

            const teamEmployeeIds = new Set(
                teamEmployees.map((employee) => employee.employee_id)
            )

            // Only show requests belonging to this manager's team.
            const managerTeamRequests = leaveData.filter((leave) =>
                teamEmployeeIds.has(leave.employee_id)
            )

            setEmployees(teamEmployees)
            setLeaveRequests(managerTeamRequests)

        } catch (err) {
            console.error('Error loading leave requests:', err)
            setError('Unable to load leave requests. Please try again.')

        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadData()
    }, [user?.employee_id])

    const employeeNames = useMemo(() => {
        return new Map(
            employees.map((employee) => [
                employee.employee_id,
                employee.full_name,
            ])
        )
    }, [employees])

    // --------------------------------------------------
    // Request filtering and counts
    // --------------------------------------------------

    const pendingRequests = leaveRequests.filter(
        (leave) =>
            leave.status === 'pending' &&
            leave.manager_status === null
    )

    const approvedRequests = leaveRequests.filter(
        (leave) => leave.manager_status === 'approved'
    )

    const rejectedRequests = leaveRequests.filter(
        (leave) => leave.manager_status === 'rejected'
    )

    const expiredRequests = leaveRequests.filter(
        (leave) => leave.status === 'expired'
    )

    const pendingCount = pendingRequests.length
    const approvedCount = approvedRequests.length
    const rejectedCount = rejectedRequests.length
    const expiredCount = expiredRequests.length

    const filteredRequests = leaveRequests.filter((leave) => {

        if (activeTab === 'all') return true

        if (activeTab === 'pending') {
            return (
                leave.status === 'pending' &&
                leave.manager_status === null
            )
        }

        if (activeTab === 'approved') {
            return leave.manager_status === 'approved'
        }

        if (activeTab === 'rejected') {
            return leave.manager_status === 'rejected'
        }

        if (activeTab === 'expired') {
            return leave.status === 'expired'
        }

        return true
    })

    // --------------------------------------------------
    // Manager review
    // --------------------------------------------------

    const handleReview = async (
        leaveRequestId: number,
        status: LeaveReviewStatus
    ) => {
        try {
            setProcessingId(leaveRequestId)
            setError('')

            const updatedRequest = await managerReviewLeaveRequest(
                leaveRequestId,
                status,
                comments[leaveRequestId] || undefined
            )

            setLeaveRequests((previousRequests) =>
                previousRequests.map((leave) =>
                    leave.leave_request_id === leaveRequestId
                        ? updatedRequest
                        : leave
                )
            )

            setComments((previousComments) => {
                const updatedComments = { ...previousComments }
                delete updatedComments[leaveRequestId]
                return updatedComments
            })

        } catch (err) {
            console.error('Error reviewing leave request:', err)

            setError(
                'Unable to update this leave request. Please refresh and try again.'
            )

            // Reload in case the request expired or was reviewed elsewhere.
            await loadData()

        } finally {
            setProcessingId(null)
        }
    }

    // --------------------------------------------------
    // Date formatting
    // --------------------------------------------------

    const formatDate = (date: string) => {
        if (!date) return '—'

        return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    // --------------------------------------------------
    // Status styling
    // --------------------------------------------------

    const getStatusStyle = (status: string | null) => {

        switch (status?.toLowerCase()) {

            case 'approved':
                return 'bg-green-50 text-green-700'

            case 'rejected':
                return 'bg-red-50 text-red-700'

            case 'expired':
                return 'bg-slate-100 text-slate-600'

            default:
                return 'bg-amber-50 text-amber-700'
        }
    }

    // --------------------------------------------------
    // Manager status label
    // --------------------------------------------------

    const getManagerStatusLabel = (leave: LeaveRequest) => {

        if (leave.status === 'expired') {
            return 'Expired – Not Reviewed'
        }

        if (leave.manager_status === 'approved') {
            return 'Approved by Manager'
        }

        if (leave.manager_status === 'rejected') {
            return 'Rejected by Manager'
        }

        return 'Pending Manager Review'
    }

    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* Page Heading */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Leave Approvals
                        </h1>

                        <p className="mt-1 text-sm text-slate-500">
                            Review leave requests from your team before they move to HR.
                        </p>
                    </div>

                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {/* Summary Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                    {/* Pending */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Pending Manager Review
                                </p>

                                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                                    {pendingCount}
                                </h2>
                            </div>

                            <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
                                <Clock size={24} />
                            </div>
                        </div>
                    </div>

                    {/* Approved */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Manager Approved
                                </p>

                                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                                    {approvedCount}
                                </h2>
                            </div>

                            <div className="rounded-lg bg-green-50 p-3 text-green-600">
                                <CheckCircle size={24} />
                            </div>
                        </div>
                    </div>

                    {/* Rejected */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Manager Rejected
                                </p>

                                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                                    {rejectedCount}
                                </h2>
                            </div>

                            <div className="rounded-lg bg-red-50 p-3 text-red-600">
                                <XCircle size={24} />
                            </div>
                        </div>
                    </div>

                </div>

                {/* Request List */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                    <div className="border-b border-slate-200 p-5">
                        <h2 className="text-lg font-semibold text-slate-800">
                            Employee Leave Requests
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Your decision will be forwarded to HR for final review.
                        </p>
                    </div>

                    {/* Tabs */}
                    <div className="flex flex-wrap gap-2 border-b border-slate-200 px-5 py-4">

                        {([
                            ['pending', `Pending (${pendingCount})`],
                            ['approved', `Approved (${approvedCount})`],
                            ['rejected', `Rejected (${rejectedCount})`],
                            ['expired', `Expired (${expiredCount})`],
                            ['all', 'All Requests'],
                        ] as [TabStatus, string][]).map(([tab, label]) => (

                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                                    activeTab === tab
                                        ? 'bg-blue-900 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {label}
                            </button>

                        ))}

                    </div>

                    {/* Loading and Request List */}
                    {loading ? (

                        <div className="p-12 text-center text-slate-500">
                            Loading leave requests...
                        </div>

                    ) : filteredRequests.length === 0 ? (

                        <div className="p-12 text-center">

                            <CalendarDays
                                size={36}
                                className="mx-auto mb-3 text-slate-300"
                            />

                            <p className="font-medium text-slate-700">
                                No leave requests found
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                                There are no requests in this category.
                            </p>

                        </div>

                    ) : (

                        <div className="divide-y divide-slate-100">

                            {filteredRequests.map((leave) => (

                                <div
                                    key={leave.leave_request_id}
                                    className="p-5 transition hover:bg-slate-50/70"
                                >

                                    <div className="flex flex-col justify-between gap-4 lg:flex-row">

                                        {/* Employee Details */}
                                        <div className="space-y-3">

                                            <div>
                                                <h3 className="font-semibold text-slate-800">
                                                    {employeeNames.get(leave.employee_id) ||
                                                        `Employee #${leave.employee_id}`}
                                                </h3>

                                                <p className="text-xs text-slate-400">
                                                    Request ID: #{leave.leave_request_id}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">

                                                <div>
                                                    <p className="text-xs text-slate-400">
                                                        Leave Type ID
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-700">
                                                        #{leave.leave_type_id}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">
                                                        Leave Duration
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-700">
                                                        {leave.total_days} day(s)
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">
                                                        Manager Review
                                                    </p>

                                                    <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                                                        leave.status === 'expired'
                                                            ? 'expired'
                                                            : leave.manager_status
                                                    )}`}>
                                                        {getManagerStatusLabel(leave)}
                                                    </span>
                                                </div>

                                            </div>

                                            <div className="text-sm">
                                                <p className="text-xs text-slate-400">
                                                    Leave Dates
                                                </p>

                                                <p className="mt-1 font-medium text-slate-700">
                                                    {formatDate(leave.start_date)}
                                                    {' — '}
                                                    {formatDate(leave.end_date)}
                                                </p>
                                            </div>

                                            <div className="text-sm">
                                                <p className="text-xs text-slate-400">
                                                    Reason
                                                </p>

                                                <p className="mt-1 text-slate-600">
                                                    {leave.reason || 'No reason provided'}
                                                </p>
                                            </div>

                                            {leave.manager_comments && (
                                                <div className="text-sm">
                                                    <p className="text-xs text-slate-400">
                                                        Manager Comments
                                                    </p>

                                                    <p className="mt-1 text-slate-600">
                                                        {leave.manager_comments}
                                                    </p>
                                                </div>
                                            )}

                                            {leave.hr_status && (
                                                <div className="text-sm">
                                                    <p className="text-xs text-slate-400">
                                                        HR Final Decision
                                                    </p>

                                                    <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(leave.hr_status)}`}>
                                                        {leave.hr_status}
                                                    </span>
                                                </div>
                                            )}

                                        </div>

                                        {/* Review Actions */}
                                        {leave.status === 'pending' &&
                                            leave.manager_status === null && (

                                                <div className="w-full space-y-3 lg:max-w-sm">

                                                    <div>
                                                        <label
                                                            htmlFor={`comment-${leave.leave_request_id}`}
                                                            className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-600"
                                                        >
                                                            <MessageSquare size={15} />
                                                            Manager Comments
                                                        </label>

                                                        <textarea
                                                            id={`comment-${leave.leave_request_id}`}
                                                            rows={2}
                                                            value={comments[leave.leave_request_id] || ''}
                                                            onChange={(event) =>
                                                                setComments((previous) => ({
                                                                    ...previous,
                                                                    [leave.leave_request_id]: event.target.value,
                                                                }))
                                                            }
                                                            placeholder="Add an optional comment..."
                                                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-100"
                                                        />
                                                    </div>

                                                    <div className="flex flex-wrap gap-2">

                                                        <button
                                                            onClick={() =>
                                                                handleReview(
                                                                    leave.leave_request_id,
                                                                    'approved'
                                                                )
                                                            }
                                                            disabled={processingId !== null}
                                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            <CheckCircle size={16} />

                                                            {processingId === leave.leave_request_id
                                                                ? 'Processing...'
                                                                : 'Approve'}
                                                        </button>

                                                        <button
                                                            onClick={() =>
                                                                handleReview(
                                                                    leave.leave_request_id,
                                                                    'rejected'
                                                                )
                                                            }
                                                            disabled={processingId !== null}
                                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            <XCircle size={16} />
                                                            Reject
                                                        </button>

                                                    </div>

                                                </div>
                                            )}

                                        {/* Already reviewed */}
                                        {leave.status === 'pending' &&
                                            leave.manager_status !== null && (

                                                <div className="w-full lg:max-w-sm">
                                                    <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">

                                                        <p className="text-sm font-semibold text-blue-900">
                                                            Manager review submitted
                                                        </p>

                                                        <p className="mt-1 text-sm text-blue-700">
                                                            This request has been forwarded to HR for the final decision.
                                                        </p>

                                                    </div>
                                                </div>
                                            )}

                                        {/* Expired request */}
                                        {leave.status === 'expired' && (

                                            <div className="w-full lg:max-w-sm">
                                                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">

                                                    <p className="text-sm font-semibold text-slate-700">
                                                        Expired – Not Reviewed
                                                    </p>

                                                    <p className="mt-1 text-sm text-slate-500">
                                                        This request was not reviewed before the requested start date.
                                                        Manager approval is no longer available.
                                                    </p>

                                                </div>
                                            </div>
                                        )}

                                    </div>
                                </div>

                            ))}

                        </div>
                    )}

                </div>
            </div>
        </div>
    )
}

export default LeaveApprovals
