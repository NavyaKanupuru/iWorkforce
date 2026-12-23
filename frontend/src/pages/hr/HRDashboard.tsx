
import { useEffect, useState } from 'react'
import {
  Users,
  UserRoundCheck,
  House,
  CalendarDays,
  Clock3,
  CircleAlert,
  ChevronLeft,
  ChevronRight,
  BriefcaseBusiness,
  Check,
  X,
  CheckCircle2,
  Coffee,
  LogIn,
  LogOut,
} from 'lucide-react'

import { getAllEmployees, getEmployeeById } from '../../services/employeeService'
import {
  getAllattendance,
  getMyattendance,
  checkIn,
  checkOut,
  type attendance,
} from '../../services/attendanceService'
import {
  getAllLeaveRequests,
  getAllLeaveTypes,
  hrReviewLeaveRequest,
  type LeaveRequest,
  type LeaveType,
} from '../../services/leaveService'
import {
  getAllWFHRequests,
  reviewWFHRequest,
  type WFHRequest,
} from '../../services/wfhServices'
import {
  getAllCompOffRequests,
  reviewCompOffRequest,
  type CompOffRequest,
} from '../../services/compOffService'
import {
  getCompanyHolidays,
  type CompanyHoliday,
} from '../../services/calendarService'
import { useAuth } from '../../hooks/useAuth'

interface Employee {
  employee_id: number
  full_name: string
  employee_code?: string
  designation?: string | null
  role?: string
  is_active?: boolean
}

type RequestKind = 'leave' | 'wfh' | 'comp-off'

interface TeamRequest {
  key: string
  id: number
  kind: RequestKind
  employeeId: number
  title: string
  start: string
  end: string
  days: number
  status: string
}

const ROUTES = {
  employees: '/hr/employees',
  attendance: '/hr/attendance',
  leave: '/hr/leave-management',
  calendar: '/hr/calendar',
  reports: '/hr/reports',
}

const getLocalDate = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')

const formatShort = (value: string) =>
  new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  })

const formatLong = (value: string) =>
  new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

const countDays = (start: string, end: string) => {
  const first = new Date(`${start.slice(0, 10)}T00:00:00`)
  const last = new Date(`${end.slice(0, 10)}T00:00:00`)

  return Math.max(
    1,
    Math.round((last.getTime() - first.getTime()) / 86400000) + 1
  )
}

const initialsOf = (name?: string) =>
  name
    ?.split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'EM'

const avatarColours = [
  'bg-blue-50 text-blue-600',
  'bg-violet-50 text-violet-600',
  'bg-emerald-50 text-emerald-600',
  'bg-amber-50 text-amber-600',
  'bg-rose-50 text-rose-600',
  'bg-teal-50 text-teal-600',
]

