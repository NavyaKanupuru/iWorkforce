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
    reviewLeaveRequest,
    type LeaveRequest,
    type LeaveReviewStatus,
} from '../../services/leaveService'

interface Employee {
    employee_id: number
    full_name: string
    reporting_manager_id: number | null
}

type TabStatus = 'all' | 'pending' | 'approved' | 'rejected'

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

            const allEmployees = employeeResponse.data

            // Get only employees reporting to the logged-in manager.
            // Exclude the manager's own employee record.
            const teamEmployees = allEmployees.filter(
                (employee) =>
                    employee.reporting_manager_id === user.employee_id &&
                    employee.employee_id !== user.employee_id
            )

            const teamEmployeeIds = new Set(
                teamEmployees.map((employee) => employee.employee_id)
            )

            // Show only leave requests submitted by the manager's team.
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

    const pendingCount = leaveRequests.filter(
        (leave) => leave.status.toLowerCase() === 'pending'
    ).length

    const approvedCount = leaveRequests.filter(
        (leave) => leave.status.toLowerCase() === 'approved'
    ).length

    const rejectedCount = leaveRequests.filter(
        (leave) => leave.status.toLowerCase() === 'rejected'
    ).length

    const filteredRequests = leaveRequests.filter((leave) => {
        if (activeTab === 'all') return true
        return leave.status.toLowerCase() === activeTab
    })

    const handleReview = async (
        leaveRequestId: number,
        status: LeaveReviewStatus
    ) => {
        try {
            setProcessingId(leaveRequestId)
            setError('')

            const updatedRequest = await reviewLeaveRequest(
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
            setError('Unable to update this leave request. Please try again.')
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

    const getStatusStyle = (status: string) => {
        switch (status.toLowerCase()) {
            case 'approved':
                return 'bg-green-50 text-green-700'
            case 'rejected':
                return 'bg-red-50 text-red-700'
            default:
                return 'bg-amber-50 text-amber-700'
        }
    }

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
                            Review and manage leave requests from your team.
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
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Pending Requests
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
                                    Approved Requests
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

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Rejected Requests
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
                            View your team's leave requests and submit your decision.
                        </p>
                    </div>

                    {/* Tabs */}
                    <div className="flex flex-wrap gap-2 border-b border-slate-200 px-5 py-4">
                        {([
                            ['pending', `Pending (${pendingCount})`],
                            ['approved', `Approved (${approvedCount})`],
                            ['rejected', `Rejected (${rejectedCount})`],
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
                                                        Status
                                                    </p>
                                                    <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(leave.status)}`}>
                                                        {leave.status}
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

                                            {leave.comments && (
                                                <div className="text-sm">
                                                    <p className="text-xs text-slate-400">
                                                        Manager Comments
                                                    </p>
                                                    <p className="mt-1 text-slate-600">
                                                        {leave.comments}
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Review Actions */}
                                        {leave.status.toLowerCase() === 'pending' && (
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