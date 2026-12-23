
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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

import api from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { getEmployeeById } from '../../services/employeeService'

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
    managerReviewLeaveRequest,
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


const ROUTES = {
    employees: '/manager/employees',
    attendance: '/manager/attendance',
    leaveApprovals: '/manager/leave-approvals',
}

interface Employee {
    employee_id: number
    full_name: string
    employee_code?: string
    designation?: string
    role?: string
    is_active?: boolean
    reporting_manager_id?: number | null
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

const getLocalDate = (date: Date) =>
    [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-')

const getTodayIST = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date())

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


function ManagerDashboard() {
    const { user } = useAuth()
    const navigate = useNavigate()

    const [employees, setEmployees] = useState<Employee[]>([])
    const [attendance, setattendance] = useState<attendance[]>([])

    // Manager's own attendance
    const [myattendance, setMyattendance] = useState<attendance[]>([])

    const [attendanceActionLoading, setattendanceActionLoading] = useState<
        'check-in' | 'check-out' | null
    >(null)

    const [attendanceMessage, setattendanceMessage] = useState('')

    const [selectedDate, setSelectedDate] = useState(getTodayIST())

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
    const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
    const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])
    const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])

    const [managerName, setManagerName] = useState('')

    // Company holiday calendar
    const [companyHolidays, setCompanyHolidays] = useState<CompanyHoliday[]>([])
    const [calendarMonth, setCalendarMonth] = useState(new Date())

    const [processingKey, setProcessingKey] = useState<string | null>(null)


    // --------------------------------------------------
    // Load Dashboard
    // --------------------------------------------------

    const loadDashboard = async () => {
        if (!user?.employee_id) {
            setError('Unable to identify the logged-in manager.')
            setLoading(false)
            return
        }

        setLoading(true)
        setError('')

        let teamEmployeeIds = new Set<number>()

        try {
            const [
                employeeResponse,
                attendanceResponse,
                leaveResponse,
            ] = await Promise.all([
                api.get<Employee[]>('/employees/'),
                getAllattendance(),
                getAllLeaveRequests(),
            ])

            const teamEmployees = employeeResponse.data.filter(
                (employee) =>
                    employee.role?.toLowerCase() === 'employee' &&
                    employee.is_active !== false &&
                    Number(employee.reporting_manager_id) ===
                        Number(user.employee_id)
            )

            teamEmployeeIds = new Set(
                teamEmployees.map((employee) => employee.employee_id)
            )

            setEmployees(teamEmployees)

            setattendance(
                attendanceResponse.filter((record) =>
                    teamEmployeeIds.has(record.employee_id)
                )
            )

            setLeaveRequests(
                leaveResponse.filter((request) =>
                    teamEmployeeIds.has(request.employee_id)
                )
            )
        } catch (error) {
            console.error('Dashboard loading error:', error)

            setError(
                'Unable to load dashboard information. Please try again.'
            )
        } finally {
            setLoading(false)
        }

        const [
            wfhResult,
            compOffResult,
            typeResult,
            managerResult,
            myattendanceResult,
        ] = await Promise.allSettled([
            getAllWFHRequests(),
            getAllCompOffRequests(),
            getAllLeaveTypes(),
            getEmployeeById(user.employee_id),
            getMyattendance(),
        ])

        if (wfhResult.status === 'fulfilled') {
            setWfhRequests(
                wfhResult.value.filter((request) =>
                    teamEmployeeIds.has(request.employee_id)
                )
            )
        }

        if (compOffResult.status === 'fulfilled') {
            setCompOffRequests(
                compOffResult.value.filter((request) =>
                    teamEmployeeIds.has(request.employee_id)
                )
            )
        }

        if (typeResult.status === 'fulfilled') {
            setLeaveTypes(typeResult.value)
        }

        if (managerResult.status === 'fulfilled') {
            setManagerName(managerResult.value.full_name || '')
        }

        if (myattendanceResult.status === 'fulfilled') {
            setMyattendance(myattendanceResult.value)
        } else {
            console.error(
                'Unable to load manager attendance:',
                myattendanceResult.reason
            )
        }
    }


    useEffect(() => {
        void loadDashboard()
    }, [user?.employee_id])


    // --------------------------------------------------
    // Automatically hide attendance success message
    // --------------------------------------------------

    useEffect(() => {
        if (!attendanceMessage) return

        const timer = window.setTimeout(() => {
            setattendanceMessage('')
        }, 3000)

        return () => window.clearTimeout(timer)
    }, [attendanceMessage])


    // --------------------------------------------------
    // Load Company Holidays
    // --------------------------------------------------

    useEffect(() => {
        const loadCompanyHolidays = async () => {
            try {
                const holidays = await getCompanyHolidays(
                    calendarMonth.getFullYear()
                )

                setCompanyHolidays(
                    holidays.filter((holiday) => holiday.is_active)
                )
            } catch (error) {
                console.error(
                    'Unable to load company holidays:',
                    error
                )
            }
        }

        void loadCompanyHolidays()
    }, [calendarMonth])


    // --------------------------------------------------
    // Manager Personal Attendance
    // --------------------------------------------------

    const today = getTodayIST()

    const managerTodayRecord = myattendance.find(
        (record) =>
            record.attendance_date.slice(0, 10) === today
    )

    const refreshMyattendance = async () => {
        const data = await getMyattendance()
        setMyattendance(data)
    }

    const handleManagerCheckIn = async () => {
        try {
            setattendanceActionLoading('check-in')
            setattendanceMessage('')
            setError('')

            await checkIn()

            await refreshMyattendance()

            setattendanceMessage('Checked in successfully!')
        } catch (err: any) {
            setError(
                err.response?.data?.detail ||
                'Unable to check in.'
            )
        } finally {
            setattendanceActionLoading(null)
        }
    }

    const handleManagerCheckOut = async () => {
        try {
            setattendanceActionLoading('check-out')
            setattendanceMessage('')
            setError('')

            await checkOut()

            await refreshMyattendance()

            setattendanceMessage('Checked out successfully!')
        } catch (err: any) {
            setError(
                err.response?.data?.detail ||
                'Unable to check out.'
            )
        } finally {
            setattendanceActionLoading(null)
        }
    }


    // --------------------------------------------------
    // Team Information
    // --------------------------------------------------

    const activeEmployees = employees.filter(
        (employee) => employee.is_active !== false
    )

    const totalEmployees = activeEmployees.length

    const todayRecords = attendance.filter(
        (record) =>
            record.attendance_date.slice(0, 10) === selectedDate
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

    const onApprovedLeaveCount = employeesOnApprovedLeave.size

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

    const wfhCount = employeesOnWFH.size

    const availableToday = Math.max(
        totalEmployees - onApprovedLeaveCount,
        0
    )


    // --------------------------------------------------
    // Pending Requests
    // --------------------------------------------------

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

    const attendanceNotMarked = activeEmployees.filter(
        (employee) =>
            !markedEmployeeIds.has(employee.employee_id) &&
            !employeesOnApprovedLeave.has(employee.employee_id)
    ).length


    // --------------------------------------------------
    // Dashboard Statistics
    // --------------------------------------------------

    const stats = [
        {
            title: 'Total Employees',
            value: totalEmployees,
            description: 'In your team',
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
            description: 'Excludes approved leave',
            icon: CircleAlert,
            iconColor: 'text-red-600',
            iconBg: 'bg-red-50',
        },
    ]


    const getEmployee = (employeeId: number) =>
        employees.find(
            (employee) => employee.employee_id === employeeId
        )


    // --------------------------------------------------
    // Format Time
    // --------------------------------------------------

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


    // --------------------------------------------------
    // Attendance Status
    // --------------------------------------------------

    const statusStyle = (status: string) => {
        switch (status) {
            case 'present':
                return 'bg-green-50 text-green-700'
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
        ? 'Present'
        : status === 'half_day'
            ? 'Half day'
            : status.charAt(0).toUpperCase() + status.slice(1)

    // --------------------------------------------------
    // Attendance Rows
    // --------------------------------------------------

    const attendanceRows = [
        ...activeEmployees
            .filter((employee) =>
                markedEmployeeIds.has(employee.employee_id)
            )
            .map((employee) => ({
                employee,
                record: todayRecords.find(
                    (item) => item.employee_id === employee.employee_id
                ),
            })),

        ...activeEmployees
            .filter((employee) =>
                !markedEmployeeIds.has(employee.employee_id)
            )
            .map((employee) => ({
                employee,
                record: undefined,
            })),
    ]

    const visibleRows = attendanceRows.slice(0, 6)


    // --------------------------------------------------
    // Review Requests
    // --------------------------------------------------

    const handleReview = async (
        request: TeamRequest,
        status: 'approved' | 'rejected'
    ) => {
        try {
            setProcessingKey(request.key)
            setError('')

            if (request.kind === 'leave') {
                await managerReviewLeaveRequest(request.id, status)
            } else if (request.kind === 'wfh') {
                await reviewWFHRequest(request.id, status)
            } else {
                await reviewCompOffRequest(request.id, status)
            }

            await loadDashboard()
        } catch {
            setError('Unable to update this request. Please try again.')
        } finally {
            setProcessingKey(null)
        }
    }


    // --------------------------------------------------
    // Company Holiday Calendar
    // --------------------------------------------------

    const calYear = calendarMonth.getFullYear()
    const calMonth = calendarMonth.getMonth()

    const calStart = (
        new Date(calYear, calMonth, 1).getDay() + 6
    ) % 7

    const calDays = new Date(
        calYear,
        calMonth + 1,
        0
    ).getDate()

    const calCells = Math.ceil(
        (calStart + calDays) / 7
    ) * 7

    const todayString = getTodayIST()

    const holidaysInMonth = companyHolidays
        .filter((holiday) => {
            const holidayDate = holiday.holiday_date.slice(0, 10)

            return holidayDate.startsWith(
                `${calYear}-${String(calMonth + 1).padStart(2, '0')}`
            )
        })
        .sort((a, b) =>
            a.holiday_date.localeCompare(b.holiday_date)
        )

    const holidayDates = new Set(
        holidaysInMonth.map((holiday) =>
            holiday.holiday_date.slice(0, 10)
        )
    )


    // --------------------------------------------------
    // Recent Activity
    // --------------------------------------------------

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

    const recentActivity = allRequests
        .filter((request) => request.status.toLowerCase() !== 'pending')
        .sort((a, b) => b.start.localeCompare(a.start) || b.id - a.id)
        .slice(0, 4)


    // --------------------------------------------------
    // Greeting
    // --------------------------------------------------

    const hour = new Date().getHours()

    const greeting =
        hour < 12
            ? 'Good morning'
            : hour < 17
                ? 'Good afternoon'
                : 'Good evening'

    const firstName = managerName.split(' ')[0] || 'Manager'


    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (
        <div className="mx-auto w-full min-w-0 max-w-[1400px] space-y-7">

            {/* Dashboard heading */}

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div>
                    <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-slate-900">
                        {greeting}, {firstName} 👋
                    </h1>

                    <p className="mt-2 text-base text-slate-500">
                        Here’s what’s happening with your team today.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">

                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(event) =>
                            setSelectedDate(event.target.value)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/15"
                    />

                </div>
            </div>


            {/* Error message */}

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}


            {/* Manager Personal Attendance - Moved Above Statistics */}

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="border-b border-slate-200 px-6 py-5">

                    <h2 className="text-lg font-medium text-slate-900">
                        My Attendance
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage your daily check-in and check-out.
                    </p>

                </div>

                {attendanceMessage && (
                    <div className="mx-6 mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                        {attendanceMessage}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-6 px-6 py-6">

                    <div className="flex flex-wrap gap-10">

                        <div>
                            <p className="text-sm text-slate-500">
                                Current Status
                            </p>

                            <span
                                className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                                    managerTodayRecord
                                        ? statusStyle(managerTodayRecord.status)
                                        : 'border-slate-200 bg-slate-50 text-slate-500'
                                }`}
                            >
                                {managerTodayRecord
                                    ? statusLabel(managerTodayRecord.status)
                                    : 'Not Marked'}
                            </span>
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">
                                Check In
                            </p>

                            <p className="mt-2 text-lg font-semibold text-slate-800">
                                {managerTodayRecord?.check_in
                                    ? formatTime(managerTodayRecord.check_in)
                                    : '--'}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">
                                Check Out
                            </p>

                            <p className="mt-2 text-lg font-semibold text-slate-800">
                                {managerTodayRecord?.check_out
                                    ? formatTime(managerTodayRecord.check_out)
                                    : '--'}
                            </p>
                        </div>

                    </div>


                    {/* Check In and Check Out Buttons */}

                    <div className="flex flex-wrap gap-3">

                        <button
                            onClick={() => void handleManagerCheckIn()}
                            disabled={
                                loading ||
                                !!managerTodayRecord?.check_in ||
                                !!managerTodayRecord?.check_out ||
                                attendanceActionLoading !== null
                            }
                            className="flex items-center gap-2 rounded-lg bg-[#15396B] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#102D55] disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                            <LogIn size={17} />

                            {attendanceActionLoading === 'check-in'
                                ? 'Checking In...'
                                : 'Check In'}
                        </button>


                        <button
                            onClick={() => void handleManagerCheckOut()}
                            disabled={
                                loading ||
                                !managerTodayRecord?.check_in ||
                                !!managerTodayRecord?.check_out ||
                                attendanceActionLoading !== null
                            }
                            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <LogOut size={17} />

                            {attendanceActionLoading === 'check-out'
                                ? 'Checking Out...'
                                : 'Check Out'}
                        </button>

                    </div>
                </div>
            </section>


            {/* Statistics Cards */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">

                {stats.map((stat) => {
                    const Icon = stat.icon

                    return (
                        <div
                            key={stat.title}
                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                        >

                            <div className="flex items-start justify-between gap-2">

                                <p className="text-sm text-slate-500">
                                    {stat.title}
                                </p>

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


            {/* Team Attendance - Full Width */}

            <div className="grid grid-cols-1 gap-6">

                <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">

                        <div>
                            <h2 className="text-lg font-medium text-slate-900">
                                Team Attendance Overview
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-IN', {
                                    weekday: 'long',
                                    day: 'numeric',
                                    month: 'long',
                                })}
                            </p>
                        </div>

                        <button
                            onClick={() => navigate(ROUTES.attendance)}
                            className="flex shrink-0 items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
                        >
                            View all <ChevronRight size={16} />
                        </button>

                    </div>


                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[620px] text-left">

                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs text-slate-500">
                                    <th className="px-6 py-3.5 font-medium">Employee</th>
                                    <th className="px-6 py-3.5 font-medium">Check-in</th>
                                    <th className="px-6 py-3.5 font-medium">Status</th>
                                    <th className="px-6 py-3.5 text-right font-medium">Work mode</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">

                                {visibleRows.map(({ employee, record }, index) => {
                                    const absent = employeesOnApprovedLeave.has(employee.employee_id)
                                    const remote = employeesOnWFH.has(employee.employee_id)

                                    return (
                                        <tr
                                            key={employee.employee_id}
                                            className="transition-colors hover:bg-slate-50/70"
                                        >

                                            <td className="px-6 py-4">

                                                <div className="flex items-center gap-3">

                                                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarColours[index % avatarColours.length]}`}>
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


                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                                                {record ? formatTime(record.check_in) : '—'}
                                            </td>


                                            <td className="px-6 py-4">

                                                <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${record ? statusStyle(record.status) : 'bg-slate-100 text-slate-600'}`}>

                                                    <span className="h-1.5 w-1.5 rounded-full bg-current" />

                                                    {record
                                                        ? statusLabel(record.status)
                                                        : absent
                                                            ? 'On Leave'
                                                            : 'Not marked'}

                                                </span>

                                            </td>


                                            <td className="px-6 py-4 text-right text-sm text-slate-500">

                                                {absent && !record ? (
                                                    '—'
                                                ) : record || remote ? (

                                                    <span className="inline-flex items-center justify-end gap-2">
                                                        {remote
                                                            ? <House size={15} />
                                                            : <BriefcaseBusiness size={15} />}
                                                        {remote ? 'Home' : 'Office'}
                                                    </span>

                                                ) : '—'}

                                            </td>

                                        </tr>
                                    )
                                })}


                                {!loading && visibleRows.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-12 text-center text-sm text-slate-500">
                                            No employees assigned to your team.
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
                            Showing {visibleRows.length} of {totalEmployees} employees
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


            {/* Pending Requests and Company Holiday Calendar */}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_0.9fr]">


                {/* Pending Requests */}

                <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">

                        <div>
                            <h2 className="text-lg font-medium text-slate-900">
                                Pending Requests
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                {pendingTotal} {pendingTotal === 1 ? 'request' : 'requests'} waiting for your decision
                            </p>
                        </div>

                        <a
                            href={ROUTES.leaveApprovals}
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
                                        <th className="px-6 py-3.5 font-medium">Employee</th>
                                        <th className="px-6 py-3.5 font-medium">Request details</th>
                                        <th className="px-6 py-3.5 font-medium">Status</th>
                                        <th className="px-6 py-3.5 text-right font-medium">Actions</th>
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

                                                <td className="px-6 py-4">

                                                    <div className="flex items-center gap-3">

                                                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarColours[(index + 1) % avatarColours.length]}`}>
                                                            {initialsOf(employee?.full_name)}
                                                        </div>

                                                        <div className="min-w-0">

                                                            <p className="truncate text-sm font-medium text-slate-900">
                                                                {employee?.full_name || `Employee #${request.employeeId}`}
                                                            </p>

                                                            <p className="mt-0.5 truncate text-sm text-slate-500">
                                                                {employee?.employee_code || employee?.designation || 'Employee'}
                                                            </p>

                                                        </div>

                                                    </div>

                                                </td>


                                                <td className="px-6 py-4">

                                                    <p className="text-sm font-medium text-slate-900">
                                                        {request.title}
                                                    </p>

                                                    <p className="mt-0.5 text-sm text-slate-500">
                                                        {request.start.slice(0, 10) === request.end.slice(0, 10)
                                                            ? formatShort(request.start)
                                                            : `${formatShort(request.start)} – ${formatShort(request.end)}`}
                                                        {' '}· {request.days} {request.days === 1 ? 'day' : 'days'}
                                                    </p>

                                                </td>


                                                <td className="px-6 py-4">

                                                    <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">

                                                        <span className="h-1.5 w-1.5 rounded-full bg-current" />

                                                        Pending

                                                    </span>

                                                </td>


                                                <td className="px-6 py-4">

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

                <section className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">

                    <div className="border-b border-slate-200 px-6 py-5">

                        <div className="flex items-start gap-3">

                            <div className="rounded-lg bg-green-50 p-2">
                                <CalendarDays size={20} className="text-green-600" />
                            </div>

                            <div>
                                <h2 className="text-lg font-medium text-slate-900">
                                    Company Holiday Calendar
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    Company holidays and days off
                                </p>
                            </div>

                        </div>

                    </div>


                    <div className="p-6">

                        {/* Month Navigation */}

                        <div className="mb-4 flex items-center justify-between">

                            <h3 className="text-lg font-medium text-slate-900">
                                {calendarMonth.toLocaleDateString('en-IN', {
                                    month: 'long',
                                    year: 'numeric',
                                })}
                            </h3>

                            <div className="flex items-center gap-1">

                                <button
                                    onClick={() =>
                                        setCalendarMonth(
                                            new Date(calYear, calMonth - 1, 1)
                                        )
                                    }
                                    aria-label="Previous month"
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <button
                                    onClick={() =>
                                        setCalendarMonth(
                                            new Date(calYear, calMonth + 1, 1)
                                        )
                                    }
                                    aria-label="Next month"
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                                >
                                    <ChevronRight size={18} />
                                </button>

                            </div>

                        </div>


                        {/* Calendar */}

                        <div className="grid grid-cols-7 gap-y-1 text-center">

                            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(
                                (day, index) => (
                                    <div
                                        key={`${day}-${index}`}
                                        className="pb-2 text-xs font-medium text-slate-500"
                                    >
                                        {day}
                                    </div>
                                )
                            )}


                            {Array.from({ length: calCells }, (_, index) => {

                                const dayNumber = index - calStart + 1

                                if (dayNumber < 1 || dayNumber > calDays) {
                                    return (
                                        <div
                                            key={`empty-${index}`}
                                            className="h-11"
                                        />
                                    )
                                }

                                const date = new Date(
                                    calYear,
                                    calMonth,
                                    dayNumber
                                )

                                const dateString = getLocalDate(date)

                                const isToday = dateString === todayString

                                const isWeekend =
                                    date.getDay() === 0 ||
                                    date.getDay() === 6

                                const isHoliday = holidayDates.has(dateString)

                                const holiday = holidaysInMonth.find(
                                    (item) =>
                                        item.holiday_date.slice(0, 10) === dateString
                                )

                                return (
                                    <div
                                        key={dateString}
                                        className="flex h-11 flex-col items-center"
                                        title={holiday?.holiday_name || ''}
                                    >

                                        <span
                                            className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm transition ${
                                                isToday
                                                    ? 'bg-[#15396B] font-semibold text-white'
                                                    : isHoliday
                                                        ? 'bg-green-100 font-semibold text-green-700'
                                                        : isWeekend
                                                            ? 'text-slate-400'
                                                            : 'text-slate-700'
                                            }`}
                                        >
                                            {dayNumber}
                                        </span>

                                        {isHoliday && (
                                            <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-green-600" />
                                        )}

                                    </div>
                                )
                            })}

                        </div>


                        {/* Calendar Legend */}

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">

                            <span className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-green-600" />
                                Company Holiday
                            </span>

                            <span className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-[#15396B]" />
                                Today
                            </span>

                        </div>


                        {/* Holiday List */}

                        <div className="mt-5 border-t border-slate-100 pt-4">

                            <h3 className="mb-3 text-sm font-semibold text-slate-800">
                                Holidays this month
                            </h3>

                            {holidaysInMonth.length === 0 ? (

                                <p className="py-5 text-center text-sm text-slate-500">
                                    No company holidays this month.
                                </p>

                            ) : (

                                <div className="max-h-64 space-y-3 overflow-y-auto">

                                    {holidaysInMonth.map((holiday) => {

                                        const holidayDate = new Date(
                                            `${holiday.holiday_date.slice(0, 10)}T00:00:00`
                                        )

                                        return (
                                            <div
                                                key={holiday.holiday_id}
                                                className="flex items-start gap-3 rounded-lg bg-slate-50 p-3"
                                            >

                                                <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-green-50 text-green-700">

                                                    <span className="text-sm font-semibold">
                                                        {holidayDate.getDate()}
                                                    </span>

                                                    <span className="text-[9px]">
                                                        {holidayDate.toLocaleDateString('en-IN', {
                                                            month: 'short',
                                                        })}
                                                    </span>

                                                </div>


                                                <div className="min-w-0 flex-1">

                                                    <p className="text-sm font-medium text-slate-800">
                                                        {holiday.holiday_name}
                                                    </p>

                                                    <p className="mt-0.5 text-xs text-slate-500">
                                                        {holidayDate.toLocaleDateString('en-IN', {
                                                            weekday: 'long',
                                                        })}
                                                    </p>

                                                    {holiday.description && (
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            {holiday.description}
                                                        </p>
                                                    )}

                                                </div>

                                            </div>
                                        )
                                    })}

                                </div>

                            )}

                        </div>

                    </div>

                </section>

            </div>


            {/* Recent Activity */}

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="border-b border-slate-200 px-6 py-5">

                    <h2 className="text-lg font-medium text-slate-900">
                        Recent Activity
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
                                        {request.kind === 'comp-off'
                                            ? <Coffee size={18} />
                                            : <CheckCircle2 size={18} />}
                                    </div>


                                    <div className="min-w-0">

                                        <p className="truncate font-medium text-slate-900">
                                            {request.title} {request.status.toLowerCase()}
                                        </p>

                                        <p className="truncate text-sm text-slate-500">
                                            {employee?.full_name || `Employee #${request.employeeId}`}
                                            {' '}· {request.days} {request.days === 1 ? 'day' : 'days'}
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


            {/* Footer */}

            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-xs text-slate-500">

                <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
                    All times in local timezone
                </span>

                <span>
                    iWorkforce · People, in sync.
                </span>

            </div>

        </div>
    )
}

export default ManagerDashboard