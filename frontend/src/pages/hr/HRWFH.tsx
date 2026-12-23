
import { useEffect, useMemo, useState } from 'react'
import {
    CheckCircle,
    XCircle,
    CalendarDays,
    RefreshCw,
} from 'lucide-react'

import {
    getAllWFHRequests,
    reviewWFHRequest,
    type WFHRequest,
} from '../../services/wfhServices'

import {
    getAllEmployees,
    type Employee,
} from '../../services/employeeService'

type TabType = 'all' | 'pending' | 'approved' | 'rejected' | 'expired'

function HRWFH() {
    const [requests, setRequests] = useState<WFHRequest[]>([])
    const [employees, setEmployees] = useState<Employee[]>([])
    const [activeTab, setActiveTab] = useState<TabType>('pending')
    const [comments, setComments] = useState<Record<number, string>>({})
    const [loading, setLoading] = useState(true)
    const [reviewingId, setReviewingId] = useState<number | null>(null)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Fetch WFH requests and employees
    const fetchData = async () => {
        try {
            setLoading(true)
            setError('')

            const [requestData, employeeData] = await Promise.all([
                getAllWFHRequests(),
                getAllEmployees(),
            ])

            setRequests(requestData)
            setEmployees(employeeData)
        } catch (err: any) {
            console.error('Error loading HR WFH requests:', err)

            setError(
                err.response?.data?.detail ||
                'Unable to load WFH requests. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void fetchData()
    }, [])

    // Employee lookup
    const employeeMap = useMemo(() => {
        return new Map(
            employees.map(employee => [
                employee.employee_id,
                employee,
            ])
        )
    }, [employees])

    // Request counts
    const pendingCount = requests.filter(
        request => request.status.toLowerCase() === 'pending'
    ).length

    const approvedCount = requests.filter(
        request => request.status.toLowerCase() === 'approved'
    ).length

    const rejectedCount = requests.filter(
        request => request.status.toLowerCase() === 'rejected'
    ).length

    const expiredCount = requests.filter(
        request => request.status.toLowerCase() === 'expired'
    ).length

    // Filter requests
    const filteredRequests = requests.filter(request => {
        const status = request.status.toLowerCase()

        if (activeTab === 'all') return true

        return status === activeTab
    })

    // Check whether HR can review this request
    const canHRReview = (request: WFHRequest) => {
        if (request.status.toLowerCase() !== 'pending') {
            return false
        }

        // Manager's own request goes directly to HR
        if (!request.manager_approval_required) {
            return true
        }

        // Other employees' requests must first be reviewed by manager
        return request.manager_status !== null
    }

    // Approval stage information
    const getApprovalStage = (request: WFHRequest) => {
        const status = request.status.toLowerCase()

        if (status === 'expired') {
            return 'Expired – Not Reviewed'
        }

        if (status !== 'pending') {
            return 'Completed'
        }

        if (!request.manager_approval_required) {
            return 'Pending HR Review'
        }

        if (!request.manager_status) {
            return 'Pending Manager Review'
        }

        return 'Pending HR Review'
    }

    // Review WFH request by HR
    const handleReview = async (
        requestId: number,
        status: 'approved' | 'rejected'
    ) => {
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
            console.error('Error reviewing WFH request:', err)

            setError(
                err.response?.data?.detail ||
                'Unable to review this WFH request.'
            )
        } finally {
            setReviewingId(null)
        }
    }

    // Format date
    const formatDate = (value: string | null) => {
        if (!value) return '—'

        return new Date(
            `${value.slice(0, 10)}T00:00:00`
        ).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    // Format date and time
    const formatDateTime = (value: string | null) => {
        if (!value) return '—'

        return new Date(value).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    // Status styling
    const getStatusStyle = (status: string | null) => {
        switch (status?.toLowerCase()) {
            case 'approved':
                return 'bg-green-100 text-green-700'

            case 'rejected':
                return 'bg-red-100 text-red-700'

            case 'expired':
                return 'bg-slate-100 text-slate-700'

            default:
                return 'bg-amber-100 text-amber-700'
        }
    }

    const tabs: {
        label: string
        value: TabType
        count: number
    }[] = [
        { label: 'All Requests', value: 'all', count: requests.length },
        { label: 'Pending', value: 'pending', count: pendingCount },
        { label: 'Approved', value: 'approved', count: approvedCount },
        { label: 'Rejected', value: 'rejected', count: rejectedCount },
        { label: 'Expired', value: 'expired', count: expiredCount },
    ]

    return (
        <div className="space-y-6">

            {/* Page Heading */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        WFH Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Review manager decisions and make final decisions
                        on work-from-home requests.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => void fetchData()}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? 'animate-spin' : ''}
                    />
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

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Total Requests
                    </p>

                    <h2 className="mt-2 text-3xl font-bold text-slate-800">
                        {requests.length}
                    </h2>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                    <p className="text-sm text-amber-700">
                        Pending
                    </p>

                    <h2 className="mt-2 text-3xl font-bold text-amber-800">
                        {pendingCount}
                    </h2>
                </div>

                <div className="rounded-xl border border-green-200 bg-green-50 p-5">
                    <p className="text-sm text-green-700">
                        Approved
                    </p>

                    <h2 className="mt-2 text-3xl font-bold text-green-800">
                        {approvedCount}
                    </h2>
                </div>

                <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                    <p className="text-sm text-red-700">
                        Rejected
                    </p>

                    <h2 className="mt-2 text-3xl font-bold text-red-800">
                        {rejectedCount}
                    </h2>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-100 p-5">
                    <p className="text-sm text-slate-600">
                        Expired
                    </p>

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
                        type="button"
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

            {/* WFH Requests */}
            <div className="space-y-4">

                {loading ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
                        Loading WFH requests...
                    </div>
                ) : filteredRequests.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                        <CalendarDays
                            size={36}
                            className="mx-auto mb-3 text-slate-300"
                        />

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

                        const status = request.status.toLowerCase()

                        const isPending = status === 'pending'
                        const isExpired = status === 'expired'

                        const canReview = canHRReview(request)

                        const approvalStage = getApprovalStage(request)

                        return (
                            <div
                                key={request.wfh_request_id}
                                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                            >

                                {/* Employee Details and Status */}
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                                    <div>
                                        <h3 className="font-semibold text-slate-800">
                                            {employee?.full_name ||
                                                `Employee #${request.employee_id}`}
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-500">
                                            {employee?.employee_code ||
                                                'Employee code unavailable'}

                                            {employee?.designation
                                                ? ` • ${employee.designation}`
                                                : ''}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <span
                                            className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                                                getStatusStyle(status)
                                            }`}
                                        >
                                            {isExpired
                                                ? 'Expired – Not Reviewed'
                                                : `Final Status: ${request.status}`}
                                        </span>

                                        {!isExpired && (
                                            <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                                {approvalStage}
                                            </span>
                                        )}
                                    </div>

                                </div>

                                {/* Request Dates */}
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

                                {/* Employee Reason */}
                                <div className="mt-4">
                                    <p className="text-xs font-medium uppercase text-slate-400">
                                        Employee Reason
                                    </p>

                                    <p className="mt-1 text-sm text-slate-700">
                                        {request.reason || 'No reason provided'}
                                    </p>
                                </div>

                                {/* Manager Decision */}
                                <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="text-sm font-semibold text-slate-800">
                                            Manager Review
                                        </h4>

                                        {!request.manager_approval_required ? (
                                            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                                                Not Required
                                            </span>
                                        ) : (
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(
                                                    request.manager_status
                                                )}`}
                                            >
                                                {request.manager_status || 'Pending'}
                                            </span>
                                        )}
                                    </div>

                                    {!request.manager_approval_required ? (
                                        <p className="mt-2 text-sm text-slate-600">
                                            This request was submitted by a manager
                                            and is sent directly to HR.
                                        </p>
                                    ) : request.manager_status ? (
                                        <>
                                            <p className="mt-3 text-sm text-slate-600">
                                                <span className="font-medium">
                                                    Manager Comments:
                                                </span>{' '}
                                                {request.manager_comments ||
                                                    'No comments provided.'}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-400">
                                                Reviewed on:{' '}
                                                {formatDateTime(
                                                    request.manager_reviewed_at
                                                )}
                                            </p>
                                        </>
                                    ) : (
                                        <p className="mt-2 text-sm text-amber-700">
                                            Waiting for the manager to review this request.
                                        </p>
                                    )}

                                </div>

                                {/* HR Final Decision */}
                                <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4">

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="text-sm font-semibold text-blue-900">
                                            HR Final Review
                                        </h4>

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                isExpired
                                                    ? 'bg-slate-100 text-slate-700'
                                                    : request.hr_status
                                                        ? getStatusStyle(request.hr_status)
                                                        : 'bg-amber-100 text-amber-700'
                                            }`}
                                        >
                                            {isExpired
                                                ? 'Expired – Not Reviewed'
                                                : request.hr_status || 'Pending HR Review'}
                                        </span>
                                    </div>

                                    {request.hr_status && !isExpired && (
                                        <>
                                            <p className="mt-3 text-sm text-slate-700">
                                                <span className="font-medium">
                                                    HR Comments:
                                                </span>{' '}
                                                {request.hr_comments ||
                                                    'No comments provided.'}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-500">
                                                Reviewed on:{' '}
                                                {formatDateTime(
                                                    request.hr_reviewed_at
                                                )}
                                            </p>
                                        </>
                                    )}

                                    {isExpired ? (
                                        <p className="mt-2 text-sm text-slate-600">
                                            This WFH request expired because it was not fully
                                            reviewed before the first requested date.
                                            No further approval or rejection is allowed.
                                        </p>
                                    ) : !request.hr_status ? (
                                        <p className="mt-2 text-sm text-blue-800">
                                            HR has not made the final decision yet.
                                        </p>
                                    ) : null}

                                </div>

                                {/* HR Review Actions */}
                                {isPending && canReview && (
                                    <div className="mt-5 border-t border-slate-100 pt-4">

                                        <label className="mb-2 block text-sm font-medium text-slate-700">
                                            HR Comments (Optional)
                                        </label>

                                        <textarea
                                            rows={2}
                                            value={
                                                comments[request.wfh_request_id] || ''
                                            }
                                            onChange={event =>
                                                setComments(previous => ({
                                                    ...previous,
                                                    [request.wfh_request_id]:
                                                        event.target.value,
                                                }))
                                            }
                                            placeholder="Add your final review comments..."
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                                        />

                                        <div className="mt-3 flex flex-wrap justify-end gap-3">

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleReview(
                                                        request.wfh_request_id,
                                                        'rejected'
                                                    )
                                                }
                                                disabled={reviewingId !== null}
                                                className="flex items-center gap-2 rounded-lg border border-red-300 px-5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                            >
                                                <XCircle size={16} />
                                                {reviewingId === request.wfh_request_id
                                                    ? 'Processing...'
                                                    : 'Reject'}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleReview(
                                                        request.wfh_request_id,
                                                        'approved'
                                                    )
                                                }
                                                disabled={reviewingId !== null}
                                                className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                                            >
                                                <CheckCircle size={16} />
                                                {reviewingId === request.wfh_request_id
                                                    ? 'Processing...'
                                                    : 'Approve'}
                                            </button>

                                        </div>

                                        {request.manager_status === 'rejected' && (
                                            <p className="mt-3 text-xs text-blue-700">
                                                The manager rejected this request.
                                                HR can still approve or reject it as
                                                the final decision.
                                            </p>
                                        )}

                                    </div>
                                )}

                                {/* Waiting for Manager */}
                                {isPending && !canReview && (
                                    <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                        <p className="text-sm font-medium text-amber-800">
                                            Waiting for Manager Review
                                        </p>

                                        <p className="mt-1 text-xs text-amber-700">
                                            HR actions will become available after
                                            the manager submits their decision.
                                        </p>
                                    </div>
                                )}

                                {/* Completed Review Date */}
                                {!isPending && !isExpired && request.hr_reviewed_at && (
                                    <p className="mt-4 text-xs text-slate-400">
                                        Final decision date:{' '}
                                        {formatDateTime(request.hr_reviewed_at)}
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

export default HRWFH
