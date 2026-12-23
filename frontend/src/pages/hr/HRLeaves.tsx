
import { useEffect, useMemo, useState } from 'react'
import {
    CheckCircle,
    XCircle,
    Clock,
    CalendarDays,
    RefreshCw,
    MessageSquare,
    AlertCircle,
} from 'lucide-react'

import {
    getAllLeaveRequests,
    getAllLeaveTypes,
    hrReviewLeaveRequest,
    type LeaveRequest,
    type LeaveReviewStatus,
    type LeaveType,
} from '../../services/leaveService'

import {
    getAllEmployees,
    type Employee,
} from '../../services/employeeService'

type TabStatus = 'all' | 'pending' | 'approved' | 'rejected' | 'expired'

function HRLeaves() {
    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
    const [employees, setEmployees] = useState<Employee[]>([])
    const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
    const [comments, setComments] = useState<Record<number, string>>({})
    const [activeTab, setActiveTab] = useState<TabStatus>('pending')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [processingId, setProcessingId] = useState<number | null>(null)

    const loadData = async () => {
        try {
            setLoading(true)
            setError('')

            const [leaveData, employeeData, leaveTypeData] =
                await Promise.all([
                    getAllLeaveRequests(),
                    getAllEmployees(),
                    getAllLeaveTypes(),
                ])

            setLeaveRequests(leaveData)
            setEmployees(employeeData)
            setLeaveTypes(leaveTypeData)
        } catch (err) {
            console.error('Error loading HR leave data:', err)
            setError('Unable to load leave requests. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadData()
    }, [])

    const employeeNames = useMemo(() => {
        return new Map(
            employees.map((employee) => [
                employee.employee_id,
                employee.full_name,
            ])
        )
    }, [employees])

    const leaveTypeNames = useMemo(() => {
        return new Map(
            leaveTypes.map((type) => [
                type.leave_type_id,
                type.leave_name,
            ])
        )
    }, [leaveTypes])

    // Requests waiting for HR's final review.
    const pendingRequests = leaveRequests.filter(
        (leave) =>
            leave.status === 'pending' &&
            leave.manager_status !== null &&
            leave.hr_status === null
    )

    const approvedRequests = leaveRequests.filter(
        (leave) => leave.hr_status === 'approved'
    )

    const rejectedRequests = leaveRequests.filter(
        (leave) => leave.hr_status === 'rejected'
    )

    const expiredRequests = leaveRequests.filter(
        (leave) => leave.status === 'expired'
    )

    const pendingCount = pendingRequests.length
    const approvedCount = approvedRequests.length
    const rejectedCount = rejectedRequests.length
    const expiredCount = expiredRequests.length

    const filteredRequests = leaveRequests.filter((leave) => {
        if (activeTab === 'all') {
            return true
        }

        if (activeTab === 'pending') {
            return (
                leave.status === 'pending' &&
                leave.manager_status !== null &&
                leave.hr_status === null
            )
        }

        if (activeTab === 'approved') {
            return leave.hr_status === 'approved'
        }

        if (activeTab === 'rejected') {
            return leave.hr_status === 'rejected'
        }

        if (activeTab === 'expired') {
            return leave.status === 'expired'
        }

        return false
    })

    const handleReview = async (
        leaveRequestId: number,
        status: LeaveReviewStatus
    ) => {
        try {
            setProcessingId(leaveRequestId)
            setError('')

            const updatedRequest = await hrReviewLeaveRequest(
                leaveRequestId,
                status,
                comments[leaveRequestId] || undefined
            )

            setLeaveRequests((previous) =>
                previous.map((leave) =>
                    leave.leave_request_id === leaveRequestId
                        ? updatedRequest
                        : leave
                )
            )

            setComments((previous) => {
                const updated = { ...previous }
                delete updated[leaveRequestId]
                return updated
            })
        } catch (err: any) {
            console.error('Error reviewing leave request:', err)

            const detail = err?.response?.data?.detail

            setError(
                typeof detail === 'string'
                    ? detail
                    : 'Unable to update this leave request. Please try again.'
            )
        } finally {
            setProcessingId(null)
        }
    }

    const formatDate = (date: string) => {
        if (!date) return '—'

        return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    const getStatusStyle = (status: string | null) => {
        switch (status?.toLowerCase()) {
            case 'approved':
                return 'bg-green-50 text-green-700'

            case 'rejected':
                return 'bg-red-50 text-red-700'

            case 'expired':
                return 'bg-slate-100 text-slate-700'

            default:
                return 'bg-amber-50 text-amber-700'
        }
    }

    const getDisplayStatus = (leave: LeaveRequest) => {
        if (leave.status === 'expired') {
            return 'Expired – Not Reviewed'
        }

        if (leave.hr_status) {
            return leave.hr_status
        }

        return 'Pending HR Review'
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* Page Heading */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Leave Management
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Review manager-checked leave requests and make the final decision.
                        </p>
                    </div>

                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>
                </div>

                {/* Error */}
                {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertCircle size={17} />
                        {error}
                    </div>
                )}

                {/* Summary Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Pending HR Review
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

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    HR Approved
                                </p>
                                <h2 className="mt-2 text-3xl font-bold text-green-600">
                                    {approvedCount}
                                </h2>
                            </div>
                            <div className="rounded-lg bg-green-50 p-3 text-green-600">
                                <CheckCircle size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    HR Rejected
                                </p>
                                <h2 className="mt-2 text-3xl font-bold text-red-600">
                                    {rejectedCount}
                                </h2>
                            </div>
                            <div className="rounded-lg bg-red-50 p-3 text-red-600">
                                <XCircle size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Expired Requests
                                </p>
                                <h2 className="mt-2 text-3xl font-bold text-slate-600">
                                    {expiredCount}
                                </h2>
                            </div>
                            <div className="rounded-lg bg-slate-100 p-3 text-slate-600">
                                <CalendarDays size={24} />
                            </div>
                        </div>
                    </div>

                </div>

                {/* Leave Requests */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                    <div className="border-b border-slate-200 p-5">
                        <h2 className="text-lg font-semibold text-slate-800">
                            Employee Leave Requests
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Review the manager's recommendation and provide the final decision.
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
                            {filteredRequests.map((leave) => {
                                const isExpired = leave.status === 'expired'

                                const canReview =
                                    leave.status === 'pending' &&
                                    leave.manager_status !== null &&
                                    leave.hr_status === null

                                return (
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
                                                            Leave Type
                                                        </p>
                                                        <p className="mt-1 font-medium text-slate-700">
                                                            {leaveTypeNames.get(leave.leave_type_id) ||
                                                                `Leave Type #${leave.leave_type_id}`}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-400">
                                                            Duration
                                                        </p>
                                                        <p className="mt-1 font-medium text-slate-700">
                                                            {leave.total_days} day(s)
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-xs text-slate-400">
                                                            HR Final Status
                                                        </p>
                                                        <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(isExpired ? 'expired' : leave.hr_status)}`}>
                                                            {getDisplayStatus(leave)}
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

                                                {/* Manager Decision */}
                                                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                                    <p className="text-xs font-semibold text-slate-500">
                                                        Manager's Decision
                                                    </p>

                                                    <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(leave.manager_status)}`}>
                                                        {leave.manager_status
                                                            ? leave.manager_status
                                                            : 'Not reviewed'}
                                                    </span>

                                                    {leave.manager_comments && (
                                                        <div className="mt-2 text-sm">
                                                            <p className="text-xs text-slate-400">
                                                                Manager Comments
                                                            </p>
                                                            <p className="mt-1 text-slate-600">
                                                                {leave.manager_comments}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* HR Comments */}
                                                {leave.hr_comments && (
                                                    <div className="text-sm">
                                                        <p className="text-xs text-slate-400">
                                                            HR Comments
                                                        </p>
                                                        <p className="mt-1 text-slate-600">
                                                            {leave.hr_comments}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* HR Review Actions */}
                                            {canReview && (
                                                <div className="w-full space-y-3 lg:max-w-sm">

                                                    <div>
                                                        <label
                                                            htmlFor={`hr-comment-${leave.leave_request_id}`}
                                                            className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-600"
                                                        >
                                                            <MessageSquare size={15} />
                                                            HR Comments
                                                        </label>

                                                        <textarea
                                                            id={`hr-comment-${leave.leave_request_id}`}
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

                                            {/* Expired Request Information */}
                                            {isExpired && (
                                                <div className="w-full lg:max-w-sm">
                                                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                                                        <div className="flex items-center gap-2">
                                                            <Clock size={17} className="text-slate-500" />
                                                            <p className="text-sm font-semibold text-slate-700">
                                                                Expired – Not Reviewed
                                                            </p>
                                                        </div>
                                                        <p className="mt-2 text-sm text-slate-600">
                                                            This request expired because it was not reviewed before the leave start date.
                                                        </p>
                                                        <p className="mt-2 text-xs font-medium text-slate-500">
                                                            No further approval or rejection is allowed.
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Completed HR Review */}
                                            {!isExpired && leave.hr_status !== null && (
                                                <div className="w-full lg:max-w-sm">
                                                    <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
                                                        <p className="text-sm font-semibold text-blue-900">
                                                            HR final decision submitted
                                                        </p>
                                                        <p className="mt-1 text-sm text-blue-700">
                                                            This leave request has received its final decision.
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default HRLeaves
