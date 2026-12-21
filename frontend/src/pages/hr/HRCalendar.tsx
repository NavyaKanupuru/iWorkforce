// import { useEffect, useMemo, useState } from 'react'
// import {
//   ChevronLeft,
//   ChevronRight,
//   RefreshCw,
//   Users,
//   BriefcaseBusiness,
//   House,
//   Clock,
//   Filter,
// } from 'lucide-react'

// import {
//   getAllattendance,
//   type attendance,
// } from '../../services/attendanceService'

// import {
//   getAllLeaveRequests,
//   type LeaveRequest,
// } from '../../services/leaveService'

// import {
//   getAllWFHRequests,
//   type WFHRequest,
// } from '../../services/wfhServices'

// import {
//   getAllCompOffRequests,
//   type CompOffRequest,
// } from '../../services/compOffService'

// import {
//   getAllEmployees,
//   type Employee,
// } from '../../services/employeeService'

// import {
//   getTeamManagementDetails,
//   type TeamManagement,
// } from '../../services/teamService'

// type CalendarView = 'month' | 'week'
// type ActivityFilter = 'all' | 'attendance' | 'Leave' | 'WFH' | 'Comp Off'

// interface CalendarEvent {
//   id: string
//   sourceId: string
//   employeeId: number
//   date: string
//   title: string
//   employee: string
//   category: string
//   status: string
//   color: string
// }

// const HRCalendar = () => {
//   const [attendance, setattendance] = useState<attendance[]>([])
//   const [leaves, setLeaves] = useState<LeaveRequest[]>([])
//   const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
//   const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])
//   const [employees, setEmployees] = useState<Employee[]>([])
//   const [teams, setTeams] = useState<TeamManagement[]>([])

//   const [currentDate, setCurrentDate] = useState(new Date())
//   const [view, setView] = useState<CalendarView>('month')
//   const [selectedTeam, setSelectedTeam] = useState('all')
//   const [selectedEmployee, setSelectedEmployee] = useState('all')
//   const [activityFilter, setActivityFilter] =
//     useState<ActivityFilter>('all')

//   const [loading, setLoading] = useState(true)
//   const [error, setError] = useState('')
//   const [selectedDay, setSelectedDay] = useState<string | null>(null)

//   function formatDate(date: Date) {
//     const year = date.getFullYear()
//     const month = String(date.getMonth() + 1).padStart(2, '0')
//     const day = String(date.getDate()).padStart(2, '0')

//     return `${year}-${month}-${day}`
//   }

//   const loadData = async () => {
//     try {
//       setLoading(true)
//       setError('')

//       const [
//         attendanceData,
//         leaveData,
//         wfhData,
//         compOffData,
//         employeeData,
//         teamData,
//       ] = await Promise.all([
//         getAllattendance(),
//         getAllLeaveRequests(),
//         getAllWFHRequests(),
//         getAllCompOffRequests(),
//         getAllEmployees(),
//         getTeamManagementDetails(),
//       ])

//       setattendance(attendanceData)
//       setLeaves(leaveData)
//       setWfhRequests(wfhData)
//       setCompOffRequests(compOffData)
//       setEmployees(employeeData)
//       setTeams(teamData)
//     } catch (err: any) {
//       setError(
//         err.response?.data?.detail ||
//           'Unable to load company calendar data. Check your API permissions.'
//       )
//     } finally {
//       setLoading(false)
//     }
//   }

//   useEffect(() => {
//     loadData()
//   }, [])

//   // Active employees and managers only. Exclude HR.
//   const workforceEmployees = useMemo(
//     () =>
//       employees.filter(
//         (employee) =>
//           employee.is_active &&
//           ['employee', 'manager'].includes(
//             String(employee.role).toLowerCase()
//           )
//       ),
//     [employees]
//   )

//   // Employees belonging to the selected team.
//   const teamFilteredEmployees = useMemo(
//     () =>
//       workforceEmployees.filter(
//         (employee) =>
//           selectedTeam === 'all' ||
//           employee.team_id === Number(selectedTeam)
//       ),
//     [workforceEmployees, selectedTeam]
//   )

//   const teamEmployeeIds = useMemo(
//     () =>
//       new Set(
//         teamFilteredEmployees.map((employee) => employee.employee_id)
//       ),
//     [teamFilteredEmployees]
//   )

//   const workforceEmployeeIds = useMemo(
//     () =>
//       new Set(
//         workforceEmployees.map((employee) => employee.employee_id)
//       ),
//     [workforceEmployees]
//   )

//   const employeeMap = useMemo(
//     () =>
//       new Map(
//         workforceEmployees.map((employee) => [
//           employee.employee_id,
//           employee.full_name,
//         ])
//       ),
//     [workforceEmployees]
//   )

//   // attendance display labels
//   const getattendanceLabel = (status: string) => {
//     const labels: Record<string, string> = {
//       present: 'On Duty',
//       late: 'Late Arrival',
//       half_day: 'Half-Day',
//       absent: 'absent',
//     }

//     return labels[status] || status.replace(/_/g, ' ')
//   }

//   const getStatusLabel = (status: string) => {
//     return status
//       .replace(/_/g, ' ')
//       .replace(/\b\w/g, (letter) => letter.toUpperCase())
//   }

//   // Build calendar events
//   const events = useMemo(() => {
//     const result: CalendarEvent[] = []

//     // attendance
//     attendance.forEach((record) => {
//       if (!workforceEmployeeIds.has(record.employee_id)) {
//         return
//       }

//       const colors: Record<string, string> = {
//         present: 'bg-green-100 text-green-700 border-l-2 border-green-500',
//         late: 'bg-orange-100 text-orange-700 border-l-2 border-orange-500',
//         half_day: 'bg-yellow-100 text-yellow-700 border-l-2 border-yellow-500',
//         absent: 'bg-red-100 text-red-700 border-l-2 border-red-500',
//       }

