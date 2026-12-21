
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  House,
  LogIn,
  LogOut,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react'

import {
  getMyattendance,
  checkIn,
  checkOut,
  type attendance,
} from '../../services/attendanceService'

import { useAuth } from '../../hooks/useAuth'
import { getEmployeeById } from '../../services/employeeService'

import {
  getEmployeeLeaveRequests,
  getAllLeaveTypes,
  getMyLeaveBalance,
  type LeaveRequest,
  type LeaveType,
  type EmployeeLeaveBalance,
} from '../../services/leaveService'

import {
  getEmployeeWFHRequests,
  type WFHRequest,
} from '../../services/wfhServices'

import {
  getEmployeeCompOffRequests,
  getEmployeeCompOffBalance,
  type CompOffRequest,
  type CompOffBalance,
} from '../../services/compOffService'

import {
  getCompanyHolidays,
  type CompanyHoliday,
} from '../../services/calendarService'


const getLocalDate = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')


const formatLongDate = (date: string) =>
  new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })


const isInactive = (status: string) =>
  ['rejected', 'cancelled'].includes(status.toLowerCase())


type TimeOffItem = {
  id: string
  kind: 'leave' | 'wfh' | 'comp-off'
  title: string
  start: string
  end: string
  status: string
}


const EmployeeDashboard = () => {
  const { user } = useAuth()

  const [employeeName, setEmployeeName] = useState('')

  const [leaves, setLeaves] = useState<LeaveRequest[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])

  // Leave balance
  const [leaveBalances, setLeaveBalances] = useState<EmployeeLeaveBalance[]>([])

  const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
  const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])
  const [compOffBalance, setCompOffBalance] = useState<CompOffBalance | null>(null)

  // Calendar
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [companyHolidays, setCompanyHolidays] = useState<CompanyHoliday[]>([])

  const [attendance, setattendance] = useState<attendance | null>(null)

  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')

  const today = new Date()

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const formattedDate = today.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })


  // Load today's attendance
  const loadattendance = async () => {
    try {
      setError('')
      setLoading(true)

      const records = await getMyattendance()

      const todayRecord = records.find(
        (record) => record.attendance_date?.slice(0, 10) === todayString
      )

      setattendance(todayRecord || null)

    } catch (err: any) {
      console.error('Failed to load attendance:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to load attendance. Please try again.'
      )

    } finally {
      setLoading(false)
    }
  }


  useEffect(() => {
    loadattendance()
  }, [])


  // Load dashboard overview
  const loadOverview = async () => {
    if (!user?.employee_id) return

    const [
      leaveResult,
      typeResult,
      leaveBalanceResult,
      wfhResult,
      compOffResult,
      balanceResult,
      employeeResult,
    ] = await Promise.allSettled([

      getEmployeeLeaveRequests(user.employee_id),

      getAllLeaveTypes(),

      getMyLeaveBalance(),

      getEmployeeWFHRequests(user.employee_id),

      getEmployeeCompOffRequests(user.employee_id),

      getEmployeeCompOffBalance(user.employee_id),

      getEmployeeById(user.employee_id),

    ])


    if (leaveResult.status === 'fulfilled') {
      setLeaves(leaveResult.value)
    } else {
      console.error('Failed to load leave requests:', leaveResult.reason)
    }


    if (typeResult.status === 'fulfilled') {
      setLeaveTypes(typeResult.value)
    } else {
      console.error('Failed to load leave types:', typeResult.reason)
    }


    if (leaveBalanceResult.status === 'fulfilled') {
      setLeaveBalances(leaveBalanceResult.value)
    } else {
      console.error(
        'Failed to load employee leave balances:',
        leaveBalanceResult.reason
      )
    }


    if (wfhResult.status === 'fulfilled') {
      setWfhRequests(wfhResult.value)
    }

    if (compOffResult.status === 'fulfilled') {
      setCompOffRequests(compOffResult.value)
    }

    if (balanceResult.status === 'fulfilled') {
      setCompOffBalance(balanceResult.value)
    }

    if (employeeResult.status === 'fulfilled') {
      setEmployeeName(employeeResult.value.full_name || '')
    }
  }


  useEffect(() => {
    void loadOverview()
  }, [user?.employee_id])


  // Load company holidays for the displayed calendar year
  useEffect(() => {
    const loadCompanyHolidays = async () => {
      try {
        const holidays = await getCompanyHolidays(
          calendarMonth.getFullYear()
        )

        setCompanyHolidays(
          holidays.filter((holiday) => holiday.is_active)
        )
      } catch (err) {
        console.error('Failed to load company holidays:', err)
      }
    }

    void loadCompanyHolidays()
  }, [calendarMonth.getFullYear()])


  // Get Casual Leave balance
  const casualLeaveBalance = leaveBalances.find(
    (item) => item.leave_name.trim().toLowerCase() === 'casual leave'
  )

  // Get Sick Leave balance
  const sickLeaveBalance = leaveBalances.find(
    (item) => item.leave_name.trim().toLowerCase() === 'sick leave'
  )

  // Comp-Off available balance
  const compOffAvailable = compOffBalance
    ? Number(compOffBalance.granted_days) -
    Number(compOffBalance.used_days)
    : 0


  // Get leave type name
  const getLeaveName = (leaveTypeId: number) =>
    leaveTypes.find((type) => type.leave_type_id === leaveTypeId)
      ?.leave_name || 'Leave'


  // Combine all time-off requests
  const timeOffItems: TimeOffItem[] = [

    ...leaves.map((item) => ({
      id: `leave-${item.leave_request_id}`,
      kind: 'leave' as const,
      title: getLeaveName(item.leave_type_id),
      start: item.start_date,
      end: item.end_date,
      status: item.status,
    })),

    ...wfhRequests.map((item) => ({
      id: `wfh-${item.wfh_request_id}`,
      kind: 'wfh' as const,
      title: 'WFH',
      start: item.start_date,
      end: item.end_date,
      status: item.status,
    })),

    ...compOffRequests.map((item) => ({
      id: `comp-off-${item.comp_off_request_id}`,
      kind: 'comp-off' as const,
      title: 'Comp Off',
      start: item.requested_date,
      end: item.requested_date,
      status: item.status,
    })),

  ]


  // Upcoming requests
  const upcomingItems = timeOffItems
    .filter(
      (item) =>
        !isInactive(item.status) && item.end.slice(0, 10) >= todayString
    )
    .sort((a, b) => a.start.localeCompare(b.start))


  // Calendar markers
  const calendarMarks: Record<string, string[]> = {}

  const addMark = (date: string, colour: string) => {
    const key = date.slice(0, 10)

    calendarMarks[key] = calendarMarks[key] || []

    if (!calendarMarks[key].includes(colour)) {
      calendarMarks[key].push(colour)
    }
  }


  // Add company holiday markers
  companyHolidays.forEach((holiday) => {
    addMark(holiday.holiday_date, 'bg-red-500')
  })


  // Add leave, WFH and Comp-Off markers
  timeOffItems.forEach((item) => {

    if (isInactive(item.status)) return

    const pending = item.status.toLowerCase() === 'pending'

    const colour = pending
      ? 'bg-amber-500'
      : item.kind === 'leave'
        ? 'bg-green-600'
        : item.kind === 'wfh'
          ? 'bg-violet-500'
          : 'bg-blue-600'

    const cursor = new Date(`${item.start.slice(0, 10)}T00:00:00`)

    const last = new Date(`${item.end.slice(0, 10)}T00:00:00`)

    for (; cursor <= last; cursor.setDate(cursor.getDate() + 1)) {
      addMark(getLocalDate(cursor), colour)
    }

  })


  const calYear = calendarMonth.getFullYear()
  const calMonth = calendarMonth.getMonth()

  const calStart = (new Date(calYear, calMonth, 1).getDay() + 6) % 7

  const calDays = new Date(calYear, calMonth + 1, 0).getDate()

  const calCells = Math.ceil((calStart + calDays) / 7) * 7


  const firstName = employeeName.split(' ')[0]


  // Check-in
  const handleCheckIn = async () => {
    try {
      setActionLoading(true)
      setError('')

      const result = await checkIn()

      setattendance(result)

    } catch (err: any) {
      console.error('Check-in failed:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to check in. Please try again.'
      )

    } finally {
      setActionLoading(false)
    }
  }


  // Check-out
  const handleCheckOut = async () => {
    try {
      setActionLoading(true)
      setError('')

      const result = await checkOut()

      setattendance(result)

    } catch (err: any) {
      console.error('Check-out failed:', err)

      setError(
        err.response?.data?.detail ||
        'Unable to check out. Please try again.'
      )

    } finally {
      setActionLoading(false)
    }
  }


  // Format time
  const formatTime = (time: string | null) => {
    if (!time) return '—'

    const parsedDate = time.includes('T')
      ? new Date(time)
      : new Date(`2000-01-01T${time}`)

    if (isNaN(parsedDate.getTime())) return '—'

    return parsedDate.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }


  const hasCheckedIn = Boolean(attendance?.check_in)

  const hasCheckedOut = Boolean(attendance?.check_out)


  return (
    <div className="w-full min-w-0">

      {/* Page header */}
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">

        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-slate-900">
            {firstName
              ? `Hello, ${firstName} 👋`
              : 'Welcome to your workspace 👋'}
          </h1>

          <p className="mt-1.5 text-[15px] text-slate-500">
            Here's an overview of your workday.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm">
          <CalendarDays size={17} className="text-[#15396B]" />
          {formattedDate}
        </div>

      </div>


      {/* Today's attendance */}
      <section className="mb-5 rounded-xl bg-[#173B70] p-7 text-white shadow-sm sm:p-8">

        <p className="text-xs font-medium tracking-wide text-blue-200">
          TODAY'S attendance
        </p>

        <div className="mt-4 flex flex-col justify-between gap-6 xl:flex-row xl:items-center">

          <div className="min-w-0">

            <h2 className="text-2xl font-semibold sm:text-[28px]">
              {loading
                ? 'Loading attendance...'
                : hasCheckedOut
                  ? 'Your workday is completed!'
                  : hasCheckedIn
                    ? 'Your workday is in progress!'
                    : 'Ready to start your day?'}
            </h2>

            <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-10">

              <div>
                <p className="text-sm text-blue-200">Check-in time</p>
                <p className="mt-1 text-lg font-semibold">
                  {formatTime(attendance?.check_in || null)}
                </p>
              </div>

              <div>
                <p className="text-sm text-blue-200">Check-out time</p>
                <p className="mt-1 text-lg font-semibold">
                  {formatTime(attendance?.check_out || null)}
                </p>
              </div>

              <div>
                <p className="text-sm text-blue-200">Status</p>
                <p className="mt-1 text-lg font-semibold capitalize">
                  {attendance?.status?.replace('_', ' ') || 'Not Marked'}
                </p>
              </div>

            </div>
          </div>


          <div className="flex flex-wrap gap-3 xl:shrink-0">

            <button
              onClick={handleCheckIn}
              disabled={loading || actionLoading || hasCheckedIn}
              className="flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-medium text-[#15396B] shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogIn size={18} />
              {actionLoading && !hasCheckedIn
                ? 'Checking In...'
                : 'Check In'}
            </button>

            <button
              onClick={handleCheckOut}
              disabled={
                loading || actionLoading || !hasCheckedIn || hasCheckedOut
              }
              className="flex items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-6 py-3 text-sm font-medium text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={18} />
              {actionLoading && hasCheckedIn && !hasCheckedOut
                ? 'Checking Out...'
                : 'Check Out'}
            </button>

          </div>

        </div>


        {error && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-100 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          onClick={loadattendance}
          disabled={loading || actionLoading}
          className="mt-5 flex items-center gap-2 text-sm text-blue-200 transition hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={15} />
          Refresh attendance
        </button>

      </section>


      {/* Summary cards */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          title="Comp-Off Balance"
          value={String(compOffAvailable)}
          subtitle={
            compOffBalance
              ? `${compOffBalance.granted_days} granted · ${compOffBalance.used_days} used`
              : 'Days available'
          }
          icon={<Coffee size={20} />}
          iconColor="bg-violet-50 text-violet-600"
        />

        <SummaryCard
          title="Casual Leave Balance"
          value={String(Number(casualLeaveBalance?.available_days ?? 0))}
          subtitle={
            casualLeaveBalance
              ? `${casualLeaveBalance.allocated_days} allocated · ${casualLeaveBalance.used_days} used`
              : 'No balance available'
          }
          icon={<CalendarDays size={20} />}
          iconColor="bg-blue-50 text-blue-600"
        />

        <SummaryCard
          title="Sick Leave Balance"
          value={String(Number(sickLeaveBalance?.available_days ?? 0))}
          subtitle={
            sickLeaveBalance
              ? `${sickLeaveBalance.allocated_days} allocated · ${sickLeaveBalance.used_days} used`
              : 'No balance available'
          }
          icon={<Clock size={20} />}
          iconColor="bg-emerald-50 text-emerald-600"
        />

        <SummaryCard
          title="Upcoming Requests"
          value={String(upcomingItems.length)}
          subtitle="Approved and pending"
          icon={<RefreshCw size={20} />}
          iconColor="bg-amber-50 text-amber-600"
        />

      </div>


      {/* Leave balance breakdown */}
      <section className="mb-7 rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-medium text-slate-900">
            Leave balance details
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your available leave balance by leave type
          </p>
        </div>

        {leaveBalances.length === 0 ? (

          <div className="px-6 py-8 text-center text-sm text-slate-500">
            No leave balance records available for this year.
          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[500px] text-left">

              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Leave Type</th>
                  <th className="px-6 py-4 font-medium">Allocated</th>
                  <th className="px-6 py-4 font-medium">Used</th>
                  <th className="px-6 py-4 font-medium">Available</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {leaveBalances.map((item) => (

                  <tr key={item.leave_type_id}>

                    <td className="px-6 py-4 text-sm font-medium text-slate-800">
                      {item.leave_name}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {Number(item.allocated_days)}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {Number(item.used_days)}
                    </td>

                    <td className="px-6 py-4 text-sm font-semibold text-green-700">
                      {Number(item.available_days)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>


      {/* Quick actions */}
      <section className="mb-7">

        <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

          <QuickAction
            title="Apply for leave"
            description="Time to recharge"
            icon={<CalendarDays size={22} />}
            color="bg-blue-50 text-blue-600"
            href="/employee/apply-leave"
          />

          <QuickAction
            title="Work from home"
            description="Plan a remote workday"
            icon={<House size={22} />}
            color="bg-violet-50 text-violet-600"
            href="/employee/wfh"
          />

          <QuickAction
            title="Request Comp Off"
            description="Your extra effort, recognised"
            icon={<Coffee size={22} />}
            color="bg-emerald-50 text-emerald-600"
            href="/employee/comp-off"
          />

        </div>

      </section>


      {/* Upcoming time off + personal calendar */}
      <div className="mb-7 grid grid-cols-1 gap-5 xl:grid-cols-[1.2fr_0.8fr]">

        <section className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">

            <div>
              <h2 className="text-lg font-medium text-slate-900">
                Upcoming time off
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your leave and remote work plans
              </p>
            </div>

            <a
              href="/employee/calendar"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
            >
              View all
              <ChevronRight size={16} />
            </a>

          </div>


          {upcomingItems.length === 0 ? (

            <div className="flex flex-1 items-center justify-center px-6 py-12 text-center text-sm text-slate-500">
              No upcoming leave or remote work.
            </div>

          ) : (

            <ul className="divide-y divide-slate-100">

              {upcomingItems.slice(0, 5).map((item) => {

                const pending = item.status.toLowerCase() === 'pending'

                const sameDay =
                  item.start.slice(0, 10) === item.end.slice(0, 10)

                return (

                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-6 py-4"
                  >

                    <div className="flex min-w-0 items-center gap-4">

                      <div
                        className={`shrink-0 rounded-lg p-2.5 ${item.kind === 'leave'
                            ? 'bg-blue-50 text-blue-600'
                            : item.kind === 'wfh'
                              ? 'bg-violet-50 text-violet-600'
                              : 'bg-emerald-50 text-emerald-600'
                          }`}
                      >

                        {item.kind === 'comp-off' ? (
                          <Coffee size={18} />
                        ) : (
                          <CalendarDays size={18} />
                        )}

                      </div>


                      <div className="min-w-0">

                        <p className="truncate font-medium text-slate-900">
                          {item.title}
                        </p>

                        <p className="truncate text-sm text-slate-500">
                          {sameDay
                            ? formatLongDate(item.start)
                            : `${formatLongDate(item.start)} – ${formatLongDate(item.end)}`}
                        </p>

                      </div>

                    </div>


                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium capitalize ${pending
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-green-50 text-green-700'
                        }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {item.status}
                    </span>

                  </li>

                )

              })}

            </ul>

          )}

        </section>


        {/* Personal calendar */}
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">

            <div>
              <h2 className="text-lg font-medium text-slate-900">
                Personal calendar
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {calendarMonth.toLocaleDateString('en-IN', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>


            <div className="flex shrink-0 items-center gap-1">

              <button
                onClick={() =>
                  setCalendarMonth(new Date(calYear, calMonth - 1, 1))
                }
                aria-label="Previous month"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                onClick={() =>
                  setCalendarMonth(new Date(calYear, calMonth + 1, 1))
                }
                aria-label="Next month"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
              >
                <ChevronRight size={18} />
              </button>

              <a
                href="/employee/calendar"
                className="ml-2 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
              >
                View all
              </a>

            </div>

          </div>


          <div className="p-5 sm:p-6">

            <div className="grid grid-cols-7 gap-y-1.5 text-center">

              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (

                <div
                  key={`${day}-${index}`}
                  className="pb-2 text-xs font-medium text-slate-500"
                >
                  {day}
                </div>

              ))}


              {Array.from({ length: calCells }, (_, index) => {

                const dayNumber = index - calStart + 1

                if (dayNumber < 1 || dayNumber > calDays) {
                  return <div key={`empty-${index}`} className="h-11" />
                }

                const date = new Date(calYear, calMonth, dayNumber)

                const dateString = getLocalDate(date)

                const isToday = dateString === todayString

                const isWeekend =
                  date.getDay() === 0 || date.getDay() === 6

                const marks = calendarMarks[dateString] || []

                // Find company holiday names for this date
                const holidayNames = companyHolidays
                  .filter(
                    (holiday) =>
                      holiday.holiday_date.slice(0, 10) === dateString
                  )
                  .map((holiday) => holiday.holiday_name)

                const holidayTitle = holidayNames.join(', ')


                return (

                  <div
                    key={dateString}
                    title={holidayTitle || undefined}
                    className="flex h-11 flex-col items-center justify-start"
                  >

                    <span
                      title={holidayTitle || undefined}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm ${isToday
                          ? 'bg-[#15396B] font-semibold text-white'
                          : isWeekend
                            ? 'text-slate-400'
                            : 'text-slate-700'
                        }`}
                    >
                      {dayNumber}
                    </span>


                    <span className="mt-0.5 flex h-1.5 gap-0.5">

                      {marks.slice(0, 3).map((colour) => (

                        <span
                          key={colour}
                          className={`h-1.5 w-1.5 rounded-full ${colour}`}
                        />

                      ))}

                    </span>

                  </div>

                )

              })}

            </div>


            {/* Calendar legend */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-600" />
                Approved leave
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                Approved WFH
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Pending
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                Comp Off
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                Company Holiday
              </span>

            </div>

          </div>

        </section>

      </div>

    </div>
  )
}


// Summary card component
interface SummaryCardProps {
  title: string
  value: string
  subtitle: string
  icon: React.ReactNode
  iconColor: string
}


const SummaryCard = ({
  title,
  value,
  subtitle,
  icon,
  iconColor,
}: SummaryCardProps) => (

  <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md">

    <div className="flex items-start justify-between gap-2">

      <p className="text-sm text-slate-500">
        {title}
      </p>

      <div className={`shrink-0 rounded-lg p-2.5 ${iconColor}`}>
        {icon}
      </div>

    </div>

    <h3 className="mt-2 text-[34px] font-semibold tracking-tight text-slate-900">
      {value}
    </h3>

    <p className="mt-1 text-sm text-slate-500">
      {subtitle}
    </p>

  </div>

)


// Quick action component
interface QuickActionProps {
  title: string
  description: string
  icon: React.ReactNode
  color: string
  href: string
}


const QuickAction = ({
  title,
  description,
  icon,
  color,
  href,
}: QuickActionProps) => (

  <a
    href={href}
    className="group flex min-w-0 items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173B70]/40"
  >

    <div className="flex min-w-0 items-center gap-4">

      <div className={`shrink-0 rounded-lg p-3 ${color}`}>
        {icon}
      </div>

      <div className="min-w-0">

        <h3 className="font-semibold text-slate-900">
          {title}
        </h3>

        <p className="mt-0.5 text-sm text-slate-500">
          {description}
        </p>

      </div>

    </div>

    <ArrowUpRight
      size={18}
      className="shrink-0 text-slate-400 transition group-hover:text-slate-600"
    />

  </a>

)


export default EmployeeDashboard