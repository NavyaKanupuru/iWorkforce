
import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  ClipboardList,
} from 'lucide-react'

import {
  getMyattendance,
  type attendance,
} from '../../services/attendanceService'

const MyAttendanceHistory = () => {
  const today = new Date()

  const [records, setRecords] = useState<attendance[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedMonth, setSelectedMonth] = useState(
    String(today.getMonth())
  )
  const [selectedYear, setSelectedYear] = useState(
    String(today.getFullYear())
  )

  const loadAttendance = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getMyattendance()
      setRecords(data)
    } catch (err) {
      console.error('Failed to load attendance:', err)
      setError('Unable to load your attendance history. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAttendance()
  }, [])

  // Filter attendance based on selected month and year
  const filteredRecords = useMemo(() => {
    return records
      .filter((record) => {
        const date = new Date(
          `${record.attendance_date.slice(0, 10)}T12:00:00`
        )

        return (
          date.getMonth() === Number(selectedMonth) &&
          date.getFullYear() === Number(selectedYear)
        )
      })
      .sort((a, b) =>
        b.attendance_date.localeCompare(a.attendance_date)
      )
  }, [records, selectedMonth, selectedYear])

  // Attendance summary
  const summary = useMemo(() => {
    const present = filteredRecords.filter(
      (item) => item.status.toLowerCase() === 'present'
    ).length

    const late = filteredRecords.filter(
      (item) => item.status.toLowerCase() === 'late'
    ).length

    const halfDay = filteredRecords.filter(
      (item) => item.status.toLowerCase() === 'half_day'
    ).length

    const absent = filteredRecords.filter(
      (item) => item.status.toLowerCase() === 'absent'
    ).length

    return {
      total: filteredRecords.length,
      present,
      late,
      halfDay,
      absent,
    }
  }, [filteredRecords])

  // Format date
  const formatDate = (value: string) => {
    if (!value) return '-'

    const date = new Date(`${value.slice(0, 10)}T12:00:00`)

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  // Format check-in and check-out times
  const formatTime = (value: string | null) => {
    if (!value) return '-'

    const timePart = value.includes('T')
      ? value.split('T')[1]
      : value

    const [hours, minutes] = timePart.split(':')

    if (hours === undefined || minutes === undefined) return value

    const date = new Date()
    date.setHours(Number(hours), Number(minutes), 0, 0)

    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  // Calculate working hours
  const calculateWorkingHours = (
    checkIn: string | null,
    checkOut: string | null
  ) => {
    if (!checkIn || !checkOut) return '-'

    const getMinutes = (value: string) => {
      const timePart = value.includes('T')
        ? value.split('T')[1]
        : value

      const [hours, minutes, seconds = '0'] = timePart.split(':')

      return (
        Number(hours) * 60 +
        Number(minutes) +
        Number(seconds) / 60
      )
    }

    const difference =
      getMinutes(checkOut) - getMinutes(checkIn)

    if (difference < 0) return '-'

    const hours = Math.floor(difference / 60)
    const minutes = Math.floor(difference % 60)

    return `${hours}h ${minutes}m`
  }

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'present':
        return 'bg-green-50 text-green-700 border-green-200'

      case 'late':
        return 'bg-orange-50 text-orange-700 border-orange-200'

      case 'half_day':
        return 'bg-blue-50 text-blue-700 border-blue-200'

      case 'absent':
        return 'bg-red-50 text-red-700 border-red-200'

      default:
        return 'bg-slate-100 text-slate-600 border-slate-200'
    }
  }

  const formatStatus = (status: string) => {
    return status
      .replace('_', ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  }

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  const years = Array.from(
    { length: 5 },
    (_, index) => today.getFullYear() - index
  )

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="text-[#1554c0]" size={25} />

            <h1 className="text-2xl font-bold text-[#173b70]">
              My Attendance History
            </h1>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            View and track your personal attendance records.
          </p>
        </div>

        <button
          onClick={loadAttendance}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-[#dce5f3] bg-white px-4 py-2.5 text-sm font-medium text-[#173d73] transition hover:bg-blue-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Month and Year Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">

        <div className="flex items-center gap-2 text-sm font-semibold text-[#173b70]">
          <CalendarDays size={19} />
          Filter Attendance
        </div>

        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
        >
          {months.map((month, index) => (
            <option key={month} value={index}>
              {month}
            </option>
          ))}
        </select>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <RefreshCw
            className="mx-auto animate-spin text-[#1554c0]"
            size={28}
          />
          <p className="mt-3 text-sm text-slate-500">
            Loading attendance history...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

            <SummaryCard
              title="Total Records"
              value={summary.total}
              icon={<CalendarDays size={21} />}
              color="blue"
            />

            <SummaryCard
              title="Present"
              value={summary.present}
              icon={<CheckCircle2 size={21} />}
              color="green"
            />

            <SummaryCard
              title="Late"
              value={summary.late}
              icon={<Clock3 size={21} />}
              color="orange"
            />

            <SummaryCard
              title="Half-Day"
              value={summary.halfDay}
              icon={<AlertCircle size={21} />}
              color="indigo"
            />

            <SummaryCard
              title="Absent"
              value={summary.absent}
              icon={<XCircle size={21} />}
              color="red"
            />

          </div>

          {/* Attendance Table */}
          <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-[#173b70]">
                Attendance Records
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {months[Number(selectedMonth)]} {selectedYear}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">

                <thead className="bg-[#f5f8fd] text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Check In</th>
                    <th className="px-5 py-4 font-semibold">Check Out</th>
                    <th className="px-5 py-4 font-semibold">Working Hours</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Remark</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center">
                        <CalendarDays
                          size={32}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-3 font-medium text-slate-600">
                          No attendance records found
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          No records are available for the selected month.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((record) => (
                      <tr
                        key={record.attendance_id}
                        className="transition hover:bg-[#f8faff]"
                      >
                        <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                          {formatDate(record.attendance_date)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatTime(record.check_in)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatTime(record.check_out)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {calculateWorkingHours(
                            record.check_in,
                            record.check_out
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              record.status
                            )}`}
                          >
                            {formatStatus(record.status)}
                          </span>
                        </td>

                        <td className="max-w-[180px] px-5 py-4 text-slate-500">
                          {record.remark || '-'}
                        </td>
                      </tr>
                    ))
                  )}

                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              Showing {filteredRecords.length} attendance record(s)
            </div>

          </div>
        </>
      )}
    </div>
  )
}

interface SummaryCardProps {
  title: string
  value: number
  icon: React.ReactNode
  color: 'blue' | 'green' | 'orange' | 'indigo' | 'red'
}

const SummaryCard = ({
  title,
  value,
  icon,
  color,
}: SummaryCardProps) => {
  const styles = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    orange: 'bg-orange-50 text-orange-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    red: 'bg-red-50 text-red-600',
  }

  return (
    <div className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`rounded-lg p-2 ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-[#173b70]">
        {value}
      </p>
    </div>
  )
}

export default MyAttendanceHistory