//       result.push({
//         id: `attendance-${record.attendance_id}`,
//         sourceId: String(record.attendance_id),
//         employeeId: record.employee_id,
//         date: record.attendance_date,
//         title: getattendanceLabel(record.status),
//         employee:
//           employeeMap.get(record.employee_id) ||
//           `Employee #${record.employee_id}`,
//         category: 'attendance',
//         status: record.status,
//         color: colors[record.status] || 'bg-slate-100 text-slate-700',
//       })
//     })

//     // Leave requests
//     leaves.forEach((request) => {
//       if (
//         !workforceEmployeeIds.has(request.employee_id) ||
//         request.status === 'rejected' ||
//         request.status === 'cancelled'
//       ) {
//         return
//       }

//       const current = new Date(`${request.start_date}T12:00:00`)
//       const end = new Date(`${request.end_date}T12:00:00`)

//       while (current <= end) {
//         const date = formatDate(current)
//         const dayOfWeek = current.getDay()

//         // Exclude Saturday and Sunday
//         if (dayOfWeek !== 0 && dayOfWeek !== 6) {
//           result.push({
//             id: `leave-${request.leave_request_id}-${date}`,
//             sourceId: String(request.leave_request_id),
//             employeeId: request.employee_id,
//             date,
//             title:
//               request.status === 'approved'
//                 ? 'Leave - Approved'
//                 : 'Leave - Pending',
//             employee:
//               employeeMap.get(request.employee_id) ||
//               `Employee #${request.employee_id}`,
//             category: 'Leave',
//             status: request.status,
//             color:
//               request.status === 'approved'
//                 ? 'bg-blue-100 text-blue-700 border-l-2 border-blue-500'
//                 : 'bg-amber-100 text-amber-700 border-l-2 border-amber-500',
//           })
//         }

//         current.setDate(current.getDate() + 1)
//       }
//     })

//     // WFH requests
//     wfhRequests.forEach((request) => {
//       if (
//         !workforceEmployeeIds.has(request.employee_id) ||
//         request.status === 'rejected' ||
//         request.status === 'cancelled'
//       ) {
//         return
//       }

//       const current = new Date(`${request.start_date}T12:00:00`)
//       const end = new Date(`${request.end_date}T12:00:00`)

//       while (current <= end) {
//         const date = formatDate(current)
//         const dayOfWeek = current.getDay()

//         if (dayOfWeek !== 0 && dayOfWeek !== 6) {
//           result.push({
//             id: `wfh-${request.wfh_request_id}-${date}`,
//             sourceId: String(request.wfh_request_id),
//             employeeId: request.employee_id,
//             date,
//             title:
//               request.status === 'approved'
//                 ? 'WFH - Approved'
//                 : 'WFH - Pending',
//             employee:
//               employeeMap.get(request.employee_id) ||
//               `Employee #${request.employee_id}`,
//             category: 'WFH',
//             status: request.status,
//             color:
//               request.status === 'approved'
//                 ? 'bg-purple-100 text-purple-700 border-l-2 border-purple-500'
//                 : 'bg-violet-100 text-violet-700 border-l-2 border-violet-500',
//           })
//         }

//         current.setDate(current.getDate() + 1)
//       }
//     })

//     // Comp Off requests
//     compOffRequests.forEach((request) => {
//       if (
//         !workforceEmployeeIds.has(request.employee_id) ||
//         (request.status !== 'pending' &&
//           request.status !== 'approved')
//       ) {
//         return
//       }

//       result.push({
//         id: `compoff-${request.comp_off_request_id}`,
//         sourceId: String(request.comp_off_request_id),
//         employeeId: request.employee_id,
//         date: request.requested_date,
//         title:
//           request.status === 'approved'
//             ? 'Comp Off - Approved'
//             : 'Comp Off - Pending',
//         employee:
//           employeeMap.get(request.employee_id) ||
//           `Employee #${request.employee_id}`,
//         category: 'Comp Off',
//         status: request.status,
//         color:
//           request.status === 'approved'
//             ? 'bg-teal-100 text-teal-700 border-l-2 border-teal-500'
//             : 'bg-cyan-100 text-cyan-700 border-l-2 border-cyan-500',
//       })
//     })

//     return result
//   }, [
//     attendance,
//     leaves,
//     wfhRequests,
//     compOffRequests,
//     employeeMap,
//     workforceEmployeeIds,
//   ])

//   // Team filter
//   const teamFilteredEvents = useMemo(
//     () =>
//       events.filter((event) =>
//         teamEmployeeIds.has(event.employeeId)
//       ),
//     [events, teamEmployeeIds]
//   )

//   // Employee filter
//   const employeeFilteredEvents = useMemo(
//     () =>
//       teamFilteredEvents.filter(
//         (event) =>
//           selectedEmployee === 'all' ||
//           event.employeeId === Number(selectedEmployee)
//       ),
//     [teamFilteredEvents, selectedEmployee]
//   )

//   // Activity filter
//   const visibleEvents = useMemo(
//     () =>
//       employeeFilteredEvents.filter(
//         (event) =>
//           activityFilter === 'all' ||
//           event.category === activityFilter
//       ),
//     [employeeFilteredEvents, activityFilter]
//   )

//   // Summary cards
//   const today = formatDate(new Date())

//   const todayEvents = employeeFilteredEvents.filter(
//     (event) => event.date === today
//   )

//   const attendanceCount = new Set(
//     todayEvents
//       .filter(
//         (event) =>
//           event.category === 'attendance' &&
//           ['present', 'late', 'half_day'].includes(event.status)
//       )
//       .map((event) => event.employeeId)
//   ).size

//   const absentCount = new Set(
//     todayEvents
//       .filter(
//         (event) =>
//           event.category === 'Leave' &&
//           event.status === 'approved'
//       )
//       .map((event) => event.employeeId)
//   ).size

//   const wfhCount = new Set(
//     todayEvents
//       .filter(
//         (event) =>
//           event.category === 'WFH' &&
//           event.status === 'approved'
//       )
//       .map((event) => event.employeeId)
//   ).size

