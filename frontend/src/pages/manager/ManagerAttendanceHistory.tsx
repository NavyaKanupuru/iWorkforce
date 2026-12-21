
import { useEffect, useMemo, useState } from 'react'
import {
    CalendarDays,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    RefreshCw,
    Search,
} from 'lucide-react'

import {
    getMyattendance,
    type attendance,
} from '../../services/attendanceService'


const getTodayIST = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date())


const formatDate = (value: string) => {
    if (!value) return '—'

    const date = new Date(`${value.slice(0, 10)}T00:00:00`)

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        weekday: 'short',
    })
}


const formatTime = (value: string | null) => {
    if (!value) return '—'

    const date = /^\d{2}:\d{2}/.test(value)
        ? new Date(`2000-01-01T${value}`)
        : new Date(value)

    if (Number.isNaN(date.getTime())) return '—'

    return date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    })
}


const getWorkingHours = (
    checkIn: string | null,
    checkOut: string | null
) => {
    if (!checkIn || !checkOut) return '—'

    const toMinutes = (value: string) => {
        const match = value.match(/(\d{2}):(\d{2})/)
        if (!match) return null

        return Number(match[1]) * 60 + Number(match[2])
    }

    const start = toMinutes(checkIn)
    const end = toMinutes(checkOut)

    if (start === null || end === null) return '—'

    let difference = end - start

    if (difference < 0) difference += 24 * 60

    const hours = Math.floor(difference / 60)
    const minutes = difference % 60

    return `${hours}h ${minutes}m`
}


const getStatusStyle = (status: string) => {
    switch (status?.toLowerCase()) {
        case 'present':
            return 'bg-green-50 text-green-700 border-green-200'
        case 'late':
            return 'bg-amber-50 text-amber-700 border-amber-200'
        case 'half_day':
            return 'bg-violet-50 text-violet-700 border-violet-200'
        case 'absent':
            return 'bg-red-50 text-red-700 border-red-200'
        default:
            return 'bg-slate-100 text-slate-600 border-slate-200'
    }
}


const getStatusLabel = (status: string) => {
    switch (status?.toLowerCase()) {
        case 'half_day':
            return 'Half Day'
        default:
            return status
                ? status.charAt(0).toUpperCase() + status.slice(1)
                : 'Unknown'
    }
}