function HRDashboard() {
  const { user } = useAuth()

  const [employees, setEmployees] = useState<Employee[]>([])
  const [attendance, setattendance] = useState<attendance[]>([])
  const [myattendance, setMyattendance] = useState<attendance | null>(null)

  const [attendanceActionLoading, setattendanceActionLoading] = useState(false)
  const [attendanceMessage, setattendanceMessage] = useState('')

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
  const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
  const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])

  const [companyHolidays, setCompanyHolidays] = useState<CompanyHoliday[]>([])
  const [holidayLoading, setHolidayLoading] = useState(false)
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(
    getLocalDate(new Date())
  )

  const [managerName, setManagerName] = useState('')
  const [selectedDate, setSelectedDate] = useState(getLocalDate(new Date()))
  const [calendarMonth, setCalendarMonth] = useState(new Date())

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingKey, setProcessingKey] = useState<string | null>(null)

  const loadDashboard = async () => {
    setLoading(true)
    setError('')

    try {
      const [
        employeeResponse,
        attendanceResponse,
        myattendanceResponse,
        leaveResponse,
        wfhResponse,
        compOffResponse,
        leaveTypeResponse,
      ] = await Promise.all([
        getAllEmployees(),
        getAllattendance(),
        getMyattendance(),
        getAllLeaveRequests(),
        getAllWFHRequests(),
        getAllCompOffRequests(),
        getAllLeaveTypes(),
      ])

      setEmployees(employeeResponse)
      setattendance(attendanceResponse)

      const today = getLocalDate(new Date())

      setMyattendance(
        myattendanceResponse.find(
          (record) => record.attendance_date?.slice(0, 10) === today
        ) || null
      )

      setLeaveRequests(leaveResponse)
      setWfhRequests(wfhResponse)
      setCompOffRequests(compOffResponse)
      setLeaveTypes(leaveTypeResponse)
    } catch (err) {
      console.error('HR dashboard error:', err)
      setError('Unable to load dashboard information. Please try again.')
    } finally {
      setLoading(false)
    }

    if (user?.employee_id) {
      try {
        const employee = await getEmployeeById(user.employee_id)
        setManagerName(employee.full_name || '')
      } catch (err) {
        console.error('Unable to load HR profile:', err)
      }
    }
  }

  useEffect(() => {
    void loadDashboard()
  }, [user?.employee_id])

  // Load company holidays for the displayed calendar year.
  useEffect(() => {
    const loadCompanyHolidays = async () => {
      try {
        setHolidayLoading(true)

        const year = calendarMonth.getFullYear()
        const response = await getCompanyHolidays(year)

        setCompanyHolidays(
          response
            .filter((holiday) => holiday.is_active)
            .sort((a, b) =>
              a.holiday_date.localeCompare(b.holiday_date)
            )
        )
      } catch (err) {
        console.error('Unable to load company holidays:', err)
        setCompanyHolidays([])
      } finally {
        setHolidayLoading(false)
      }
    }

    void loadCompanyHolidays()
  }, [calendarMonth])

  // Automatically hide successful attendance messages after 5 seconds.
  useEffect(() => {
    if (!attendanceMessage) return

    const timer = window.setTimeout(() => {
      setattendanceMessage('')
    }, 5000)

    return () => window.clearTimeout(timer)
  }, [attendanceMessage])

  // Active employees, excluding HR accounts.
  const activeEmployees = employees.filter(
    (employee) => employee.is_active !== false
  )

  const workforceEmployees = activeEmployees.filter(
    (employee) => employee.role?.toLowerCase() !== 'hr'
  )

  const totalEmployees = workforceEmployees.length

  const todayRecords = attendance.filter(
    (record) => record.attendance_date?.slice(0, 10) === selectedDate
  )

  const markedEmployeeIds = new Set(
    todayRecords.map((record) => record.employee_id)
  )

  const employeesOnApprovedLeave = new Set(
    leaveRequests
      .filter(
        (leave) =>
          leave.status.toLowerCase() === 'approved' &&
          leave.start_date.slice(0, 10) <= selectedDate &&
          leave.end_date.slice(0, 10) >= selectedDate
      )
      .map((leave) => leave.employee_id)
  )

  const employeesOnWFH = new Set(
    wfhRequests
      .filter(
        (request) =>
          request.status.toLowerCase() === 'approved' &&
          request.start_date.slice(0, 10) <= selectedDate &&
          request.end_date.slice(0, 10) >= selectedDate
      )
      .map((request) => request.employee_id)
  )

  const onApprovedLeaveCount = workforceEmployees.filter(
    (employee) => employeesOnApprovedLeave.has(employee.employee_id)
  ).length

  const wfhCount = workforceEmployees.filter(
    (employee) => employeesOnWFH.has(employee.employee_id)
  ).length

  const availableToday = Math.max(
    totalEmployees - onApprovedLeaveCount,
    0
  )

  const attendanceNotMarked = workforceEmployees.filter(
    (employee) =>
      !markedEmployeeIds.has(employee.employee_id) &&
      !employeesOnApprovedLeave.has(employee.employee_id) &&
      !employeesOnWFH.has(employee.employee_id)
  ).length

  const pendingRequests: TeamRequest[] = [
    ...leaveRequests
      .filter((leave) => leave.status.toLowerCase() === 'pending')
      .map((leave) => ({
        key: `leave-${leave.leave_request_id}`,
        id: leave.leave_request_id,
        kind: 'leave' as const,
        employeeId: leave.employee_id,
        title:
          leaveTypes.find(
            (type) => type.leave_type_id === leave.leave_type_id
          )?.leave_name || 'Leave',
        start: leave.start_date,
        end: leave.end_date,
        days: leave.total_days,
        status: leave.status,
      })),

    ...wfhRequests
      .filter((request) => request.status.toLowerCase() === 'pending')
      .map((request) => ({
        key: `wfh-${request.wfh_request_id}`,
        id: request.wfh_request_id,
        kind: 'wfh' as const,
        employeeId: request.employee_id,
        title: 'WFH',
        start: request.start_date,
        end: request.end_date,
        days: countDays(request.start_date, request.end_date),
        status: request.status,
      })),

    ...compOffRequests
      .filter((request) => request.status.toLowerCase() === 'pending')
      .map((request) => ({
        key: `comp-off-${request.comp_off_request_id}`,
        id: request.comp_off_request_id,
        kind: 'comp-off' as const,
        employeeId: request.employee_id,
        title: 'Comp Off',
        start: request.requested_date,
        end: request.requested_date,
        days: Number(request.requested_days) || 1,
        status: request.status,
      })),
  ].sort((a, b) => a.start.localeCompare(b.start))

  const pendingTotal = pendingRequests.length

  const stats = [
    {
      title: 'Total Employees',
      value: totalEmployees,
      description: 'Across all departments',
      icon: Users,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-50',
    },
    {
      title: 'Available Today',
      value: availableToday,
      description: 'Including remote employees',
      icon: UserRoundCheck,
      iconColor: 'text-green-600',
      iconBg: 'bg-green-50',
    },
    {
      title: 'Working From Home',
      value: wfhCount,
      description: 'Approved remote work',
      icon: House,
      iconColor: 'text-violet-600',
      iconBg: 'bg-violet-50',
    },
    {
      title: 'On Approved Leave',
      value: onApprovedLeaveCount,
      description: 'Approved time off',
      icon: CalendarDays,
      iconColor: 'text-orange-600',
      iconBg: 'bg-orange-50',
    },
    {
      title: 'Pending Requests',
      value: pendingTotal,
      description: 'Awaiting your review',
      icon: Clock3,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-50',
    },
    {
      title: 'Attendance Not Marked',
      value: attendanceNotMarked,
      description: 'Excludes approved leave and WFH',
      icon: CircleAlert,
      iconColor: 'text-red-600',
      iconBg: 'bg-red-50',
    },
  ]

  const getEmployee = (employeeId: number) =>
    employees.find((employee) => employee.employee_id === employeeId)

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

  const statusStyle = (status: string) => {
    switch (status) {
      case 'present':
        return 'bg-blue-50 text-blue-700'
      case 'late':
        return 'bg-orange-50 text-orange-700'
      case 'half_day':
        return 'bg-violet-50 text-violet-700'
      case 'absent':
        return 'bg-red-50 text-red-700'
      default:
        return 'bg-slate-100 text-slate-600'
    }
  }

  const statusLabel = (status: string) =>
    status === 'present'
      ? 'Checked in'
      : status === 'half_day'
        ? 'Half day'
        : status.charAt(0).toUpperCase() + status.slice(1)

  const attendanceRows = [
    ...workforceEmployees
      .filter((employee) => markedEmployeeIds.has(employee.employee_id))
      .map((employee) => ({
        employee,
        record: todayRecords.find(
          (item) => item.employee_id === employee.employee_id
        ),
      })),
    ...workforceEmployees
      .filter((employee) => !markedEmployeeIds.has(employee.employee_id))
      .map((employee) => ({ employee, record: undefined })),
  ]

  const visibleRows = attendanceRows.slice(0, 6)

  const currentDate = getLocalDate(new Date())
  const hasCheckedIn = Boolean(myattendance?.check_in)
  const hasCheckedOut = Boolean(myattendance?.check_out)

  const handleSelfattendance = async (action: 'check-in' | 'check-out') => {
    try {
      setattendanceActionLoading(true)
      setattendanceMessage('')
      setError('')

      const updatedRecord =
        action === 'check-in' ? await checkIn() : await checkOut()

      setMyattendance(updatedRecord)

      setattendance((previous) => {
        const existingIndex = previous.findIndex(
          (record) => record.attendance_id === updatedRecord.attendance_id
        )

        if (existingIndex >= 0) {
          return previous.map((record) =>
            record.attendance_id === updatedRecord.attendance_id
              ? updatedRecord
              : record
          )
        }

        return [...previous, updatedRecord]
      })

      setattendanceMessage(
        action === 'check-in'
          ? 'Your check-in was recorded successfully.'
          : 'Your check-out was recorded successfully.'
      )
    } catch (err) {
      console.error(`HR ${action} error:`, err)
      setError(
        action === 'check-in'
          ? 'Unable to check in. Please try again.'
          : 'Unable to check out. Please try again.'
      )
    } finally {
      setattendanceActionLoading(false)
    }
  }

  const handleReview = async (
    request: TeamRequest,
    status: 'approved' | 'rejected'
  ) => {
    try {
      setProcessingKey(request.key)
      setError('')

      if (request.kind === 'leave') {
        await hrReviewLeaveRequest(request.id, status)
      } else if (request.kind === 'wfh') {
        await reviewWFHRequest(request.id, status)
      } else {
        await reviewCompOffRequest(request.id, status)
      }

      await loadDashboard()
    } catch (err) {
      console.error('Request review error:', err)
      setError('Unable to update this request. Please try again.')
    } finally {
      setProcessingKey(null)
    }
  }

  const allRequests: TeamRequest[] = [
    ...leaveRequests.map((leave) => ({
      key: `leave-${leave.leave_request_id}`,
      id: leave.leave_request_id,
      kind: 'leave' as const,
      employeeId: leave.employee_id,
      title:
        leaveTypes.find(
          (type) => type.leave_type_id === leave.leave_type_id
        )?.leave_name || 'Leave',
      start: leave.start_date,
      end: leave.end_date,
      days: leave.total_days,
      status: leave.status,
    })),

    ...wfhRequests.map((request) => ({
      key: `wfh-${request.wfh_request_id}`,
      id: request.wfh_request_id,
      kind: 'wfh' as const,
      employeeId: request.employee_id,
      title: 'WFH',
      start: request.start_date,
      end: request.end_date,
      days: countDays(request.start_date, request.end_date),
      status: request.status,
    })),

    ...compOffRequests.map((request) => ({
      key: `comp-off-${request.comp_off_request_id}`,
      id: request.comp_off_request_id,
      kind: 'comp-off' as const,
      employeeId: request.employee_id,
      title: 'Comp Off',
      start: request.requested_date,
      end: request.requested_date,
      days: Number(request.requested_days) || 1,
      status: request.status,
    })),
  ]

  // Calendar calculations.
  const calYear = calendarMonth.getFullYear()
  const calMonth = calendarMonth.getMonth()
  const calStart = (new Date(calYear, calMonth, 1).getDay() + 6) % 7
  const calDays = new Date(calYear, calMonth + 1, 0).getDate()
  const calCells = Math.ceil((calStart + calDays) / 7) * 7
  const todayString = getLocalDate(new Date())

  // Find holiday on the selected date.
  const selectedHoliday = companyHolidays.find(
    (holiday) =>
      holiday.holiday_date.slice(0, 10) === selectedCalendarDate
  )

  // Company holidays in the displayed year.
  const yearlyHolidays = companyHolidays.filter(
    (holiday) =>
      holiday.holiday_date.slice(0, 4) === String(calYear)
  )

  const recentActivity = allRequests
    .filter((request) => request.status.toLowerCase() !== 'pending')
    .sort((a, b) => b.start.localeCompare(a.start) || b.id - a.id)
    .slice(0, 4)

  const hour = new Date().getHours()
  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : 'Good evening'

  const firstName = managerName.split(' ')[0] || 'HR Team'

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1400px] space-y-7">
      {/* Dashboard heading */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold leading-tight tracking-tight text-slate-900">
            {greeting}, {firstName} 👋
          </h1>
          <p className="mt-2 text-base text-slate-500">
            Here’s your organization’s workforce at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-blue-800 focus:ring-2 focus:ring-blue-800/10"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* HR self attendance */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              My attendance
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Record your attendance for today ({formatLong(currentDate)}).
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              hasCheckedOut
                ? 'bg-green-50 text-green-700'
                : hasCheckedIn
                  ? 'bg-blue-50 text-blue-700'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            {hasCheckedOut
              ? 'Day completed'
              : hasCheckedIn
                ? 'Checked in'
                : 'Not checked in'}
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Check-in time
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-900">
                {formatTime(myattendance?.check_in || null)}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Check-out time
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-900">
                {formatTime(myattendance?.check_out || null)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleSelfattendance('check-in')}
              disabled={attendanceActionLoading || hasCheckedIn}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15396B] px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogIn size={17} />
              {attendanceActionLoading && !hasCheckedIn
                ? 'Please wait...'
                : 'Check In'}
            </button>

            <button
              type="button"
              onClick={() => void handleSelfattendance('check-out')}
              disabled={attendanceActionLoading || !hasCheckedIn || hasCheckedOut}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#15396B] bg-white px-5 py-3 text-sm font-medium text-[#15396B] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={17} />
              {attendanceActionLoading && hasCheckedIn && !hasCheckedOut
                ? 'Please wait...'
                : 'Check Out'}
            </button>
          </div>
        </div>

        {attendanceMessage && (
          <p className="mt-4 text-sm text-green-700">
            {attendanceMessage}
          </p>
        )}
      </section>

      {/* Statistics cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm text-slate-500">{stat.title}</p>

                <div className={`shrink-0 rounded-lg p-2 ${stat.iconBg}`}>
                  <Icon size={19} className={stat.iconColor} />
                </div>
              </div>

              <p className="mt-2 text-4xl font-semibold tracking-tight text-slate-900">
                {loading ? '...' : stat.value}
              </p>

              <p className="mt-1.5 text-sm text-slate-500">
                {stat.description}
              </p>
            </div>
          )
        })}
      </div>

      {/* Workforce attendance overview */}
      <div className="grid grid-cols-1 gap-6">
        <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
            <div>
              <h2 className="text-lg font-medium text-slate-900">
                Workforce attendance overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
                  'en-IN',
                  {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  }
                )} · All departments
              </p>
            </div>

            <a
              href={ROUTES.attendance}
              className="flex shrink-0 items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
            >
              View all <ChevronRight size={16} />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs text-slate-500">
                  <th className="px-5 py-3.5 font-medium">Employee</th>
                  <th className="px-5 py-3.5 font-medium">Check-in</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 text-right font-medium">
                    Work mode
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visibleRows.map(({ employee, record }, index) => {
                  const absent = employeesOnApprovedLeave.has(
                    employee.employee_id
                  )
                  const remote = employeesOnWFH.has(employee.employee_id)

                  return (
                    <tr
                      key={employee.employee_id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarColours[index % avatarColours.length]}`}
                          >
                            {initialsOf(employee.full_name)}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {employee.full_name}
                            </p>
                            <p className="mt-0.5 truncate text-sm text-slate-500">
                              {employee.designation || 'Employee'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                        {record ? formatTime(record.check_in) : '—'}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${
                            record
                              ? statusStyle(record.status)
                              : absent
                                ? 'bg-orange-50 text-orange-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {record
                            ? statusLabel(record.status)
                            : absent
                              ? 'On Leave'
                              : 'Not Marked'}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right text-sm text-slate-500">
                        {absent && !record ? (
                          '—'
                        ) : record || remote ? (
                          <span className="inline-flex items-center justify-end gap-2">
                            {remote ? (
                              <House size={15} />
                            ) : (
                              <BriefcaseBusiness size={15} />
                            )}
                            {remote ? 'Home' : 'Office'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  )
                })}

                {!loading && visibleRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-12 text-center text-sm text-slate-500"
                    >
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {loading && (
            <p className="p-6 text-center text-sm text-slate-500">
              Loading attendance...
            </p>
          )}

          <div className="mt-auto flex items-center justify-between gap-4 border-t border-slate-200 px-6 py-4 text-sm">
            <span className="text-slate-500">
              Showing {visibleRows.length} of {workforceEmployees.length} employees
            </span>

            <a
              href={ROUTES.employees}
              className="flex items-center gap-1 font-medium text-blue-600 hover:underline"
            >
              View team <ChevronRight size={16} />
            </a>
          </div>
        </section>
      </div>

      {/* Pending requests and Company Holiday Calendar */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.7fr_1fr]">
        {/* Pending requests */}
        <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
            <div>
              <h2 className="text-lg font-medium text-slate-900">
                Pending requests
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {pendingTotal} {pendingTotal === 1 ? 'request' : 'requests'} waiting
                for your decision
              </p>
            </div>

            <a
              href={ROUTES.leave}
              className="flex shrink-0 items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
            >
              View all <ChevronRight size={16} />
            </a>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-500">
              No pending requests right now.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/60 text-xs text-slate-500">
                    <th className="px-5 py-3.5 font-medium">Employee</th>
                    <th className="px-5 py-3.5 font-medium">Request details</th>
                    <th className="px-5 py-3.5 font-medium">Status</th>
                    <th className="px-5 py-3.5 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {pendingRequests.slice(0, 4).map((request, index) => {
                    const employee = getEmployee(request.employeeId)
                    const busy = processingKey === request.key

                    return (
                      <tr
                        key={request.key}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarColours[(index + 1) % avatarColours.length]}`}
                            >
                              {initialsOf(employee?.full_name)}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {employee?.full_name ||
                                  `Employee #${request.employeeId}`}
                              </p>
                              <p className="mt-0.5 truncate text-sm text-slate-500">
                                {employee?.employee_code ||
                                  employee?.designation ||
                                  'Employee'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-slate-900">
                            {request.title}
                          </p>
                          <p className="mt-0.5 text-sm text-slate-500">
                            {request.start.slice(0, 10) === request.end.slice(0, 10)
                              ? formatShort(request.start)
                              : `${formatShort(request.start)} – ${formatShort(request.end)}`}
                            {' '}· {request.days}{' '}
                            {request.days === 1 ? 'day' : 'days'}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            Pending
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => void handleReview(request, 'approved')}
                              disabled={busy}
                              aria-label="Approve request"
                              className="rounded-lg border border-green-200 bg-green-50 p-2 text-green-600 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Check size={18} />
                            </button>

                            <button
                              onClick={() => void handleReview(request, 'rejected')}
                              disabled={busy}
                              aria-label="Reject request"
                              className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <X size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Company Holiday Calendar */}
        <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-5">
            <div>
              <h2 className="text-lg font-medium text-slate-900">
                Company Holiday Calendar
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Company holidays and weekly weekends
              </p>
            </div>

            <a
              href={ROUTES.calendar}
              className="flex shrink-0 items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
            >
              View all <ChevronRight size={16} />
            </a>
          </div>

          <div className="p-5">
            {/* Month navigation */}
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-medium text-slate-900">
                {calendarMonth.toLocaleDateString('en-IN', {
                  month: 'long',
                  year: 'numeric',
                })}
              </h3>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCalendarMonth(new Date(calYear, calMonth - 1, 1))
                  }}
                  aria-label="Previous month"
                  className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCalendarMonth(new Date(calYear, calMonth + 1, 1))
                  }}
                  aria-label="Next month"
                  className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-y-2 text-center">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
                <div
                  key={`${day}-${index}`}
                  className={`pb-2 text-xs font-medium ${
                    index >= 5 ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {day}
                </div>
              ))}

              {Array.from({ length: calCells }, (_, index) => {
                const dayNumber = index - calStart + 1

                if (dayNumber < 1 || dayNumber > calDays) {
                  return (
                    <div
                      key={`empty-${index}`}
                      className="flex h-11 items-center justify-center"
                    />
                  )
                }

                const date = new Date(calYear, calMonth, dayNumber)
                const dateString = getLocalDate(date)
                const isToday = dateString === todayString
                const isSelected = dateString === selectedCalendarDate
                const isWeekend = date.getDay() === 0 || date.getDay() === 6

                const holiday = companyHolidays.find(
                  (item) => item.holiday_date.slice(0, 10) === dateString
                )

                return (
                  <button
                    type="button"
                    key={dateString}
                    onClick={() => setSelectedCalendarDate(dateString)}
                    title={
                      holiday
                        ? holiday.holiday_name
                        : isWeekend
                          ? 'Weekend'
                          : formatLong(dateString)
                    }
                    className={`relative mx-auto flex h-10 w-10 flex-col items-center justify-center rounded-lg text-sm transition ${
                      holiday
                        ? 'bg-[#15396B] font-semibold text-white hover:bg-blue-900'
                        : isSelected
                          ? 'bg-blue-100 font-semibold text-[#15396B]'
                          : isToday
                            ? 'border-2 border-[#15396B] font-semibold text-[#15396B]'
                            : isWeekend
                              ? 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                              : 'text-slate-800 hover:bg-blue-50'
                    }`}
                  >
                    {dayNumber}

                    {holiday && (
                      <span className="absolute bottom-1 h-1 w-1 rounded-full bg-white" />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Calendar legend */}
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#15396B]" />
                Company holiday
              </span>

              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />
                Weekend
              </span>

              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border-2 border-[#15396B]" />
                Today
              </span>
            </div>

            {/* Selected date information */}
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Selected date
              </p>

              <p className="mt-1 text-sm font-semibold text-slate-900">
                {formatLong(selectedCalendarDate)}
              </p>

              {selectedHoliday ? (
                <div className="mt-3">
                  <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-[#15396B]">
                    Company holiday
                  </span>

                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {selectedHoliday.holiday_name}
                  </p>

                  {selectedHoliday.holiday_type && (
                    <p className="mt-1 text-xs text-slate-500">
                      Type: {selectedHoliday.holiday_type}
                    </p>
                  )}

                  {selectedHoliday.description && (
                    <p className="mt-2 text-sm text-slate-600">
                      {selectedHoliday.description}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  {new Date(`${selectedCalendarDate}T00:00:00`).getDay() === 0 ||
                  new Date(`${selectedCalendarDate}T00:00:00`).getDay() === 6
                    ? 'Weekly weekend. Saturday and Sunday are non-working days.'
                    : 'No company holiday on this date.'}
                </p>
              )}
            </div>

            {/* Yearly holiday list */}
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Company holidays in {calYear}
              </h3>

              {holidayLoading ? (
                <p className="mt-3 text-sm text-slate-500">
                  Loading holidays...
                </p>
              ) : yearlyHolidays.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No company holidays found for {calYear}.
                </p>
              ) : (
                <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                  {yearlyHolidays.map((holiday) => (
                    <button
                      type="button"
                      key={holiday.holiday_id}
                      onClick={() => {
                        const holidayDate = holiday.holiday_date.slice(0, 10)
                        setSelectedCalendarDate(holidayDate)

                        const date = new Date(`${holidayDate}T00:00:00`)
                        setCalendarMonth(
                          new Date(date.getFullYear(), date.getMonth(), 1)
                        )
                      }}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition hover:border-blue-200 hover:bg-blue-50 ${
                        holiday.holiday_date.slice(0, 10) === selectedCalendarDate
                          ? 'border-blue-300 bg-blue-50'
                          : 'border-slate-100 bg-white'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-800">
                          {holiday.holiday_name}
                        </span>

                        {holiday.holiday_type && (
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {holiday.holiday_type}
                          </span>
                        )}
                      </span>

                      <span className="shrink-0 text-xs font-medium text-[#15396B]">
                        {formatShort(holiday.holiday_date)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Recent activity */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-medium text-slate-900">
            Recent activity
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            The latest updates, all in one place
          </p>
        </div>

        {recentActivity.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            No recent activity yet.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-x-6 gap-y-6 p-6 sm:grid-cols-2 xl:grid-cols-4">
            {recentActivity.map((request) => {
              const approved = request.status.toLowerCase() === 'approved'
              const employee = getEmployee(request.employeeId)

              return (
                <li
                  key={request.key}
                  className="flex min-w-0 items-start gap-3"
                >
                  <div
                    className={`shrink-0 rounded-full p-2 ${
                      !approved
                        ? 'bg-slate-100 text-slate-500'
                        : request.kind === 'leave'
                          ? 'bg-green-50 text-green-600'
                          : request.kind === 'wfh'
                            ? 'bg-violet-50 text-violet-600'
                            : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    {request.kind === 'comp-off' ? (
                      <Coffee size={18} />
                    ) : (
                      <CheckCircle2 size={18} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {request.title} {request.status.toLowerCase()}
                    </p>

                    <p className="truncate text-sm text-slate-500">
                      {employee?.full_name ||
                        `Employee #${request.employeeId}`}
                      {' '}· {request.days}{' '}
                      {request.days === 1 ? 'day' : 'days'}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-400">
                      {formatLong(request.start)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

export default HRDashboard