//   const pendingRequestCount = new Set(
//     employeeFilteredEvents
//       .filter(
//         (event) =>
//           event.status === 'pending' &&
//           ['Leave', 'WFH', 'Comp Off'].includes(event.category)
//       )
//       .map((event) => `${event.category}-${event.sourceId}`)
//   ).size

//   // Calendar date calculations
//   const monthStart = new Date(
//     currentDate.getFullYear(),
//     currentDate.getMonth(),
//     1
//   )

//   const monthEnd = new Date(
//     currentDate.getFullYear(),
//     currentDate.getMonth() + 1,
//     0
//   )

//   const weekStart = new Date(currentDate)
//   weekStart.setDate(currentDate.getDate() - currentDate.getDay())

//   const weekEnd = new Date(weekStart)
//   weekEnd.setDate(weekStart.getDate() + 6)

//   const calendarStart = view === 'month' ? monthStart : weekStart
//   const calendarEnd = view === 'month' ? monthEnd : weekEnd

//   const gridStart = new Date(calendarStart)
//   gridStart.setDate(
//     calendarStart.getDate() - calendarStart.getDay()
//   )

//   const gridEnd = new Date(calendarEnd)
//   gridEnd.setDate(
//     calendarEnd.getDate() + (6 - calendarEnd.getDay())
//   )

//   const calendarDays: Date[] = []
//   const day = new Date(gridStart)

//   while (day <= gridEnd) {
//     calendarDays.push(new Date(day))
//     day.setDate(day.getDate() + 1)
//   }

//   const goPrevious = () => {
//     setCurrentDate((prev) => {
//       const next = new Date(prev)

//       if (view === 'month') {
//         next.setMonth(next.getMonth() - 1)
//       } else {
//         next.setDate(next.getDate() - 7)
//       }

//       return next
//     })

//     setSelectedDay(null)
//   }

//   const goNext = () => {
//     setCurrentDate((prev) => {
//       const next = new Date(prev)

//       if (view === 'month') {
//         next.setMonth(next.getMonth() + 1)
//       } else {
//         next.setDate(next.getDate() + 7)
//       }

//       return next
//     })

//     setSelectedDay(null)
//   }

//   const selectedDayEvents = visibleEvents.filter(
//     (event) => event.date === selectedDay
//   )

//   const monthLabel = currentDate.toLocaleDateString('en-US', {
//     month: 'long',
//     year: 'numeric',
//   })

//   const weekLabel = `${weekStart.toLocaleDateString()} - ${weekEnd.toLocaleDateString()}`

//   const activityTypes = [
//     { label: 'attendance', color: 'bg-green-500' },
//     { label: 'absent', color: 'bg-red-500' },
//     { label: 'Leave', color: 'bg-blue-500' },
//     { label: 'WFH', color: 'bg-purple-500' },
//     { label: 'Comp Off', color: 'bg-teal-500' },
//   ]

//   const summaryCards = [
//     {
//       title: 'On Duty',
//       count: attendanceCount,
//       description: 'Employees attended today',
//       icon: Users,
//       iconColor: 'text-green-700',
//       iconBg: 'bg-green-50',
//     },
//     {
//       title: 'On Leave',
//       count: absentCount,
//       description: 'Approved leave today',
//       icon: BriefcaseBusiness,
//       iconColor: 'text-blue-700',
//       iconBg: 'bg-blue-50',
//     },
//     {
//       title: 'Working Remotely',
//       count: wfhCount,
//       description: 'Approved WFH today',
//       icon: House,
//       iconColor: 'text-purple-700',
//       iconBg: 'bg-purple-50',
//     },
//     {
//       title: 'Pending Requests',
//       count: pendingRequestCount,
//       description: 'Requests awaiting approval',
//       icon: Clock,
//       iconColor: 'text-amber-700',
//       iconBg: 'bg-amber-50',
//     },
//   ]

//   return (
//     <div className="space-y-6 p-6">
//       {/* Page Header */}
//       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
//         <div>
//           <h1 className="text-2xl font-bold text-slate-800">
//             Workforce Calendar
//           </h1>
//           <p className="mt-1 text-sm text-slate-500">
//             View company-wide attendance, leave, WFH and Comp Off activities.
//           </p>
//         </div>

//         <button
//           onClick={loadData}
//           disabled={loading}
//           className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
//         >
//           <RefreshCw
//             size={16}
//             className={loading ? 'animate-spin' : ''}
//           />
//           Refresh
//         </button>
//       </div>

//       {error && (
//         <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
//           {error}
//         </div>
//       )}

//       {/* Summary Cards */}
//       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
//         {summaryCards.map((card) => {
//           const Icon = card.icon

//           return (
//             <div
//               key={card.title}
//               className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
//             >
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm font-medium text-slate-500">
//                     {card.title}
//                   </p>
//                   <h3 className="mt-2 text-3xl font-bold text-slate-800">
//                     {loading ? '--' : card.count}
//                   </h3>
//                 </div>

//                 <div className={`rounded-xl p-3 ${card.iconBg}`}>
//                   <Icon size={22} className={card.iconColor} />
//                 </div>
//               </div>

//               <p className="mt-3 text-xs text-slate-500">
//                 {card.description}
//               </p>
//             </div>
//           )
//         })}
//       </div>

//       {/* Calendar Controls */}
//       <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
//         <div className="flex flex-wrap items-center gap-3">
//           <button
//             onClick={goPrevious}
//             className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
//           >
//             <ChevronLeft size={18} />
//           </button>

//           <h2 className="min-w-[180px] text-center text-lg font-semibold text-slate-800">
//             {view === 'month' ? monthLabel : weekLabel}
//           </h2>

//           <button
//             onClick={goNext}
//             className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
//           >
//             <ChevronRight size={18} />
//           </button>

//           <button
//             onClick={() => {
//               setCurrentDate(new Date())
//               setSelectedDay(null)
//             }}
//             className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
//           >
//             Today
//           </button>
//         </div>