function ManagerattendanceHistory() {
    const [attendance, setattendance] = useState<attendance[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [selectedMonth, setSelectedMonth] = useState('all')
    const [selectedYear, setSelectedYear] = useState(
        String(new Date().getFullYear())
    )
    const [searchTerm, setSearchTerm] = useState('')

    const loadattendance = async () => {
        try {
            setLoading(true)
            setError('')

            const response = await getMyattendance()
            setattendance(response || [])
        } catch (err: any) {
            setError(
                err.response?.data?.detail ||
                'Unable to load your attendance history.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void loadattendance()
    }, [])

    const years = useMemo(() => {
        const values = attendance.map((record) =>
            record.attendance_date.slice(0, 4)
        )

        return [...new Set([
            String(new Date().getFullYear()),
            ...values,
        ])].sort((a, b) => Number(b) - Number(a))
    }, [attendance])

    const filteredattendance = useMemo(() => {
        return attendance
            .filter((record) => {
                const date = record.attendance_date.slice(0, 10)
                const year = date.slice(0, 4)
                const month = date.slice(5, 7)

                const matchesYear = year === selectedYear
                const matchesMonth =
                    selectedMonth === 'all' || month === selectedMonth

                const matchesSearch =
                    formatDate(date)
                        .toLowerCase()
                        .includes(searchTerm.toLowerCase()) ||
                    getStatusLabel(record.status)
                        .toLowerCase()
                        .includes(searchTerm.toLowerCase())

                return matchesYear && matchesMonth && matchesSearch
            })
            .sort((a, b) =>
                b.attendance_date.localeCompare(a.attendance_date)
            )
    }, [attendance, selectedMonth, selectedYear, searchTerm])

    const summary = useMemo(() => ({
        present: filteredattendance.filter(
            (item) => item.status.toLowerCase() === 'present'
        ).length,

        absent: filteredattendance.filter(
            (item) => item.status.toLowerCase() === 'absent'
        ).length,

        late: filteredattendance.filter(
            (item) => item.status.toLowerCase() === 'late'
        ).length,

        halfDay: filteredattendance.filter(
            (item) => item.status.toLowerCase() === 'half_day'
        ).length,
    }), [filteredattendance])

    const summaryCards = [
        {
            title: 'Present Days',
            value: summary.present,
            icon: CheckCircle2,
            style: 'bg-green-50 text-green-600',
        },
        {
            title: 'absent Days',
            value: summary.absent,
            icon: XCircle,
            style: 'bg-red-50 text-red-600',
        },
        {
            title: 'Late Arrivals',
            value: summary.late,
            icon: Clock,
            style: 'bg-amber-50 text-amber-600',
        },
        {
            title: 'Half Days',
            value: summary.halfDay,
            icon: AlertCircle,
            style: 'bg-violet-50 text-violet-600',
        },
    ]

    const today = getTodayIST()

    return (
        <div className="mx-auto w-full max-w-[1400px] space-y-6">

            {/* Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-900">
                        My attendance History
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        View and track your personal attendance records.
                    </p>
                </div>

                <button
                    onClick={() => void loadattendance()}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}


            {/* Summary Cards */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => {
                    const Icon = card.icon

                    return (
                        <div
                            key={card.title}
                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-slate-500">
                                    {card.title}
                                </p>

                                <div className={`rounded-lg p-2 ${card.style}`}>
                                    <Icon size={20} />
                                </div>
                            </div>

                            <p className="mt-3 text-3xl font-semibold text-slate-900">
                                {loading ? '—' : card.value}
                            </p>
                        </div>
                    )
                })}
            </div>


            {/* attendance History */}

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="border-b border-slate-200 px-6 py-5">
                    <h2 className="text-lg font-semibold text-slate-900">
                        attendance Records
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Your daily check-in and check-out details.
                    </p>
                </div>


                {/* Filters */}

                <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-4">

                    <div className="relative min-w-[180px] flex-1">
                        <Search
                            size={17}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="text"
                            placeholder="Search date or status..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#15396B]"
                        />
                    </div>

                    <select
                        value={selectedMonth}
                        onChange={(event) =>
                            setSelectedMonth(event.target.value)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#15396B]"
                    >
                        <option value="all">All Months</option>

                        {Array.from({ length: 12 }, (_, index) => (
                            <option
                                key={index}
                                value={String(index + 1).padStart(2, '0')}
                            >
                                {new Date(2000, index, 1).toLocaleDateString(
                                    'en-IN',
                                    { month: 'long' }
                                )}
                            </option>
                        ))}
                    </select>

                    <select
                        value={selectedYear}
                        onChange={(event) =>
                            setSelectedYear(event.target.value)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#15396B]"
                    >
                        {years.map((year) => (
                            <option key={year} value={year}>
                                {year}
                            </option>
                        ))}
                    </select>

                </div>


                {/* Table */}

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left">

                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Check In</th>
                                <th className="px-6 py-4">Check Out</th>
                                <th className="px-6 py-4">Working Hours</th>
                                <th className="px-6 py-4">Status</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">

                            {loading ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-6 py-12 text-center text-sm text-slate-500"
                                    >
                                        Loading your attendance history...
                                    </td>
                                </tr>
                            ) : filteredattendance.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-6 py-12 text-center"
                                    >
                                        <CalendarDays
                                            size={30}
                                            className="mx-auto mb-3 text-slate-300"
                                        />

                                        <p className="text-sm font-medium text-slate-700">
                                            No attendance records found
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            Try changing the month or year filter.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filteredattendance.map((record) => {
                                    const date = record.attendance_date.slice(0, 10)

                                    return (
                                        <tr
                                            key={`${record.employee_id}-${date}`}
                                            className="transition hover:bg-slate-50"
                                        >
                                            <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-800">
                                                {formatDate(date)}

                                                {date === today && (
                                                    <span className="ml-2 rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                                                        Today
                                                    </span>
                                                )}
                                            </td>

                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                                                {formatTime(record.check_in)}
                                            </td>

                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                                                {formatTime(record.check_out)}
                                            </td>

                                            <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-700">
                                                {getWorkingHours(
                                                    record.check_in,
                                                    record.check_out
                                                )}
                                            </td>

                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(record.status)}`}
                                                >
                                                    {getStatusLabel(record.status)}
                                                </span>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}

                        </tbody>
                    </table>
                </div>


                {/* Footer */}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-6 py-4">
                    <p className="text-sm text-slate-500">
                        Showing {filteredattendance.length} records
                    </p>

                    <p className="text-xs text-slate-400">
                        Personal attendance history
                    </p>
                </div>

            </section>
        </div>
    )
}

export default ManagerattendanceHistory