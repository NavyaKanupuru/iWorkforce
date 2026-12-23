

import { useEffect, useMemo, useState } from 'react'
import {
  getAllattendance,
  markattendance,
  updateattendance,
  type attendance,
} from '../../services/attendanceService'
import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

interface AttendanceModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: () => Promise<void>
  employees: Employee[]
  selectedattendance: attendance | null
  selectedDate: string
}

function getTodayDate() {
  const today = new Date()

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
}

function formatTime(dateTime: string | null) {
  if (!dateTime) return '—'

  return new Date(dateTime).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function calculateWorkingHours(
  checkIn: string | null,
  checkOut: string | null
) {
  if (!checkIn || !checkOut) return '—'

  const start = new Date(checkIn).getTime()
  const end = new Date(checkOut).getTime()

  const totalMinutes = Math.floor((end - start) / 60000)

  if (totalMinutes < 0) return '—'

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  return `${hours}h ${minutes}m`
}

function AttendanceModal({
  isOpen,
  onClose,
  onSaved,
  employees,
  selectedattendance,
  selectedDate,
}: AttendanceModalProps) {
  const [employeeId, setEmployeeId] = useState('')
  const [status, setStatus] = useState<'present' | 'half_day' | 'absent'>('present')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [remark, setRemark] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!isOpen) return

    setEmployeeId(
      selectedattendance ? String(selectedattendance.employee_id) : ''
    )

    setStatus(
      selectedattendance?.status === 'half_day' ||
      selectedattendance?.status === 'absent'
        ? selectedattendance.status
        : 'present'
    )

    setCheckIn(selectedattendance?.check_in || '')
    setCheckOut(selectedattendance?.check_out || '')
    setRemark(selectedattendance?.remark || '')
    setSaveError('')
  }, [isOpen, selectedattendance])

  if (!isOpen) return null

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedattendance && !employeeId) {
      setSaveError('Please select an employee.')
      return
    }

    try {
      setSaving(true)
      setSaveError('')

      const values = {
        check_in: checkIn || null,
        check_out: checkOut || null,
        status,
        remark: remark || null,
      }

      if (selectedattendance) {
        await updateattendance(selectedattendance.attendance_id, values)
      } else {
        await markattendance({
          employee_id: Number(employeeId),
          attendance_date: selectedDate,
          ...values,
        })
      }

      await onSaved()
      onClose()
    } catch (err) {
      console.error('Error saving attendance:', err)
      setSaveError('Unable to save attendance. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-800">
            {selectedattendance ? 'Edit attendance' : 'Mark attendance'}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="text-xl text-slate-400 hover:text-slate-700"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {!selectedattendance && (
            <label className="block text-sm font-medium text-slate-700">
              Employee

              <select
                value={employeeId}
                onChange={(event) => setEmployeeId(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select employee</option>

                {employees.map((employee) => (
                  <option
                    key={employee.employee_id}
                    value={employee.employee_id}
                  >
                    {employee.full_name} ({employee.employee_code})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block text-sm font-medium text-slate-700">
            Status

            <select
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value as 'present' | 'half_day' | 'absent'
                )
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="present">Present</option>
              <option value="half_day">Half day</option>
              <option value="absent">Absent</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-slate-700">
              Check in

              <input
                type="time"
                value={checkIn}
                onChange={(event) => setCheckIn(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Check out

              <input
                type="time"
                value={checkOut}
                onChange={(event) => setCheckOut(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            Remark

            <textarea
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          {saveError && (
            <p className="text-sm text-red-600">{saveError}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Teamattendance() {
  const [attendance, setattendance] = useState<attendance[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])

  const [selectedDate, setSelectedDate] = useState(getTodayDate())
  const [selectedMonth, setSelectedMonth] = useState('')
  const [selectedYear, setSelectedYear] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)

  const [selectedattendance, setSelectedattendance] =
    useState<attendance | null>(null)

  const fetchattendanceData = async () => {
    try {
      setError('')
      setLoading(true)

      const [attendanceData, employeeData] = await Promise.all([
        getAllattendance(),
        getAllEmployees(),
      ])

      setattendance(attendanceData)

      setEmployees(
        employeeData.filter(
          (employee) =>
            employee.role === 'employee' && employee.is_active
        )
      )
    } catch (err) {
      console.error('Error loading attendance:', err)
      setError('Unable to load attendance records. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchattendanceData()
  }, [])

  // Filter attendance by date, month and year
  const employeeattendance = useMemo(() => {
    return attendance.filter((record) => {
      const recordDate = record.attendance_date?.slice(0, 10)

      if (!recordDate) return false

      const [year, month] = recordDate.split('-')

      if (selectedDate && recordDate !== selectedDate) {
        return false
      }

      if (!selectedDate && selectedMonth && month !== selectedMonth) {
        return false
      }

      if (!selectedDate && selectedYear && year !== selectedYear) {
        return false
      }

      return true
    })
  }, [attendance, selectedDate, selectedMonth, selectedYear])

  const filteredattendance = useMemo(() => {
    return employeeattendance.filter((record) => {
      const employee = employees.find(
        (item) => item.employee_id === record.employee_id
      )

      const search = searchTerm.toLowerCase()

      return (
        employee?.full_name.toLowerCase().includes(search) ||
        employee?.employee_code.toLowerCase().includes(search)
      )
    })
  }, [employeeattendance, employees, searchTerm])

  const presentCount = employeeattendance.filter((record) =>
    ['present', 'half_day'].includes(record.status.toLowerCase())
  ).length

  const absentCount = employeeattendance.filter(
    (record) => record.status.toLowerCase() === 'absent'
  ).length

  const notMarkedCount = Math.max(
    employees.length - employeeattendance.length,
    0
  )

  const openAddModal = () => {
    setSelectedattendance(null)
    setIsModalOpen(true)
  }

  const openEditModal = (record: attendance) => {
    setSelectedattendance(record)
    setIsModalOpen(true)
  }

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'present':
        return 'bg-green-100 text-green-700'
      case 'half_day':
        return 'bg-orange-100 text-orange-700'
      case 'absent':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-slate-100 text-slate-600'
    }
  }

  // Available years from attendance records
  const years = Array.from(
    new Set(
      attendance.map((record) =>
        record.attendance_date?.slice(0, 4)
      ).filter(Boolean)
    )
  ).sort((a, b) => Number(b) - Number(a))

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Team attendance
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor attendance of your team members.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchattendanceData}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Refresh
          </button>

          <button
            onClick={openAddModal}
            className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            + Mark attendance
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Employees</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-800">
            {employees.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Present</p>
          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {presentCount}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Absent</p>
          <h2 className="mt-2 text-3xl font-bold text-red-500">
            {absentCount}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Not Marked</p>
          <h2 className="mt-2 text-3xl font-bold text-amber-600">
            {notMarkedCount}
          </h2>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Attendance records
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Filter attendance by date, month or year.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value)
                setSelectedMonth('')
                setSelectedYear('')
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value)
                setSelectedDate('')
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Months</option>
              {Array.from({ length: 12 }, (_, index) => (
                <option
                  key={index + 1}
                  value={String(index + 1).padStart(2, '0')}
                >
                  {new Date(2000, index).toLocaleString('en', {
                    month: 'long',
                  })}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value)
                setSelectedDate('')
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Years</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                setSelectedDate('')
                setSelectedMonth('')
                setSelectedYear('')
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200 px-5 py-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search employee..."
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-700 sm:max-w-xs"
          />
        </div>

        {error && (
          <div className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading attendance...
          </div>
        ) : filteredattendance.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No attendance records found for the selected period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">Employee</th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">Employee Code</th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">Check In</th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">Check Out</th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">Working Hours</th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">Status</th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredattendance.map((record) => {
                  const employee = employees.find(
                    (item) => item.employee_id === record.employee_id
                  )

                  return (
                    <tr key={record.attendance_id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 text-sm font-medium text-slate-800">
                        {employee?.full_name || `Employee #${record.employee_id}`}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {employee?.employee_code || '—'}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatTime(record.check_in)}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatTime(record.check_out)}
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {calculateWorkingHours(record.check_in, record.check_out)}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(record.status)}`}>
                          {record.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <button
                          onClick={() => openEditModal(record)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredattendance.length > 0 && (
          <div className="border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
            Showing {filteredattendance.length} attendance records
          </div>
        )}
      </div>

      <AttendanceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={fetchattendanceData}
        employees={employees}
        selectedattendance={selectedattendance}
        selectedDate={selectedDate || getTodayDate()}
      />
    </div>
  )
}

export default Teamattendance