//         <div className="flex flex-wrap gap-2">
//           {/* Team Filter */}
//           <select
//             value={selectedTeam}
//             onChange={(e) => {
//               setSelectedTeam(e.target.value)
//               setSelectedEmployee('all')
//               setSelectedDay(null)
//             }}
//             className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
//           >
//             <option value="all">All Teams</option>

//             {teams.map((team) => (
//               <option key={team.team_id} value={team.team_id}>
//                 {team.team_name}
//               </option>
//             ))}
//           </select>

//           {/* Employee Filter */}
//           <select
//             value={selectedEmployee}
//             onChange={(e) => {
//               setSelectedEmployee(e.target.value)
//               setSelectedDay(null)
//             }}
//             className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
//           >
//             <option value="all">All Employees</option>

//             {teamFilteredEmployees.map((employee) => (
//               <option
//                 key={employee.employee_id}
//                 value={employee.employee_id}
//               >
//                 {employee.full_name}
//               </option>
//             ))}
//           </select>

//           {/* Activity Filter */}
//           <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3">
//             <Filter size={15} className="text-slate-500" />
//             <select
//               value={activityFilter}
//               onChange={(e) => {
//                 setActivityFilter(e.target.value as ActivityFilter)
//                 setSelectedDay(null)
//               }}
//               className="bg-transparent py-2 text-sm outline-none"
//             >
//               <option value="all">All Activities</option>
//               <option value="attendance">attendance</option>
//               <option value="Leave">Leave</option>
//               <option value="WFH">WFH</option>
//               <option value="Comp Off">Comp Off</option>
//             </select>
//           </div>

//           {/* Calendar View */}
//           <div className="flex rounded-lg bg-slate-100 p-1">
//             <button
//               onClick={() => {
//                 setView('month')
//                 setSelectedDay(null)
//               }}
//               className={`rounded-md px-3 py-2 text-sm ${
//                 view === 'month'
//                   ? 'bg-white font-semibold text-blue-700 shadow-sm'
//                   : 'text-slate-600'
//               }`}
//             >
//               Month
//             </button>

//             <button
//               onClick={() => {
//                 setView('week')
//                 setSelectedDay(null)
//               }}
//               className={`rounded-md px-3 py-2 text-sm ${
//                 view === 'week'
//                   ? 'bg-white font-semibold text-blue-700 shadow-sm'
//                   : 'text-slate-600'
//               }`}
//             >
//               Week
//             </button>
//           </div>
//         </div>
//       </div>

//       {/* Calendar */}
//       <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
//         <div className="mb-4 flex flex-wrap gap-4">
//           {activityTypes.map((type) => (
//             <div key={type.label} className="flex items-center gap-2">
//               <span
//                 className={`h-2.5 w-2.5 rounded-full ${type.color}`}
//               />
//               <span className="text-xs text-slate-600">
//                 {type.label}
//               </span>
//             </div>
//           ))}
//         </div>

//         {loading ? (
//           <div className="p-10 text-center text-slate-500">
//             Loading calendar...
//           </div>
//         ) : (
//           <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-slate-200">
//             {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
//               (weekday) => (
//                 <div
//                   key={weekday}
//                   className="border-b border-r border-slate-200 bg-slate-50 p-3 text-center text-xs font-semibold text-slate-600"
//                 >
//                   {weekday}
//                 </div>
//               )
//             )}

//             {calendarDays.map((date) => {
//               const dateString = formatDate(date)

//               const dayEvents = visibleEvents.filter(
//                 (event) => event.date === dateString
//               )

//               const isCurrentMonth =
//                 date.getMonth() === currentDate.getMonth()

//               const isToday = dateString === today

//               return (
//                 <button
//                   key={dateString}
//                   onClick={() => setSelectedDay(dateString)}
//                   className={`min-h-[120px] border-b border-r border-slate-200 p-2 text-left transition hover:bg-blue-50 ${
//                     !isCurrentMonth && view === 'month'
//                       ? 'bg-slate-50'
//                       : 'bg-white'
//                   } ${
//                     selectedDay === dateString
//                       ? 'ring-2 ring-inset ring-blue-500'
//                       : ''
//                   }`}
//                 >
//                   <span
//                     className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm ${
//                       isToday
//                         ? 'bg-blue-700 font-bold text-white'
//                         : isCurrentMonth || view === 'week'
//                           ? 'text-slate-700'
//                           : 'text-slate-300'
//                     }`}
//                   >
//                     {date.getDate()}
//                   </span>

//                   <div className="mt-2 space-y-1">
//                     {dayEvents.slice(0, 3).map((event) => (
//                       <div
//                         key={event.id}
//                         className={`truncate rounded px-1.5 py-1 text-[10px] font-medium ${event.color}`}
//                         title={`${event.employee}: ${event.title}`}
//                       >
//                         {event.employee}: {event.title}
//                       </div>
//                     ))}

//                     {dayEvents.length > 3 && (
//                       <p className="px-1 text-[10px] font-medium text-slate-500">
//                         +{dayEvents.length - 3} more
//                       </p>
//                     )}
//                   </div>
//                 </button>
//               )
//             })}
//           </div>
//         )}
//       </div>

//       {/* Selected Date Activities */}
//       {selectedDay && (
//         <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//           <div className="mb-4 flex items-center justify-between">
//             <div>
//               <h2 className="font-semibold text-slate-800">
//                 Daily Activities
//               </h2>
//               <p className="text-sm text-slate-500">
//                 {new Date(`${selectedDay}T12:00:00`).toLocaleDateString(
//                   'en-US',
//                   {
//                     day: 'numeric',
//                     month: 'long',
//                     year: 'numeric',
//                   }
//                 )}
//               </p>
//             </div>

//             <button
//               onClick={() => setSelectedDay(null)}
//               className="text-sm text-blue-700 hover:underline"
//             >
//               Close
//             </button>
//           </div>

//           {selectedDayEvents.length === 0 ? (
//             <p className="py-6 text-center text-sm text-slate-500">
//               No activities for this date.
//             </p>
//           ) : (
//             <div className="space-y-3">
//               {selectedDayEvents.map((event) => (
//                 <div
//                   key={event.id}
//                   className="flex flex-col gap-2 rounded-lg border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between"
//                 >
//                   <div>
//                     <p className="font-medium text-slate-800">
//                       {event.employee}
//                     </p>
//                     <p className="text-sm text-slate-500">
//                       {event.title}
//                     </p>
//                   </div>

