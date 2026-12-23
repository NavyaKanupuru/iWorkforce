
import { useEffect, useMemo, useState } from 'react'
import {
    CalendarDays,
    CheckCircle,
    Clock,
    XCircle,
    RefreshCw,
    Check,
    X,
} from 'lucide-react'

import {
    getAllCompOffRequests,
    reviewCompOffRequest,
    type CompOffRequest,
} from '../../services/compOffService'

import {
    getAllEmployees,
    type Employee,
} from '../../services/employeeService'

type FilterStatus = 'all' | 'pending' | 'approved' | 'rejected' | 'expired'

function HRCompOff() {
    const [requests, setRequests] = useState<CompOffRequest[]>([])
    const [employees, setEmployees] = useState<Employee[]>([])
    const [activeFilter, setActiveFilter] = useState<FilterStatus>('all')
    const [comments, setComments] = useState<Record<number, string>>({})
    const [loading, setLoading] = useState(true)
    const [processingId, setProcessingId] = useState<number | null>(null)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const loadData = async () => {
        try {
            setLoading(true)
            setError('')

            const [requestData, employeeData] = await Promise.all([
                getAllCompOffRequests(),
                getAllEmployees(),
            ])

            setRequests(requestData)
            setEmployees(employeeData)
        } catch (err: any) {
            console.error('Error loading HR Comp Off requests:', err)
            setError(
                err.response?.data?.detail ||
                'Unable to load Comp Off requests.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void loadData()
    }, [])

    const employeeMap = useMemo(() => {
        return new Map(
            employees.map(employee => [
                employee.employee_id,
                employee,
            ])
        )
    }, [employees])

    const counts = {
        total: requests.length,
        pending: requests.filter(r => r.status.toLowerCase() === 'pending').length,
        approved: requests.filter(r => r.status.toLowerCase() === 'approved').length,
        rejected: requests.filter(r => r.status.toLowerCase() === 'rejected').length,
        expired: requests.filter(r => r.status.toLowerCase() === 'expired').length,
    }

    const filteredRequests = requests.filter(request => {
        return (
            activeFilter === 'all' ||
            request.status.toLowerCase() === activeFilter
        )
    })

    const handleReview = async (
        requestId: number,
        status: 'approved' | 'rejected'
    ) => {
        try {
            setProcessingId(requestId)
            setError('')
            setSuccess('')

            await reviewCompOffRequest(
                requestId,
                status,
                comments[requestId]?.trim() || undefined
            )

            setSuccess(`Comp Off request ${status} successfully.`)

            setComments(previous => {
                const updated = { ...previous }
                delete updated[requestId]
                return updated
            })

            await loadData()
        } catch (err: any) {
            console.error('Error reviewing Comp Off request:', err)
            setError(
                err.response?.data?.detail ||
                'Unable to review this request.'
            )
        } finally {
            setProcessingId(null)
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

    const getStatusStyle = (status: string) => {
        switch (status.toLowerCase()) {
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

    const summaryCards = [
        {
            label: 'Total Requests',
            value: counts.total,
            icon: CalendarDays,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
        },
        {
            label: 'Pending',
            value: counts.pending,
            icon: Clock,
            color: 'text-amber-600',
            bg: 'bg-amber-50',
        },
        {
            label: 'Approved',
            value: counts.approved,
            icon: CheckCircle,
            color: 'text-green-600',
            bg: 'bg-green-50',
        },
        {
            label: 'Rejected',
            value: counts.rejected,
            icon: XCircle,
            color: 'text-red-600',
            bg: 'bg-red-50',
        },
        {
            label: 'Expired',
            value: counts.expired,
            icon: Clock,
            color: 'text-slate-600',
            bg: 'bg-slate-100',
        },
    ]

    const filters: FilterStatus[] = [
        'all',
        'pending',
        'approved',
        'rejected',
        'expired',
    ]

    const getFilterLabel = (filter: FilterStatus) => {
        if (filter === 'expired') return 'Expired'
        return filter.charAt(0).toUpperCase() + filter.slice(1)
    }

    return (
        <div className="space-y-6">

            {/* Page Heading */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Comp Off Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Review and manage Comp Off requests across the company.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => void loadData()}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {summaryCards.map(card => {
                    const Icon = card.icon

                    return (
                        <div
                            key={card.label}
                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-slate-500">
                                        {card.label}
                                    </p>
                                    <p className="mt-2 text-2xl font-bold text-slate-800">
                                        {card.value}
                                    </p>
                                </div>

                                <div className={`rounded-lg p-3 ${card.bg}`}>
                                    <Icon className={card.color} size={22} />
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Comp Off Requests */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">
                            Employee Comp Off Requests
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            View and review employee requests.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {filters.map(filter => (
                            <button
                                key={filter}
                                type="button"
                                onClick={() => setActiveFilter(filter)}
                                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                                    activeFilter === filter
                                        ? 'bg-blue-700 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {getFilterLabel(filter)}
                                {filter === 'expired' && (
                                    <span className="ml-2">
                                        ({counts.expired})
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="p-10 text-center text-slate-500">
                        Loading Comp Off requests...
                    </div>
                ) : filteredRequests.length === 0 ? (
                    <div className="p-10 text-center">
                        <CalendarDays
                            className="mx-auto mb-3 text-slate-400"
                            size={36}
                        />
                        <p className="font-medium text-slate-700">
                            No Comp Off requests found
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                            Requests will appear here when employees apply.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-5 py-4">Employee</th>
                                    <th className="px-5 py-4">Worked Date</th>
                                    <th className="px-5 py-4">Requested Date</th>
                                    <th className="px-5 py-4">Days</th>
                                    <th className="px-5 py-4">Reason</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4">Review</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {filteredRequests.map(request => {
                                    const employee = employeeMap.get(request.employee_id)

                                    const isExpired =
                                        request.status.toLowerCase() === 'expired'

                                    const isPending =
                                        request.status.toLowerCase() === 'pending'

                                    return (
                                        <tr
                                            key={request.comp_off_request_id}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-slate-800">
                                                    {employee?.full_name ||
                                                        `Employee #${request.employee_id}`}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {employee?.employee_code || ''}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-600">
                                                {formatDate(request.worked_date)}
                                            </td>

                                            <td className="px-5 py-4 text-sm text-slate-600">
                                                {formatDate(request.requested_date)}
                                            </td>

                                            <td className="px-5 py-4 text-sm font-medium text-slate-700">
                                                {Number(request.requested_days).toFixed(2)}
                                            </td>

                                            <td className="max-w-[200px] px-5 py-4 text-sm text-slate-600">
                                                {request.reason || '—'}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                        getStatusStyle(request.status)
                                                    }`}
                                                >
                                                    {isExpired
                                                        ? 'Expired – Not Reviewed'
                                                        : request.status}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                {isPending ? (
                                                    <div className="min-w-[190px] space-y-2">
                                                        <input
                                                            type="text"
                                                            value={comments[request.comp_off_request_id] || ''}
                                                            onChange={event =>
                                                                setComments(previous => ({
                                                                    ...previous,
                                                                    [request.comp_off_request_id]: event.target.value,
                                                                }))
                                                            }
                                                            placeholder="Optional HR comment"
                                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                                                        />

                                                        <div className="flex gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleReview(
                                                                        request.comp_off_request_id,
                                                                        'approved'
                                                                    )
                                                                }
                                                                disabled={processingId !== null}
                                                                className="flex items-center gap-1 rounded-md bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                                                            >
                                                                <Check size={14} />
                                                                {processingId === request.comp_off_request_id
                                                                    ? 'Processing...'
                                                                    : 'Approve'}
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleReview(
                                                                        request.comp_off_request_id,
                                                                        'rejected'
                                                                    )
                                                                }
                                                                disabled={processingId !== null}
                                                                className="flex items-center gap-1 rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                                                            >
                                                                <X size={14} />
                                                                Reject
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : isExpired ? (
                                                    <div className="min-w-[190px]">
                                                        <span className="text-xs font-medium text-slate-600">
                                                            Expired – Not Reviewed
                                                        </span>
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            This request was not reviewed before its requested date.
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400">
                                                        Reviewed
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default HRCompOff
