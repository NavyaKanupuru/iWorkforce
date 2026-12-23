
import { useEffect, useMemo, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import {
  getAllattendance,
  type attendance,
} from '../../services/attendanceService'
import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'
import AttendanceModal from '../manager/AttendanceModal'

function getTodayDate() {
  const today = new Date()

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
}

function HRattendance() {
  const today = new Date()

  const [attendance, setattendance] = useState<attendance[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])

  const [selectedMonth, setSelectedMonth] = useState(
    String(today.getMonth() + 1).padStart(2, '0')
  )

  const [selectedYear, setSelectedYear] = useState(
    String(today.getFullYear())
  )

  const [selectedDay, setSelectedDay] = useState(
    String(today.getDate()).padStart(2, '0')
  )

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedattendance, setSelectedattendance] =
    useState<attendance | null>(null)

  const [selectedDate] = useState(getTodayDate())

  // Fetch attendance and employee data
  const fetchattendanceData = async () => {
    try {
      setError('')
      setLoading(true)

      const [attendanceData, employeeData] = await Promise.all([
        getAllattendance(),
        getAllEmployees(),
      ])

      // Include active employees and managers.
      // Exclude HR accounts.
      const eligibleEmployees = employeeData.filter((employee) => {
        const role = String(employee.role).trim().toLowerCase()

        return (
          employee.is_active === true &&
          (role === 'employee' || role === 'manager')
        )
      })

      setattendance(attendanceData)
      setEmployees(eligibleEmployees)
    } catch (err) {
      console.error('Error loading HR attendance:', err)
      setError('Unable to load attendance records. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchattendanceData()
  }, [])

  // Format datetime to time only
  const formatTime = (dateTime: string | null | undefined) => {
    if (!dateTime) return '—'

    return new Date(dateTime).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  // Get eligible employee and manager IDs
  const eligibleEmployeeIds = useMemo(() => {
    return new Set(
      employees.map((employee) => employee.employee_id)
    )
  }, [employees])

  // Total active employees and managers
  const totalEmployeesAndManagers = employees.length

  // Filter attendance by selected month, year and day
  const employeeattendance = useMemo(() => {
    const selectedMonthYear = `${selectedYear}-${selectedMonth}`

    return attendance.filter((record) => {
      const recordDate = record.attendance_date?.slice(0, 10)

      if (!recordDate) return false

      const matchesMonthYear =
        recordDate.slice(0, 7) === selectedMonthYear

      const matchesDay =
        selectedDay === 'all' ||
        recordDate.slice(8, 10) === selectedDay

      const matchesEmployee =
        eligibleEmployeeIds.has(record.employee_id)

      return matchesMonthYear && matchesDay && matchesEmployee
    })
  }, [
    attendance,
    selectedMonth,
    selectedYear,
    selectedDay,
    eligibleEmployeeIds,
  ])

  // Search and status filtering
  const filteredattendance = useMemo(() => {
    return employeeattendance.filter((record) => {
      const employee = employees.find(
        (item) => item.employee_id === record.employee_id
      )

      const search = searchTerm.toLowerCase()

      const matchesSearch =
        employee?.full_name.toLowerCase().includes(search) ||
        employee?.employee_code.toLowerCase().includes(search)

      const matchesStatus =
        statusFilter === 'all' ||
        record.status.toLowerCase() === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [
    employeeattendance,
    employees,
    searchTerm,
    statusFilter,
  ])

  // Attendance statistics
  const presentCount = employeeattendance.filter(
    (record) => record.status.toLowerCase() === 'present'
  ).length

  const absentCount = employeeattendance.filter(
    (record) => record.status.toLowerCase() === 'absent'
  ).length

  // Employees and managers without attendance records
  const notMarkedCount = employees.filter(
    (employee) =>
      !employeeattendance.some(
        (record) =>
          record.employee_id === employee.employee_id
      )
  ).length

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

  const months = [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
  ]

  const currentYear = new Date().getFullYear()

  const years = Array.from(
    { length: 7 },
    (_, index) => String(currentYear - 5 + index)
  )

  // Calculate days in selected month and year
  const daysInMonth = new Date(
    Number(selectedYear),
    Number(selectedMonth),
    0
  ).getDate()

  const days = Array.from(
    { length: daysInMonth },
    (_, index) => String(index + 1).padStart(2, '0')
  )

  const selectedMonthLabel = months.find(
    (month) => month.value === selectedMonth
  )?.label

  const selectedDateLabel =
    selectedDay === 'all'
      ? `${selectedMonthLabel} ${selectedYear}`
      : `${Number(selectedDay)} ${selectedMonthLabel} ${selectedYear}`

  return (
    <div className="space-y-6">

      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#173b70]">
            Attendance Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor and manage attendance across the company.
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
            className="rounded-lg bg-[#173d73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#24518d]"
          >
            + Mark attendance
          </button>
        </div>
      </div>

      {/* Month, Year and Day Filter */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#e5e9f0] bg-white px-6 py-5 shadow-sm">

        <div className="flex items-center gap-2">
          <CalendarDays
            size={20}
            className="text-[#173b70]"
          />

          <h2 className="text-sm font-semibold text-[#173b70]">
            Filter Attendance
          </h2>
        </div>

        {/* Month Dropdown */}
        <select
          value={selectedMonth}
          onChange={(e) => {
            setSelectedMonth(e.target.value)
            setSelectedDay('all')
          }}
          className="min-w-[130px] rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#173d73] focus:ring-2 focus:ring-blue-100"
        >
          {months.map((month) => (
            <option key={month.value} value={month.value}>
              {month.label}
            </option>
          ))}
        </select>

        {/* Year Dropdown */}
        <select
          value={selectedYear}
          onChange={(e) => {
            setSelectedYear(e.target.value)
            setSelectedDay('all')
          }}
          className="min-w-[90px] rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#173d73] focus:ring-2 focus:ring-blue-100"
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        {/* Day Dropdown */}
        <select
          value={selectedDay}
          onChange={(e) => setSelectedDay(e.target.value)}
          className="min-w-[110px] rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#173d73] focus:ring-2 focus:ring-blue-100"
        >
          <option value="all">All Days</option>

          {days.map((day) => (
            <option key={day} value={day}>
              {Number(day)}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-xl border border-[#e5e9f0] bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Total Employees &amp; Managers
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#173b70]">
            {totalEmployeesAndManagers}
          </h2>
        </div>

        <div className="rounded-xl border border-[#e5e9f0] bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Present 
          </p>

          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {presentCount}
          </h2>
        </div>

        <div className="rounded-xl border border-[#e5e9f0] bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Absent 
          </p>

          <h2 className="mt-2 text-3xl font-bold text-red-500">
            {absentCount}
          </h2>
        </div>

        <div className="rounded-xl border border-[#e5e9f0] bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Attendance Not Marked
          </p>

          <h2 className="mt-2 text-3xl font-bold text-amber-600">
            {notMarkedCount}
          </h2>
        </div>

      </div>

      {/* Company Attendance */}
      <div className="rounded-xl border border-[#e5e9f0] bg-white shadow-sm">

        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center">

          <div>
            <h2 className="text-lg font-semibold text-[#173b70]">
              Company Attendance
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Attendance records for {selectedDateLabel}.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search employee..."
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-700"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-700"
            >
              <option value="all">All Status</option>
              <option value="present">Present</option>
              <option value="half_day">Half Day</option>
              <option value="absent">Absent</option>
            </select>

          </div>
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
            No attendance records found for this selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">

              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Employee
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Employee Code
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Date
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Check In
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Check Out
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Status
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredattendance.map((record) => {
                  const employee = employees.find(
                    (item) =>
                      item.employee_id === record.employee_id
                  )

                  return (
                    <tr
                      key={record.attendance_id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 text-sm font-medium text-slate-800">
                        {employee?.full_name ||
                          `Employee #${record.employee_id}`}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {employee?.employee_code || '—'}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {record.attendance_date?.slice(0, 10) || '—'}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatTime(record.check_in)}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatTime(record.check_out)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(record.status)}`}
                        >
                          {record.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => openEditModal(record)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#173d73] hover:bg-blue-50"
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

      {/* Mark / Edit Attendance */}
      <AttendanceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={fetchattendanceData}
        employees={employees}
        selectedattendance={selectedattendance}
        selectedDate={selectedDate}
      />

    </div>
  )
}

export default HRattendance