//                   <span
//                     className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${event.color}`}
//                   >
//                     {event.category} ·{' '}
//                     {event.category === 'attendance'
//                       ? getattendanceLabel(event.status)
//                       : getStatusLabel(event.status)}
//                   </span>
//                 </div>
//               ))}
//             </div>
//           )}
//         </div>
//       )}
//     </div>
//   )
// }

// export default HRCalendar


import { useEffect, useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Users,
  BriefcaseBusiness,
  House,
  Clock,
  Filter,
  CalendarDays,
} from 'lucide-react'

import {
  getAllattendance,
  type attendance,
} from '../../services/attendanceService'

import {
  getAllLeaveRequests,
  type LeaveRequest,
} from '../../services/leaveService'

import {
  getAllWFHRequests,
  type WFHRequest,
} from '../../services/wfhServices'

import {
  getAllCompOffRequests,
  type CompOffRequest,
} from '../../services/compOffService'

import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

import {
  getTeamManagementDetails,
  type TeamManagement,
} from '../../services/teamService'

import {
  getCompanyHolidays,
  type CompanyHoliday,
} from '../../services/calendarService'

type CalendarView = 'month' | 'week'

type ActivityFilter =
  | 'all'
  | 'attendance'
  | 'Leave'
  | 'WFH'
  | 'Comp Off'
  | 'Company Holiday'

interface CalendarEvent {
  id: string
  sourceId: string
  employeeId: number
  date: string
  title: string
  employee: string
  category: string
  status: string
  color: string
}

const HRCalendar = () => {
  const [attendance, setattendance] = useState<attendance[]>([])
  const [leaves, setLeaves] = useState<LeaveRequest[]>([])
  const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
  const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [teams, setTeams] = useState<TeamManagement[]>([])
  const [companyHolidays, setCompanyHolidays] = useState<CompanyHoliday[]>([])

  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<CalendarView>('month')
  const [selectedTeam, setSelectedTeam] = useState('all')
  const [selectedEmployee, setSelectedEmployee] = useState('all')
  const [activityFilter, setActivityFilter] =
    useState<ActivityFilter>('all')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth()

  function formatDate(date: Date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
  }

  function displayDate(value: string) {
    return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    )
  }

  function getWeekday(value: string) {
    return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
      'en-IN',
      {
        weekday: 'long',
      }
    )
  }

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [
        attendanceData,
        leaveData,
        wfhData,
        compOffData,
        employeeData,
        teamData,
      ] = await Promise.all([
        getAllattendance(),
        getAllLeaveRequests(),
        getAllWFHRequests(),
        getAllCompOffRequests(),
        getAllEmployees(),
        getTeamManagementDetails(),
      ])

      setattendance(attendanceData)
      setLeaves(leaveData)
      setWfhRequests(wfhData)
      setCompOffRequests(compOffData)
      setEmployees(employeeData)
      setTeams(teamData)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to load company calendar data. Check your API permissions.'
      )
    } finally {
      setLoading(false)
    }
  }

  const loadHolidayData = async () => {
    try {
      const holidayData = await getCompanyHolidays(currentYear)

      setCompanyHolidays(
        holidayData.filter((holiday) => holiday.is_active)
      )
    } catch (err) {
      console.error('Failed to load company holidays:', err)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadHolidayData()
  }, [currentYear])

  const handleRefresh = async () => {
    await Promise.all([
      loadData(),
      loadHolidayData(),
    ])
  }

  // Active employees and managers only. Exclude HR.
  const workforceEmployees = useMemo(
    () =>
      employees.filter(
        (employee) =>
          employee.is_active &&
          ['employee', 'manager'].includes(
            String(employee.role).toLowerCase()
          )
      ),
    [employees]
  )

  const teamFilteredEmployees = useMemo(
    () =>
      workforceEmployees.filter(
        (employee) =>
          selectedTeam === 'all' ||
          employee.team_id === Number(selectedTeam)
      ),
    [workforceEmployees, selectedTeam]
  )

  const teamEmployeeIds = useMemo(
    () =>
      new Set(
        teamFilteredEmployees.map((employee) => employee.employee_id)
      ),
    [teamFilteredEmployees]
  )

  const workforceEmployeeIds = useMemo(
    () =>
      new Set(
        workforceEmployees.map((employee) => employee.employee_id)
      ),
    [workforceEmployees]
  )

  const employeeMap = useMemo(
    () =>
      new Map(
        workforceEmployees.map((employee) => [
          employee.employee_id,
          employee.full_name,
        ])
      ),
    [workforceEmployees]
  )

  const getattendanceLabel = (status: string) => {
    const labels: Record<string, string> = {
      present: 'On Duty',
      late: 'Late Arrival',
      half_day: 'Half-Day',
      absent: 'Absent',
    }

    return labels[status] || status.replace(/_/g, ' ')
  }

  const getStatusLabel = (status: string) => {
    return status
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  }

  const events = useMemo(() => {
    const result: CalendarEvent[] = []

    // Attendance events
    attendance.forEach((record) => {
      if (!workforceEmployeeIds.has(record.employee_id)) {
        return
      }

      const colors: Record<string, string> = {
        present: 'bg-green-100 text-green-700 border-l-2 border-green-500',
        late: 'bg-orange-100 text-orange-700 border-l-2 border-orange-500',
        half_day: 'bg-yellow-100 text-yellow-700 border-l-2 border-yellow-500',
        absent: 'bg-red-100 text-red-700 border-l-2 border-red-500',
      }

      result.push({
        id: `attendance-${record.attendance_id}`,
        sourceId: String(record.attendance_id),
        employeeId: record.employee_id,
        date: String(record.attendance_date).slice(0, 10),
        title: getattendanceLabel(record.status),
        employee:
          employeeMap.get(record.employee_id) ||
          `Employee #${record.employee_id}`,
        category: 'attendance',
        status: record.status,
        color: colors[record.status] || 'bg-slate-100 text-slate-700',
      })
    })

    // Leave requests
    leaves.forEach((request) => {
      if (
        !workforceEmployeeIds.has(request.employee_id) ||
        request.status === 'rejected' ||
        request.status === 'cancelled'
      ) {
        return
      }

      const current = new Date(`${request.start_date}T12:00:00`)
      const end = new Date(`${request.end_date}T12:00:00`)

      while (current <= end) {
        const date = formatDate(current)
        const dayOfWeek = current.getDay()

        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          result.push({
            id: `leave-${request.leave_request_id}-${date}`,
            sourceId: String(request.leave_request_id),
            employeeId: request.employee_id,
            date,
            title:
              request.status === 'approved'
                ? 'Leave - Approved'
                : 'Leave - Pending',
            employee:
              employeeMap.get(request.employee_id) ||
              `Employee #${request.employee_id}`,
            category: 'Leave',
            status: request.status,
            color:
              request.status === 'approved'
                ? 'bg-blue-100 text-blue-700 border-l-2 border-blue-500'
                : 'bg-amber-100 text-amber-700 border-l-2 border-amber-500',
          })
        }

        current.setDate(current.getDate() + 1)
      }
    })

    // WFH requests
    wfhRequests.forEach((request) => {
      if (
        !workforceEmployeeIds.has(request.employee_id) ||
        request.status === 'rejected' ||
        request.status === 'cancelled'
      ) {
        return
      }

      const current = new Date(`${request.start_date}T12:00:00`)
      const end = new Date(`${request.end_date}T12:00:00`)

      while (current <= end) {
        const date = formatDate(current)
        const dayOfWeek = current.getDay()

        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          result.push({
            id: `wfh-${request.wfh_request_id}-${date}`,
            sourceId: String(request.wfh_request_id),
            employeeId: request.employee_id,
            date,
            title:
              request.status === 'approved'
                ? 'WFH - Approved'
                : 'WFH - Pending',
            employee:
              employeeMap.get(request.employee_id) ||
              `Employee #${request.employee_id}`,
            category: 'WFH',
            status: request.status,
            color:
              request.status === 'approved'
                ? 'bg-purple-100 text-purple-700 border-l-2 border-purple-500'
                : 'bg-violet-100 text-violet-700 border-l-2 border-violet-500',
          })
        }

        current.setDate(current.getDate() + 1)
      }
    })

    // Comp-Off requests
    compOffRequests.forEach((request) => {
      if (
        !workforceEmployeeIds.has(request.employee_id) ||
        (request.status !== 'pending' &&
          request.status !== 'approved')
      ) {
        return
      }

      result.push({
        id: `compoff-${request.comp_off_request_id}`,
        sourceId: String(request.comp_off_request_id),
        employeeId: request.employee_id,
        date: String(request.requested_date).slice(0, 10),
        title:
          request.status === 'approved'
            ? 'Comp Off - Approved'
            : 'Comp Off - Pending',
        employee:
          employeeMap.get(request.employee_id) ||
          `Employee #${request.employee_id}`,
        category: 'Comp Off',
        status: request.status,
        color:
          request.status === 'approved'
            ? 'bg-teal-100 text-teal-700 border-l-2 border-teal-500'
            : 'bg-cyan-100 text-cyan-700 border-l-2 border-cyan-500',
      })
    })

    // Company holidays
    companyHolidays.forEach((holiday) => {
      result.push({
        id: `holiday-${holiday.holiday_id}`,
        sourceId: String(holiday.holiday_id),
        employeeId: 0,
        date: String(holiday.holiday_date).slice(0, 10),
        title: holiday.holiday_name,
        employee: 'Company-wide',
        category: 'Company Holiday',
        status: 'active',
        color: 'bg-red-100 text-red-700 border-l-2 border-red-500',
      })
    })

    return result
  }, [
    attendance,
    leaves,
    wfhRequests,
    compOffRequests,
    companyHolidays,
    employeeMap,
    workforceEmployeeIds,
  ])

  // Company holidays remain visible for every team.
  const teamFilteredEvents = useMemo(
    () =>
      events.filter(
        (event) =>
          event.category === 'Company Holiday' ||
          teamEmployeeIds.has(event.employeeId)
      ),
    [events, teamEmployeeIds]
  )

  // Company holidays remain visible when an employee is selected.
  const employeeFilteredEvents = useMemo(
    () =>
      teamFilteredEvents.filter(
        (event) =>
          event.category === 'Company Holiday' ||
          selectedEmployee === 'all' ||
          event.employeeId === Number(selectedEmployee)
      ),
    [teamFilteredEvents, selectedEmployee]
  )

  const visibleEvents = useMemo(
    () =>
      employeeFilteredEvents.filter(
        (event) =>
          activityFilter === 'all' ||
          event.category === activityFilter
      ),
    [employeeFilteredEvents, activityFilter]
  )

  // Today's summary cards
  const today = formatDate(new Date())

  const todayEvents = employeeFilteredEvents.filter(
    (event) => event.date === today
  )

  const attendanceCount = new Set(
    todayEvents
      .filter(
        (event) =>
          event.category === 'attendance' &&
          ['present', 'late', 'half_day'].includes(event.status)
      )
      .map((event) => event.employeeId)
  ).size

  const absentCount = new Set(
    todayEvents
      .filter(
        (event) =>
          event.category === 'Leave' &&
          event.status === 'approved'
      )
      .map((event) => event.employeeId)
  ).size

  const wfhCount = new Set(
    todayEvents
      .filter(
        (event) =>
          event.category === 'WFH' &&
          event.status === 'approved'
      )
      .map((event) => event.employeeId)
  ).size

  const pendingRequestCount = new Set(
    employeeFilteredEvents
      .filter(
        (event) =>
          event.status === 'pending' &&
          ['Leave', 'WFH', 'Comp Off'].includes(event.category)
      )
      .map((event) => `${event.category}-${event.sourceId}`)
  ).size

  // Calendar date calculations
  const monthStart = new Date(currentYear, currentMonth, 1)
  const monthEnd = new Date(currentYear, currentMonth + 1, 0)

  const weekStart = new Date(currentDate)
  weekStart.setDate(currentDate.getDate() - currentDate.getDay())

  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)

  const calendarStart = view === 'month' ? monthStart : weekStart
  const calendarEnd = view === 'month' ? monthEnd : weekEnd

  const gridStart = new Date(calendarStart)
  gridStart.setDate(
    calendarStart.getDate() - calendarStart.getDay()
  )

  const gridEnd = new Date(calendarEnd)
  gridEnd.setDate(
    calendarEnd.getDate() + (6 - calendarEnd.getDay())
  )

  const calendarDays: Date[] = []
  const day = new Date(gridStart)

  while (day <= gridEnd) {
    calendarDays.push(new Date(day))
    day.setDate(day.getDate() + 1)
  }

  const goPrevious = () => {
    setCurrentDate((prev) => {
      const next = new Date(prev)

      if (view === 'month') {
        next.setMonth(next.getMonth() - 1)
      } else {
        next.setDate(next.getDate() - 7)
      }

      return next
    })

    setSelectedDay(null)
  }

  const goNext = () => {
    setCurrentDate((prev) => {
      const next = new Date(prev)

      if (view === 'month') {
        next.setMonth(next.getMonth() + 1)
      } else {
        next.setDate(next.getDate() + 7)
      }

      return next
    })

    setSelectedDay(null)
  }

  const selectedDayEvents = visibleEvents.filter(
    (event) => event.date === selectedDay
  )

  const monthLabel = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const weekLabel = `${weekStart.toLocaleDateString()} - ${weekEnd.toLocaleDateString()}`

  // Only active holidays for the currently displayed month.
  const monthlyHolidays = companyHolidays
    .filter((holiday) => {
      const holidayDate = new Date(
        `${String(holiday.holiday_date).slice(0, 10)}T12:00:00`
      )

      return (
        holiday.is_active &&
        holidayDate.getFullYear() === currentYear &&
        holidayDate.getMonth() === currentMonth
      )
    })
    .sort((a, b) =>
      String(a.holiday_date).localeCompare(String(b.holiday_date))
    )

  const activityTypes = [
    { label: 'Attendance', color: 'bg-green-500' },
    { label: 'Absent', color: 'bg-red-500' },
    { label: 'Leave', color: 'bg-blue-500' },
    { label: 'WFH', color: 'bg-purple-500' },
    { label: 'Comp Off', color: 'bg-teal-500' },
    { label: 'Company Holiday', color: 'bg-red-500' },
  ]

  const summaryCards = [
    {
      title: 'On Duty',
      count: attendanceCount,
      description: 'Employees attended today',
      icon: Users,
      iconColor: 'text-green-700',
      iconBg: 'bg-green-50',
    },
    {
      title: 'On Leave',
      count: absentCount,
      description: 'Approved leave today',
      icon: BriefcaseBusiness,
      iconColor: 'text-blue-700',
      iconBg: 'bg-blue-50',
    },
    {
      title: 'Working Remotely',
      count: wfhCount,
      description: 'Approved WFH today',
      icon: House,
      iconColor: 'text-purple-700',
      iconBg: 'bg-purple-50',
    },
    {
      title: 'Pending Requests',
      count: pendingRequestCount,
      description: 'Requests awaiting approval',
      icon: Clock,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50',
    },
  ]

  return (
    <div className="space-y-6 p-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Workforce Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View company-wide attendance, leave, WFH, Comp Off and company holidays.
          </p>
        </div>

        <button
          onClick={handleRefresh}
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

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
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
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>
                  <h3 className="mt-2 text-3xl font-bold text-slate-800">
                    {loading ? '--' : card.count}
                  </h3>
                </div>

                <div className={`rounded-xl p-3 ${card.iconBg}`}>
                  <Icon size={22} className={card.iconColor} />
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                {card.description}
              </p>
            </div>
          )
        })}
      </div>

      {/* Calendar Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={goPrevious}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
          >
            <ChevronLeft size={18} />
          </button>

          <h2 className="min-w-[180px] text-center text-lg font-semibold text-slate-800">
            {view === 'month' ? monthLabel : weekLabel}
          </h2>

          <button
            onClick={goNext}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
          >
            <ChevronRight size={18} />
          </button>

          <button
            onClick={() => {
              setCurrentDate(new Date())
              setSelectedDay(null)
            }}
            className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
          >
            Today
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Holiday Year Filter */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3">
            <CalendarDays size={15} className="text-slate-500" />

            <select
              value={currentYear}
              onChange={(e) => {
                const year = Number(e.target.value)

                setCurrentDate((prev) => {
                  const month = prev.getMonth()
                  const day = Math.min(
                    prev.getDate(),
                    new Date(year, month + 1, 0).getDate()
                  )

                  return new Date(year, month, day)
                })

                setSelectedDay(null)
              }}
              className="bg-transparent py-2 text-sm outline-none"
            >
              {Array.from(
                { length: 7 },
                (_, index) => new Date().getFullYear() - 2 + index
              ).map((year) => (
                <option key={year} value={year}>
                  Holiday Year: {year}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedTeam}
            onChange={(e) => {
              setSelectedTeam(e.target.value)
              setSelectedEmployee('all')
              setSelectedDay(null)
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            <option value="all">All Teams</option>

            {teams.map((team) => (
              <option key={team.team_id} value={team.team_id}>
                {team.team_name}
              </option>
            ))}
          </select>

          <select
            value={selectedEmployee}
            onChange={(e) => {
              setSelectedEmployee(e.target.value)
              setSelectedDay(null)
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            <option value="all">All Employees</option>

            {teamFilteredEmployees.map((employee) => (
              <option
                key={employee.employee_id}
                value={employee.employee_id}
              >
                {employee.full_name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3">
            <Filter size={15} className="text-slate-500" />

            <select
              value={activityFilter}
              onChange={(e) => {
                setActivityFilter(e.target.value as ActivityFilter)
                setSelectedDay(null)
              }}
              className="bg-transparent py-2 text-sm outline-none"
            >
              <option value="all">All Activities</option>
              <option value="attendance">Attendance</option>
              <option value="Leave">Leave</option>
              <option value="WFH">WFH</option>
              <option value="Comp Off">Comp Off</option>
              <option value="Company Holiday">Company Holiday</option>
            </select>
          </div>

          <div className="flex rounded-lg bg-slate-100 p-1">
            <button
              onClick={() => {
                setView('month')
                setSelectedDay(null)
              }}
              className={`rounded-md px-3 py-2 text-sm ${
                view === 'month'
                  ? 'bg-white font-semibold text-blue-700 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Month
            </button>

            <button
              onClick={() => {
                setView('week')
                setSelectedDay(null)
              }}
              className={`rounded-md px-3 py-2 text-sm ${
                view === 'week'
                  ? 'bg-white font-semibold text-blue-700 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Week
            </button>
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap gap-4">
          {activityTypes.map((type) => (
            <div key={type.label} className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${type.color}`}
              />
              <span className="text-xs text-slate-600">
                {type.label}
              </span>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500">
            Loading calendar...
          </div>
        ) : (
          <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-slate-200">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
              (weekday) => (
                <div
                  key={weekday}
                  className="border-b border-r border-slate-200 bg-slate-50 p-3 text-center text-xs font-semibold text-slate-600"
                >
                  {weekday}
                </div>
              )
            )}

            {calendarDays.map((date) => {
              const dateString = formatDate(date)

              const dayEvents = visibleEvents.filter(
                (event) => event.date === dateString
              )

              const isCurrentMonth =
                date.getMonth() === currentMonth &&
                date.getFullYear() === currentYear

              const isToday = dateString === today

              return (
                <button
                  key={dateString}
                  onClick={() => setSelectedDay(dateString)}
                  className={`min-h-[120px] border-b border-r border-slate-200 p-2 text-left transition hover:bg-blue-50 ${
                    !isCurrentMonth && view === 'month'
                      ? 'bg-slate-50'
                      : 'bg-white'
                  } ${
                    selectedDay === dateString
                      ? 'ring-2 ring-inset ring-blue-500'
                      : ''
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                      isToday
                        ? 'bg-blue-700 font-bold text-white'
                        : isCurrentMonth || view === 'week'
                          ? 'text-slate-700'
                          : 'text-slate-300'
                    }`}
                  >
                    {date.getDate()}
                  </span>

                  <div className="mt-2 space-y-1">
                    {dayEvents.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        className={`truncate rounded px-1.5 py-1 text-[10px] font-medium ${event.color}`}
                        title={
                          event.category === 'Company Holiday'
                            ? event.title
                            : `${event.employee}: ${event.title}`
                        }
                      >
                        {event.category === 'Company Holiday'
                          ? `Holiday: ${event.title}`
                          : `${event.employee}: ${event.title}`}
                      </div>
                    ))}

                    {dayEvents.length > 3 && (
                      <p className="px-1 text-[10px] font-medium text-slate-500">
                        +{dayEvents.length - 3} more
                      </p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Monthly Company Holidays */}
      <div className="rounded-xl border border-red-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-50 p-2.5">
              <CalendarDays size={21} className="text-red-600" />
            </div>

            <div>
              <h2 className="font-semibold text-slate-800">
                Company Holidays
              </h2>

              <p className="text-sm text-slate-500">
                Official holidays for {monthLabel}
              </p>
            </div>
          </div>

          <span className="w-fit rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
            {monthlyHolidays.length}{' '}
            {monthlyHolidays.length === 1 ? 'Holiday' : 'Holidays'}
          </span>
        </div>

        {monthlyHolidays.length === 0 ? (
          <div className="rounded-lg bg-slate-50 py-8 text-center">
            <CalendarDays
              size={28}
              className="mx-auto mb-2 text-slate-300"
            />

            <p className="text-sm font-medium text-slate-600">
              No company holidays declared for {monthLabel}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Holidays added by HR will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600">
                    Holiday Name
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600">
                    Date
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600">
                    Day
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-600">
                    Type
                  </th>
                </tr>
              </thead>

              <tbody>
                {monthlyHolidays.map((holiday) => {
                  const holidayDate = String(
                    holiday.holiday_date
                  ).slice(0, 10)

                  return (
                    <tr
                      key={holiday.holiday_id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-4 py-3">
                        <p className="text-sm font-semibold text-slate-800">
                          {holiday.holiday_name}
                        </p>

                        {holiday.description && (
                          <p className="mt-1 text-xs text-slate-500">
                            {holiday.description}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 text-sm text-slate-600">
                        {displayDate(holidayDate)}
                      </td>

                      <td className="px-4 py-3">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {getWeekday(holidayDate)}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-sm text-slate-600">
                        {holiday.holiday_type || '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Date Activities */}
      {selectedDay && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-800">
                Daily Activities
              </h2>

              <p className="text-sm text-slate-500">
                {displayDate(selectedDay)}
              </p>
            </div>

            <button
              onClick={() => setSelectedDay(null)}
              className="text-sm text-blue-700 hover:underline"
            >
              Close
            </button>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No activities for this date.
            </p>
          ) : (
            <div className="space-y-3">
              {selectedDayEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col gap-2 rounded-lg border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-slate-800">
                      {event.category === 'Company Holiday'
                        ? event.title
                        : event.employee}
                    </p>

                    <p className="text-sm text-slate-500">
                      {event.category === 'Company Holiday'
                        ? 'Company-wide holiday'
                        : event.title}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${event.color}`}
                  >
                    {event.category === 'Company Holiday'
                      ? 'Company Holiday'
                      : `${event.category} · ${
                          event.category === 'attendance'
                            ? getattendanceLabel(event.status)
                            : getStatusLabel(event.status)
                        }`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default HRCalendar