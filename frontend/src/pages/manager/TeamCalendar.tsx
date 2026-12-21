// import { useEffect, useMemo, useState } from 'react'
// import {
//   CalendarDays,
//   ChevronLeft,
//   ChevronRight,
//   RefreshCw,
//   Users,
//   Clock,
//   CalendarCheck,
//   Coffee,
//   House,
//   CheckCircle2,
//   XCircle,
//   AlertCircle,
//   Filter,
//   ClipboardList,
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

// type CalendarView = 'month' | 'week'

// type Category = 'attendance' | 'leave' | 'wfh' | 'compoff'

// type ActivityFilter = 'all' | Category

// type CalendarEvent = {
//   id: string
//   date: string
//   title: string
//   employee: string
//   employeeId: number
//   category: Category
//   status: string
// }

// const categoryColors: Record<Category, string> = {
//   attendance: 'bg-blue-100 text-blue-700 border-blue-200',
//   leave: 'bg-purple-100 text-purple-700 border-purple-200',
//   wfh: 'bg-emerald-100 text-emerald-700 border-emerald-200',
//   compoff: 'bg-orange-100 text-orange-700 border-orange-200',
// }

// const categoryDots: Record<Category, string> = {
//   attendance: 'bg-blue-500',
//   leave: 'bg-purple-500',
//   wfh: 'bg-emerald-500',
//   compoff: 'bg-orange-500',
// }

// const categoryLabels: Record<Category, string> = {
//   attendance: 'attendance',
//   leave: 'Leave',
//   wfh: 'Work From Home',
//   compoff: 'Comp-Off',
// }

// const toDateKey = (date: Date) => {
//   const year = date.getFullYear()
//   const month = String(date.getMonth() + 1).padStart(2, '0')
//   const day = String(date.getDate()).padStart(2, '0')

//   return `${year}-${month}-${day}`
// }

// const parseDate = (value: string | Date) => {
//   if (value instanceof Date) return value

//   const [year, month, day] = String(value)
//     .slice(0, 10)
//     .split('-')
//     .map(Number)

//   return new Date(year, month - 1, day)
// }

// const startOfWeek = (date: Date) => {
//   const result = new Date(date)
//   const day = result.getDay()
//   const difference = day === 0 ? -6 : 1 - day

//   result.setDate(result.getDate() + difference)
//   result.setHours(0, 0, 0, 0)

//   return result
// }

// const endOfWeek = (date: Date) => {
//   const result = startOfWeek(date)
//   result.setDate(result.getDate() + 6)

//   return result
// }

// const isWeekend = (date: Date) => {
//   return date.getDay() === 0 || date.getDay() === 6
// }

// const isWorkingDay = (date: Date) => !isWeekend(date)

// const formatDate = (date: Date) =>
//   date.toLocaleDateString('en-IN', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric',
//   })

// const getStatusColor = (status: string) => {
//   const value = status.toLowerCase()

//   if (value === 'approved' || value === 'present') {
//     return 'text-emerald-600'
//   }

//   if (value === 'rejected' || value === 'absent') {
//     return 'text-red-600'
//   }

//   if (value === 'pending' || value === 'late') {
//     return 'text-amber-600'
//   }

//   return 'text-gray-600'
// }

// const TeamCalendar = () => {
//   const [attendance, setattendance] = useState<attendance[]>([])
//   const [leaves, setLeaves] = useState<LeaveRequest[]>([])
//   const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
//   const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])
//   const [employees, setEmployees] = useState<Employee[]>([])

//   const [currentDate, setCurrentDate] = useState(new Date())
//   const [view, setView] = useState<CalendarView>('month')
//   const [selectedEmployee, setSelectedEmployee] = useState('all')
//   const [selectedDay, setSelectedDay] = useState(toDateKey(new Date()))
//   const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all')

//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')

//   const loadCalendarData = async () => {
//     try {
//       setLoading(true)
//       setError('')

//       const [
//         attendanceData,
//         leaveData,
//         wfhData,
//         compOffData,
//         employeeData,
//       ] = await Promise.all([
//         getAllattendance(),
//         getAllLeaveRequests(),
//         getAllWFHRequests(),
//         getAllCompOffRequests(),
//         getAllEmployees(),
//       ])

//       setattendance(attendanceData)
//       setLeaves(leaveData)
//       setWfhRequests(wfhData)
//       setCompOffRequests(compOffData)
//       setEmployees(employeeData)
//     } catch (err) {
//       console.error('Failed to load team calendar:', err)
//       setError('Unable to load calendar data. Please try again.')
//     } finally {
//       setLoading(false)
//     }
//   }

//   useEffect(() => {
//     loadCalendarData()
//   }, [])

//   const employeeMap = useMemo(() => {
//     const map = new Map<number, string>()

//     employees.forEach((employee) => {
//       map.set(employee.employee_id, employee.full_name)
//     })

//     return map
//   }, [employees])

//   const activeEmployees = useMemo(
//     () => employees.filter((employee) => employee.is_active),
//     [employees]
//   )

//   // Build calendar events
//   const allEvents = useMemo<CalendarEvent[]>(() => {
//     const events: CalendarEvent[] = []

//     // attendance events, including Present, absent, Late and Half Day
//     attendance.forEach((record) => {
//       const employeeId = record.employee_id
//       const employeeName =
//         employeeMap.get(employeeId) || 'Unknown Employee'

//       events.push({
//         id: `attendance-${record.attendance_id}`,
//         date: String(record.attendance_date).slice(0, 10),
//         title: `attendance - ${record.status}`,
//         employee: employeeName,
//         employeeId,
//         category: 'attendance',
//         status: String(record.status).toLowerCase(),
//       })
//     })

//     // Leave events - working days only
//     leaves.forEach((request) => {
//       const status = String(request.status).toLowerCase()

//       if (status === 'rejected' || status === 'cancelled') return

//       const employeeId = request.employee_id
//       const employeeName =
//         employeeMap.get(employeeId) || 'Unknown Employee'

//       const start = parseDate(request.start_date)
//       const end = parseDate(request.end_date)
//       const current = new Date(start)

//       while (current <= end) {
//         if (isWorkingDay(current)) {
//           events.push({
//             id: `leave-${request.leave_request_id}-${toDateKey(current)}`,
//             date: toDateKey(current),
//             title: `Leave - ${status}`,
//             employee: employeeName,
//             employeeId,
//             category: 'leave',
//             status,
//           })
//         }

//         current.setDate(current.getDate() + 1)
//       }
//     })

//     // WFH events - working days only
//     wfhRequests.forEach((request) => {
//       const status = String(request.status).toLowerCase()

//       if (status === 'rejected' || status === 'cancelled') return

//       const employeeId = request.employee_id
//       const employeeName =
//         employeeMap.get(employeeId) || 'Unknown Employee'

//       const start = parseDate(request.start_date)
//       const end = parseDate(request.end_date)
//       const current = new Date(start)

//       while (current <= end) {
//         if (isWorkingDay(current)) {
//           events.push({
//             id: `wfh-${request.wfh_request_id}-${toDateKey(current)}`,
//             date: toDateKey(current),
//             title: `WFH - ${status}`,
//             employee: employeeName,
//             employeeId,
//             category: 'wfh',
//             status,
//           })
//         }

//         current.setDate(current.getDate() + 1)
//       }
//     })

//     // Comp-Off events
//     compOffRequests.forEach((request) => {
//       const status = String(request.status).toLowerCase()

//       if (status !== 'pending' && status !== 'approved') return

//       const employeeId = request.employee_id
//       const employeeName =
//         employeeMap.get(employeeId) || 'Unknown Employee'

//       events.push({
//         id: `compoff-${request.comp_off_request_id}`,
//         date: String(request.requested_date).slice(0, 10),
//         title: `Comp-Off - ${status}`,
//         employee: employeeName,
//         employeeId,
//         category: 'compoff',
//         status,
//       })
//     })

//     return events
//   }, [
//     attendance,
//     leaves,
//     wfhRequests,
//     compOffRequests,
//     employeeMap,
//   ])

//   // Employee filter
//   const filteredEvents = useMemo(() => {
//     if (selectedEmployee === 'all') return allEvents

//     return allEvents.filter(
//       (event) => event.employeeId === Number(selectedEmployee)
//     )
//   }, [allEvents, selectedEmployee])

//   // Current month events
//   const monthEvents = useMemo(() => {
//     return filteredEvents.filter((event) => {
//       const date = parseDate(event.date)

//       return (
//         date.getMonth() === currentDate.getMonth() &&
//         date.getFullYear() === currentDate.getFullYear()
//       )
//     })
//   }, [filteredEvents, currentDate])

//   // Calendar dates
//   const calendarDates = useMemo(() => {
//     if (view === 'week') {
//       const start = startOfWeek(currentDate)

//       return Array.from({ length: 7 }, (_, index) => {
//         const date = new Date(start)
//         date.setDate(start.getDate() + index)
//         return date
//       })
//     }

//     const firstDay = new Date(
//       currentDate.getFullYear(),
//       currentDate.getMonth(),
//       1
//     )

//     const lastDay = new Date(
//       currentDate.getFullYear(),
//       currentDate.getMonth() + 1,
//       0
//     )

//     const start = startOfWeek(firstDay)
//     const end = endOfWeek(lastDay)

//     const dates: Date[] = []
//     const date = new Date(start)

//     while (date <= end) {
//       dates.push(new Date(date))
//       date.setDate(date.getDate() + 1)
//     }

//     return dates
//   }, [currentDate, view])

//   const selectedDayEvents = filteredEvents.filter(
//     (event) => event.date === selectedDay
//   )

//   const selectedDate = parseDate(selectedDay)
//   const todayKey = toDateKey(new Date())

//   // Selected-day activity groups
//   // Missing attendance is not calculated for future dates or weekends.
//   // Approved leave and WFH employees are excluded.

//   // Monthly activity history
//   const activityEvents = monthEvents
//     .filter((event) => {
//       return (
//         activityFilter === 'all' ||
//         event.category === activityFilter
//       )
//     })
//     .sort((a, b) => b.date.localeCompare(a.date))

//   const getEventsForDate = (date: Date) => {
//     const key = toDateKey(date)

//     return filteredEvents.filter((event) => event.date === key)
//   }

//   const navigate = (direction: number) => {
//     const nextDate = new Date(currentDate)

//     if (view === 'month') {
//       nextDate.setMonth(nextDate.getMonth() + direction)
//     } else {
//       nextDate.setDate(nextDate.getDate() + direction * 7)
//     }

//     setCurrentDate(nextDate)
//   }

//   const goToToday = () => {
//     const today = new Date()
//     setCurrentDate(today)
//     setSelectedDay(toDateKey(today))
//   }

//   const getCalendarTitle = () => {
//     if (view === 'month') {
//       return currentDate.toLocaleDateString('en-IN', {
//         month: 'long',
//         year: 'numeric',
//       })
//     }

//     const start = startOfWeek(currentDate)
//     const end = endOfWeek(currentDate)

//     return `${formatDate(start)} - ${formatDate(end)}`
//   }

//   // Monthly summary cards
//   const summaryCards = [
//     {
//       title: 'attendance',
//       value: monthEvents.filter(
//         (event) => event.category === 'attendance'
//       ).length,
//       icon: CalendarCheck,
//       color: 'text-blue-600',
//       bg: 'bg-blue-50',
//     },
//     {
//       title: 'absent',
//       value: monthEvents.filter(
//         (event) =>
//           event.category === 'attendance' &&
//           event.status === 'absent'
//       ).length,
//       icon: XCircle,
//       color: 'text-red-600',
//       bg: 'bg-red-50',
//     },
//     {
//       title: 'Leave',
//       value: monthEvents.filter(
//         (event) => event.category === 'leave'
//       ).length,
//       icon: Coffee,
//       color: 'text-purple-600',
//       bg: 'bg-purple-50',
//     },
//     {
//       title: 'Work From Home',
//       value: monthEvents.filter(
//         (event) => event.category === 'wfh'
//       ).length,
//       icon: House,
//       color: 'text-emerald-600',
//       bg: 'bg-emerald-50',
//     },
//     {
//       title: 'Comp-Off',
//       value: monthEvents.filter(
//         (event) => event.category === 'compoff'
//       ).length,
//       icon: Clock,
//       color: 'text-orange-600',
//       bg: 'bg-orange-50',
//     },
//   ]

//   const activityFilters: {
//     label: string
//     value: ActivityFilter
//   }[] = [
//     { label: 'All', value: 'all' },
//     { label: 'attendance', value: 'attendance' },
//     { label: 'Leave', value: 'leave' },
//     { label: 'WFH', value: 'wfh' },
//     { label: 'Comp-Off', value: 'compoff' },
//   ]

//   return (
//     <div className="space-y-6 p-4 md:p-6">
//       {/* Page Header */}
//       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
//         <div>
//           <h1 className="text-2xl font-bold text-gray-900">
//             Team Calendar
//           </h1>
//           <p className="mt-1 text-sm text-gray-500">
//             Monitor team attendance, absence, leave, WFH and Comp-Off activities.
//           </p>
//         </div>

//         <button
//           onClick={loadCalendarData}
//           disabled={loading}
//           className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
//         >
//           <RefreshCw
//             size={16}
//             className={loading ? 'animate-spin' : ''}
//           />
//           Refresh
//         </button>
//       </div>

//       {error && (
//         <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
//           <AlertCircle size={18} />
//           {error}
//         </div>
//       )}

//       {/* Monthly Summary Cards */}
//       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
//         {summaryCards.map((card) => {
//           const Icon = card.icon

//           return (
//             <div
//               key={card.title}
//               className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
//             >
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm font-medium text-gray-500">
//                     {card.title}
//                   </p>
//                   <p className="mt-2 text-2xl font-bold text-gray-900">
//                     {card.value}
//                   </p>
//                   <p className="mt-1 text-xs text-gray-400">
//                     This month
//                   </p>
//                 </div>

//                 <div className={`rounded-xl p-3 ${card.bg}`}>
//                   <Icon size={23} className={card.color} />
//                 </div>
//               </div>
//             </div>
//           )
//         })}
//       </div>

//       {/* Calendar */}
//       <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
//         <div className="flex flex-col gap-4 border-b border-gray-200 p-4 lg:flex-row lg:items-center lg:justify-between">
//           <div className="flex items-center gap-3">
//             <div className="rounded-lg bg-blue-50 p-2.5">
//               <CalendarDays className="text-blue-600" size={21} />
//             </div>

//             <div>
//               <h2 className="font-semibold text-gray-900">
//                 {getCalendarTitle()}
//               </h2>
//               <p className="text-xs text-gray-500">
//                 Monday - Sunday
//               </p>
//             </div>
//           </div>

//           <div className="flex flex-wrap items-center gap-2">
//             <div className="flex rounded-lg border border-gray-200 p-1">
//               <button
//                 onClick={() => setView('month')}
//                 className={`rounded-md px-3 py-1.5 text-sm ${
//                   view === 'month'
//                     ? 'bg-blue-600 text-white'
//                     : 'text-gray-600 hover:bg-gray-100'
//                 }`}
//               >
//                 Month
//               </button>

//               <button
//                 onClick={() => setView('week')}
//                 className={`rounded-md px-3 py-1.5 text-sm ${
//                   view === 'week'
//                     ? 'bg-blue-600 text-white'
//                     : 'text-gray-600 hover:bg-gray-100'
//                 }`}
//               >
//                 Week
//               </button>
//             </div>

//             <button
//               onClick={() => navigate(-1)}
//               className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
//               aria-label="Previous"
//             >
//               <ChevronLeft size={18} />
//             </button>

//             <button
//               onClick={goToToday}
//               className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
//             >
//               Today
//             </button>

//             <button
//               onClick={() => navigate(1)}
//               className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
//               aria-label="Next"
//             >
//               <ChevronRight size={18} />
//             </button>

//             <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
//               <Filter size={16} className="text-gray-400" />

//               <select
//                 value={selectedEmployee}
//                 onChange={(event) =>
//                   setSelectedEmployee(event.target.value)
//                 }
//                 className="max-w-[160px] bg-transparent text-sm text-gray-700 outline-none"
//               >
//                 <option value="all">All Employees</option>

//                 {activeEmployees.map((employee) => (
//                   <option
//                     key={employee.employee_id}
//                     value={employee.employee_id}
//                   >
//                     {employee.full_name}
//                   </option>
//                 ))}
//               </select>
//             </div>
//           </div>
//         </div>

//         {/* Calendar Legend */}
//         <div className="flex flex-wrap gap-4 border-b border-gray-100 px-4 py-3">
//           {(Object.keys(categoryLabels) as Category[]).map(
//             (category) => (
//               <div
//                 key={category}
//                 className="flex items-center gap-2 text-xs text-gray-600"
//               >
//                 <span
//                   className={`h-2.5 w-2.5 rounded-full ${categoryDots[category]}`}
//                 />
//                 {categoryLabels[category]}
//               </div>
//             )
//           )}
//         </div>

//         {/* Weekday Headers */}
//         <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
//           {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
//             (day) => (
//               <div
//                 key={day}
//                 className="py-3 text-center text-xs font-semibold text-gray-500"
//               >
//                 {day}
//               </div>
//             )
//           )}
//         </div>

//         {/* Calendar Dates */}
//         {loading ? (
//           <div className="flex min-h-[300px] items-center justify-center">
//             <RefreshCw
//               className="animate-spin text-blue-600"
//               size={25}
//             />
//           </div>
//         ) : (
//           <div className="grid grid-cols-7">
//             {calendarDates.map((date) => {
//               const dateKey = toDateKey(date)
//               const events = getEventsForDate(date)
//               const isCurrentMonth =
//                 date.getMonth() === currentDate.getMonth()
//               const isSelected = selectedDay === dateKey
//               const isToday = dateKey === todayKey
//               const weekend = isWeekend(date)

//               return (
//                 <button
//                   key={dateKey}
//                   onClick={() => setSelectedDay(dateKey)}
//                   className={`min-h-[115px] border-b border-r border-gray-100 p-2 text-left transition hover:bg-blue-50/50 sm:min-h-[135px] ${
//                     weekend ? 'bg-gray-50' : 'bg-white'
//                   } ${
//                     view === 'month' && !isCurrentMonth
//                       ? 'opacity-40'
//                       : ''
//                   } ${
//                     isSelected
//                       ? 'bg-blue-50 ring-2 ring-inset ring-blue-500'
//                       : ''
//                   }`}
//                 >
//                   <div className="mb-2 flex items-center justify-between">
//                     <span
//                       className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium ${
//                         isToday
//                           ? 'bg-blue-600 text-white'
//                           : weekend
//                             ? 'text-gray-400'
//                             : 'text-gray-700'
//                       }`}
//                     >
//                       {date.getDate()}
//                     </span>

//                     {events.length > 0 && (
//                       <span className="text-[10px] text-gray-400">
//                         {events.length} activities
//                       </span>
//                     )}
//                   </div>

//                   <div className="space-y-1">
//                     {events.slice(0, 3).map((event) => (
//                       <div
//                         key={event.id}
//                         className={`truncate rounded border px-1.5 py-1 text-[10px] font-medium sm:text-xs ${
//                           event.category === 'attendance' &&
//                           event.status === 'absent'
//                             ? 'border-red-200 bg-red-100 text-red-700'
//                             : categoryColors[event.category]
//                         }`}
//                         title={`${event.employee} - ${event.title}`}
//                       >
//                         <span className="hidden sm:inline">
//                           {event.employee.split(' ')[0]}:
//                         </span>{' '}
//                         {event.category === 'attendance' &&
//                         event.status === 'absent'
//                           ? 'absent'
//                           : categoryLabels[event.category]}
//                       </div>
//                     ))}

//                     {events.length > 3 && (
//                       <p className="pl-1 text-[10px] text-gray-500">
//                         +{events.length - 3} more
//                       </p>
//                     )}
//                   </div>
//                 </button>
//               )
//             })}
//           </div>
//         )}
//       </div>


//       {/* Selected Day Activities */}
//       <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
//         <div className="mb-4 flex items-center gap-2">
//           <Users size={20} className="text-blue-600" />
//           <div>
//             <h2 className="font-semibold text-gray-900">
//               Selected Day Activities
//             </h2>
//             <p className="text-sm text-gray-500">
//               Activities recorded on {formatDate(selectedDate)}
//             </p>
//           </div>
//         </div>

//         {selectedDayEvents.length === 0 ? (
//           <div className="rounded-lg bg-gray-50 py-10 text-center">
//             <CalendarDays
//               size={30}
//               className="mx-auto mb-2 text-gray-300"
//             />
//             <p className="text-sm font-medium text-gray-600">
//               No activities found
//             </p>
//             <p className="mt-1 text-xs text-gray-400">
//               There are no recorded team activities for this date.
//             </p>
//           </div>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[650px] text-left text-sm">
//               <thead>
//                 <tr className="border-b border-gray-100 text-xs text-gray-500">
//                   <th className="px-3 py-3 font-medium">Employee</th>
//                   <th className="px-3 py-3 font-medium">Activity</th>
//                   <th className="px-3 py-3 font-medium">Date</th>
//                   <th className="px-3 py-3 font-medium">Status</th>
//                 </tr>
//               </thead>

//               <tbody>
//                 {selectedDayEvents.map((event) => (
//                   <tr
//                     key={event.id}
//                     className="border-b border-gray-50 last:border-0"
//                   >
//                     <td className="px-3 py-3 font-medium text-gray-800">
//                       {event.employee}
//                     </td>

//                     <td className="px-3 py-3">
//                       <span
//                         className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
//                           event.category === 'attendance' &&
//                           event.status === 'absent'
//                             ? 'border-red-200 bg-red-100 text-red-700'
//                             : categoryColors[event.category]
//                         }`}
//                       >
//                         {event.category === 'attendance' &&
//                         event.status === 'absent'
//                           ? 'absent'
//                           : categoryLabels[event.category]}
//                       </span>
//                     </td>

//                     <td className="px-3 py-3 text-gray-600">
//                       {formatDate(parseDate(event.date))}
//                     </td>

//                     <td className="px-3 py-3">
//                       <span
//                         className={`inline-flex items-center gap-1 text-xs font-medium capitalize ${getStatusColor(event.status)}`}
//                       >
//                         {event.status === 'approved' ||
//                         event.status === 'present' ? (
//                           <CheckCircle2 size={14} />
//                         ) : event.status === 'rejected' ||
//                           event.status === 'absent' ? (
//                           <XCircle size={14} />
//                         ) : (
//                           <Clock size={14} />
//                         )}
//                         {event.status.replace('_', ' ')}
//                       </span>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>

//       {/* Monthly Activity History */}
//       <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
//         <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
//           <div className="flex items-center gap-2">
//             <ClipboardList size={20} className="text-blue-600" />
//             <div>
//               <h2 className="font-semibold text-gray-900">
//                 Monthly Activity History
//               </h2>
//               <p className="text-sm text-gray-500">
//                 {currentDate.toLocaleDateString('en-IN', {
//                   month: 'long',
//                   year: 'numeric',
//                 })}
//               </p>
//             </div>
//           </div>

//           <div className="flex flex-wrap gap-2">
//             {activityFilters.map((filter) => (
//               <button
//                 key={filter.value}
//                 onClick={() => setActivityFilter(filter.value)}
//                 className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
//                   activityFilter === filter.value
//                     ? 'bg-blue-600 text-white'
//                     : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
//                 }`}
//               >
//                 {filter.label}
//               </button>
//             ))}
//           </div>
//         </div>

//         {activityEvents.length === 0 ? (
//           <div className="rounded-lg bg-gray-50 py-8 text-center">
//             <ClipboardList
//               size={28}
//               className="mx-auto mb-2 text-gray-300"
//             />
//             <p className="text-sm text-gray-500">
//               No activities found for this filter.
//             </p>
//           </div>
//         ) : (
//           <div className="space-y-3">
//             {activityEvents.map((event) => (
//               <div
//                 key={event.id}
//                 className="flex flex-col gap-3 rounded-lg border border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between"
//               >
//                 <div className="flex items-center gap-3">
//                   <div
//                     className={`h-2.5 w-2.5 shrink-0 rounded-full ${
//                       event.category === 'attendance' &&
//                       event.status === 'absent'
//                         ? 'bg-red-500'
//                         : categoryDots[event.category]
//                     }`}
//                   />

//                   <div>
//                     <p className="text-sm font-medium text-gray-800">
//                       {event.employee}
//                     </p>
//                     <p className="mt-0.5 text-xs text-gray-500">
//                       {event.category === 'attendance' &&
//                       event.status === 'absent'
//                         ? 'absent'
//                         : categoryLabels[event.category]}
//                     </p>
//                   </div>
//                 </div>

//                 <div className="flex items-center gap-4 sm:justify-end">
//                   <span className="text-xs text-gray-500">
//                     {formatDate(parseDate(event.date))}
//                   </span>

//                   <span
//                     className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
//                       event.category === 'attendance' &&
//                       event.status === 'absent'
//                         ? 'bg-red-100 text-red-700'
//                         : categoryColors[event.category]
//                     }`}
//                   >
//                     {event.status.replace('_', ' ')}
//                   </span>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   )
// }

// export default TeamCalendar



import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Users,
  Clock,
  CalendarCheck,
  Coffee,
  House,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Filter,
  ClipboardList,
  Building2,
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
  getCompanyHolidays,
  type CompanyHoliday,
} from '../../services/calendarService'

type CalendarView = 'month' | 'week'

type Category =
  | 'attendance'
  | 'leave'
  | 'wfh'
  | 'compoff'
  | 'holiday'

type ActivityFilter = 'all' | Category

type CalendarEvent = {
  id: string
  date: string
  title: string
  employee: string
  employeeId: number
  category: Category
  status: string
}

const categoryColors: Record<Category, string> = {
  attendance: 'bg-blue-100 text-blue-700 border-blue-200',
  leave: 'bg-purple-100 text-purple-700 border-purple-200',
  wfh: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  compoff: 'bg-orange-100 text-orange-700 border-orange-200',
  holiday: 'bg-red-100 text-red-700 border-red-200',
}

const categoryDots: Record<Category, string> = {
  attendance: 'bg-blue-500',
  leave: 'bg-purple-500',
  wfh: 'bg-emerald-500',
  compoff: 'bg-orange-500',
  holiday: 'bg-red-500',
}

const categoryLabels: Record<Category, string> = {
  attendance: 'Attendance',
  leave: 'Leave',
  wfh: 'Work From Home',
  compoff: 'Comp-Off',
  holiday: 'Company Holiday',
}

const toDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const parseDate = (value: string | Date) => {
  if (value instanceof Date) return value

  const [year, month, day] = String(value)
    .slice(0, 10)
    .split('-')
    .map(Number)

  return new Date(year, month - 1, day)
}

const startOfWeek = (date: Date) => {
  const result = new Date(date)
  const day = result.getDay()
  const difference = day === 0 ? -6 : 1 - day

  result.setDate(result.getDate() + difference)
  result.setHours(0, 0, 0, 0)

  return result
}

const endOfWeek = (date: Date) => {
  const result = startOfWeek(date)
  result.setDate(result.getDate() + 6)

  return result
}

const isWeekend = (date: Date) => {
  return date.getDay() === 0 || date.getDay() === 6
}

const isWorkingDay = (date: Date) => !isWeekend(date)

const formatDate = (date: Date) =>
  date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

const getStatusColor = (status: string) => {
  const value = status.toLowerCase()

  if (
    value === 'approved' ||
    value === 'present' ||
    value === 'active'
  ) {
    return 'text-emerald-600'
  }

  if (value === 'rejected' || value === 'absent') {
    return 'text-red-600'
  }

  if (value === 'pending' || value === 'late') {
    return 'text-amber-600'
  }

  return 'text-gray-600'
}

const TeamCalendar = () => {
  const [attendance, setattendance] = useState<attendance[]>([])
  const [leaves, setLeaves] = useState<LeaveRequest[]>([])
  const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
  const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [companyHolidays, setCompanyHolidays] = useState<CompanyHoliday[]>([])

  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<CalendarView>('month')
  const [selectedEmployee, setSelectedEmployee] = useState('all')
  const [selectedDay, setSelectedDay] = useState(toDateKey(new Date()))
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const calendarYear = currentDate.getFullYear()

  const loadCalendarData = async () => {
    try {
      setLoading(true)
      setError('')

      const [
        attendanceData,
        leaveData,
        wfhData,
        compOffData,
        employeeData,
      ] = await Promise.all([
        getAllattendance(),
        getAllLeaveRequests(),
        getAllWFHRequests(),
        getAllCompOffRequests(),
        getAllEmployees(),
      ])

      setattendance(attendanceData)
      setLeaves(leaveData)
      setWfhRequests(wfhData)
      setCompOffRequests(compOffData)
      setEmployees(employeeData)
    } catch (err) {
      console.error('Failed to load team calendar:', err)
      setError('Unable to load calendar data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Load company holidays for the displayed calendar year.
  const loadHolidays = async (year: number) => {
    try {
      const holidayData = await getCompanyHolidays(year)

      setCompanyHolidays(
        holidayData.filter((holiday) => holiday.is_active)
      )
    } catch (err) {
      console.error('Failed to load company holidays:', err)
    }
  }

  useEffect(() => {
    void loadCalendarData()
  }, [])

  useEffect(() => {
    void loadHolidays(calendarYear)
  }, [calendarYear])

  const employeeMap = useMemo(() => {
    const map = new Map<number, string>()

    employees.forEach((employee) => {
      map.set(employee.employee_id, employee.full_name)
    })

    return map
  }, [employees])

  const activeEmployees = useMemo(
    () => employees.filter((employee) => employee.is_active),
    [employees]
  )

  // Build calendar events.
  const allEvents = useMemo<CalendarEvent[]>(() => {
    const events: CalendarEvent[] = []

    // Attendance events.
    attendance.forEach((record) => {
      const employeeId = record.employee_id
      const employeeName =
        employeeMap.get(employeeId) || 'Unknown Employee'

      events.push({
        id: `attendance-${record.attendance_id}`,
        date: String(record.attendance_date).slice(0, 10),
        title: `Attendance - ${record.status}`,
        employee: employeeName,
        employeeId,
        category: 'attendance',
        status: String(record.status).toLowerCase(),
      })
    })

    // Leave events - working days only.
    leaves.forEach((request) => {
      const status = String(request.status).toLowerCase()

      if (status === 'rejected' || status === 'cancelled') return

      const employeeId = request.employee_id
      const employeeName =
        employeeMap.get(employeeId) || 'Unknown Employee'

      const start = parseDate(request.start_date)
      const end = parseDate(request.end_date)
      const current = new Date(start)

      while (current <= end) {
        if (isWorkingDay(current)) {
          events.push({
            id: `leave-${request.leave_request_id}-${toDateKey(current)}`,
            date: toDateKey(current),
            title: `Leave - ${status}`,
            employee: employeeName,
            employeeId,
            category: 'leave',
            status,
          })
        }

        current.setDate(current.getDate() + 1)
      }
    })

    // WFH events - working days only.
    wfhRequests.forEach((request) => {
      const status = String(request.status).toLowerCase()

      if (status === 'rejected' || status === 'cancelled') return

      const employeeId = request.employee_id
      const employeeName =
        employeeMap.get(employeeId) || 'Unknown Employee'

      const start = parseDate(request.start_date)
      const end = parseDate(request.end_date)
      const current = new Date(start)

      while (current <= end) {
        if (isWorkingDay(current)) {
          events.push({
            id: `wfh-${request.wfh_request_id}-${toDateKey(current)}`,
            date: toDateKey(current),
            title: `WFH - ${status}`,
            employee: employeeName,
            employeeId,
            category: 'wfh',
            status,
          })
        }

        current.setDate(current.getDate() + 1)
      }
    })

    // Comp-Off events.
    compOffRequests.forEach((request) => {
      const status = String(request.status).toLowerCase()

      if (status !== 'pending' && status !== 'approved') return

      const employeeId = request.employee_id
      const employeeName =
        employeeMap.get(employeeId) || 'Unknown Employee'

      events.push({
        id: `compoff-${request.comp_off_request_id}`,
        date: String(request.requested_date).slice(0, 10),
        title: `Comp-Off - ${status}`,
        employee: employeeName,
        employeeId,
        category: 'compoff',
        status,
      })
    })

    // Company holiday events.
    companyHolidays.forEach((holiday) => {
      events.push({
        id: `holiday-${holiday.holiday_id}`,
        date: String(holiday.holiday_date).slice(0, 10),
        title: holiday.holiday_name,
        employee: 'Company',
        employeeId: 0,
        category: 'holiday',
        status: 'active',
      })
    })

    return events
  }, [
    attendance,
    leaves,
    wfhRequests,
    compOffRequests,
    companyHolidays,
    employeeMap,
  ])

  // Employee filter.
  // Company holidays are always visible, regardless of employee selection.
  const filteredEvents = useMemo(() => {
    if (selectedEmployee === 'all') return allEvents

    return allEvents.filter(
      (event) =>
        event.category === 'holiday' ||
        event.employeeId === Number(selectedEmployee)
    )
  }, [allEvents, selectedEmployee])

  // Current month events.
  const monthEvents = useMemo(() => {
    return filteredEvents.filter((event) => {
      const date = parseDate(event.date)

      return (
        date.getMonth() === currentDate.getMonth() &&
        date.getFullYear() === currentDate.getFullYear()
      )
    })
  }, [filteredEvents, currentDate])

  // Company holidays for the displayed month.
  const monthHolidays = useMemo(() => {
    return companyHolidays
      .filter((holiday) => {
        const date = parseDate(holiday.holiday_date)

        return (
          date.getMonth() === currentDate.getMonth() &&
          date.getFullYear() === currentDate.getFullYear()
        )
      })
      .sort((a, b) =>
        a.holiday_date.localeCompare(b.holiday_date)
      )
  }, [companyHolidays, currentDate])

  // Calendar dates.
  const calendarDates = useMemo(() => {
    if (view === 'week') {
      const start = startOfWeek(currentDate)

      return Array.from({ length: 7 }, (_, index) => {
        const date = new Date(start)
        date.setDate(start.getDate() + index)
        return date
      })
    }

    const firstDay = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    )

    const lastDay = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0
    )

    const start = startOfWeek(firstDay)
    const end = endOfWeek(lastDay)

    const dates: Date[] = []
    const date = new Date(start)

    while (date <= end) {
      dates.push(new Date(date))
      date.setDate(date.getDate() + 1)
    }

    return dates
  }, [currentDate, view])

  const selectedDayEvents = filteredEvents.filter(
    (event) => event.date === selectedDay
  )

  const selectedDate = parseDate(selectedDay)
  const todayKey = toDateKey(new Date())

  // Monthly activity history.
  const activityEvents = monthEvents
    .filter((event) => {
      return (
        activityFilter === 'all' ||
        event.category === activityFilter
      )
    })
    .sort((a, b) => b.date.localeCompare(a.date))

  const getEventsForDate = (date: Date) => {
    const key = toDateKey(date)

    return filteredEvents.filter((event) => event.date === key)
  }

  const navigate = (direction: number) => {
    const nextDate = new Date(currentDate)

    if (view === 'month') {
      nextDate.setMonth(nextDate.getMonth() + direction)
    } else {
      nextDate.setDate(nextDate.getDate() + direction * 7)
    }

    setCurrentDate(nextDate)
  }

  const goToToday = () => {
    const today = new Date()
    setCurrentDate(today)
    setSelectedDay(toDateKey(today))
  }

  const getCalendarTitle = () => {
    if (view === 'month') {
      return currentDate.toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      })
    }

    const start = startOfWeek(currentDate)
    const end = endOfWeek(currentDate)

    return `${formatDate(start)} - ${formatDate(end)}`
  }

  // Monthly summary cards.
  const summaryCards = [
    {
      title: 'Attendance',
      value: monthEvents.filter(
        (event) => event.category === 'attendance'
      ).length,
      icon: CalendarCheck,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Absent',
      value: monthEvents.filter(
        (event) =>
          event.category === 'attendance' &&
          event.status === 'absent'
      ).length,
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      title: 'Leave',
      value: monthEvents.filter(
        (event) => event.category === 'leave'
      ).length,
      icon: Coffee,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      title: 'Work From Home',
      value: monthEvents.filter(
        (event) => event.category === 'wfh'
      ).length,
      icon: House,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: 'Comp-Off',
      value: monthEvents.filter(
        (event) => event.category === 'compoff'
      ).length,
      icon: Clock,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
    {
      title: 'Company Holidays',
      value: monthHolidays.length,
      icon: Building2,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ]

  const activityFilters: {
    label: string
    value: ActivityFilter
  }[] = [
    { label: 'All', value: 'all' },
    { label: 'Attendance', value: 'attendance' },
    { label: 'Leave', value: 'leave' },
    { label: 'WFH', value: 'wfh' },
    { label: 'Comp-Off', value: 'compoff' },
    { label: 'Holidays', value: 'holiday' },
  ]

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Team Calendar
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor team attendance, absence, leave, WFH, Comp-Off and company holidays.
          </p>
        </div>

        <button
          onClick={() => {
            void loadCalendarData()
            void loadHolidays(calendarYear)
          }}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Monthly Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {summaryCards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.title}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    {card.title}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    This month
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${card.bg}`}>
                  <Icon size={23} className={card.color} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Calendar */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5">
              <CalendarDays className="text-blue-600" size={21} />
            </div>

            <div>
              <h2 className="font-semibold text-gray-900">
                {getCalendarTitle()}
              </h2>
              <p className="text-xs text-gray-500">
                Monday - Sunday
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-gray-200 p-1">
              <button
                onClick={() => setView('month')}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  view === 'month'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Month
              </button>

              <button
                onClick={() => setView('week')}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  view === 'week'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Week
              </button>
            </div>

            <button
              onClick={() => navigate(-1)}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
              aria-label="Previous"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              onClick={goToToday}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Today
            </button>

            <button
              onClick={() => navigate(1)}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
              aria-label="Next"
            >
              <ChevronRight size={18} />
            </button>

            <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
              <Filter size={16} className="text-gray-400" />

              <select
                value={selectedEmployee}
                onChange={(event) =>
                  setSelectedEmployee(event.target.value)
                }
                className="max-w-[160px] bg-transparent text-sm text-gray-700 outline-none"
              >
                <option value="all">All Employees</option>

                {activeEmployees.map((employee) => (
                  <option
                    key={employee.employee_id}
                    value={employee.employee_id}
                  >
                    {employee.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Calendar Legend */}
        <div className="flex flex-wrap gap-4 border-b border-gray-100 px-4 py-3">
          {(Object.keys(categoryLabels) as Category[]).map(
            (category) => (
              <div
                key={category}
                className="flex items-center gap-2 text-xs text-gray-600"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${categoryDots[category]}`}
                />
                {categoryLabels[category]}
              </div>
            )
          )}
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
            (day) => (
              <div
                key={day}
                className="py-3 text-center text-xs font-semibold text-gray-500"
              >
                {day}
              </div>
            )
          )}
        </div>

        {/* Calendar Dates */}
        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <RefreshCw
              className="animate-spin text-blue-600"
              size={25}
            />
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {calendarDates.map((date) => {
              const dateKey = toDateKey(date)
              const events = getEventsForDate(date)
              const isCurrentMonth =
                date.getMonth() === currentDate.getMonth()
              const isSelected = selectedDay === dateKey
              const isToday = dateKey === todayKey
              const weekend = isWeekend(date)

              return (
                <button
                  key={dateKey}
                  onClick={() => setSelectedDay(dateKey)}
                  className={`min-h-[115px] border-b border-r border-gray-100 p-2 text-left transition hover:bg-blue-50/50 sm:min-h-[135px] ${
                    weekend ? 'bg-gray-50' : 'bg-white'
                  } ${
                    view === 'month' && !isCurrentMonth
                      ? 'opacity-40'
                      : ''
                  } ${
                    isSelected
                      ? 'bg-blue-50 ring-2 ring-inset ring-blue-500'
                      : ''
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium ${
                        isToday
                          ? 'bg-blue-600 text-white'
                          : weekend
                            ? 'text-gray-400'
                            : 'text-gray-700'
                      }`}
                    >
                      {date.getDate()}
                    </span>

                    {events.length > 0 && (
                      <span className="text-[10px] text-gray-400">
                        {events.length} activities
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {events.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        className={`truncate rounded border px-1.5 py-1 text-[10px] font-medium sm:text-xs ${
                          event.category === 'attendance' &&
                          event.status === 'absent'
                            ? 'border-red-200 bg-red-100 text-red-700'
                            : categoryColors[event.category]
                        }`}
                        title={
                          event.category === 'holiday'
                            ? event.title
                            : `${event.employee} - ${event.title}`
                        }
                      >
                        {event.category === 'holiday' ? (
                          <span>{event.title}</span>
                        ) : (
                          <>
                            <span className="hidden sm:inline">
                              {event.employee.split(' ')[0]}:
                            </span>{' '}
                            {event.category === 'attendance' &&
                            event.status === 'absent'
                              ? 'Absent'
                              : categoryLabels[event.category]}
                          </>
                        )}
                      </div>
                    ))}

                    {events.length > 3 && (
                      <p className="pl-1 text-[10px] text-gray-500">
                        +{events.length - 3} more
                      </p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Company Holidays Card */}
      <div className="rounded-xl border border-red-100 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-50 p-2.5">
              <Building2 size={21} className="text-red-600" />
            </div>

            <div>
              <h2 className="font-semibold text-gray-900">
                Company Holidays
              </h2>
              <p className="text-sm text-gray-500">
                Official holidays for{' '}
                {currentDate.toLocaleDateString('en-IN', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
            {monthHolidays.length} Holidays
          </span>
        </div>

        {monthHolidays.length === 0 ? (
          <div className="rounded-lg bg-gray-50 py-8 text-center">
            <CalendarDays
              size={28}
              className="mx-auto mb-2 text-gray-300"
            />
            <p className="text-sm font-medium text-gray-600">
              No company holidays this month
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Company holidays added by HR will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {monthHolidays.map((holiday) => (
              <button
                key={holiday.holiday_id}
                onClick={() =>
                  setSelectedDay(
                    String(holiday.holiday_date).slice(0, 10)
                  )
                }
                className="flex items-start gap-3 rounded-lg border border-red-100 bg-red-50/50 p-3 text-left transition hover:bg-red-50"
              >
                <div className="flex min-w-[48px] flex-col items-center rounded-lg bg-white px-2 py-2 shadow-sm">
                  <span className="text-lg font-bold text-red-600">
                    {parseDate(holiday.holiday_date).getDate()}
                  </span>
                  <span className="text-[10px] font-medium uppercase text-gray-500">
                    {parseDate(holiday.holiday_date).toLocaleDateString(
                      'en-IN',
                      { month: 'short' }
                    )}
                  </span>
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800">
                    {holiday.holiday_name}
                  </p>

                  {holiday.holiday_type && (
                    <p className="mt-1 text-xs text-red-600">
                      {holiday.holiday_type}
                    </p>
                  )}

                  {holiday.description && (
                    <p className="mt-1 text-xs text-gray-500">
                      {holiday.description}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Selected Day Activities */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Users size={20} className="text-blue-600" />
          <div>
            <h2 className="font-semibold text-gray-900">
              Selected Day Activities
            </h2>
            <p className="text-sm text-gray-500">
              Activities recorded on {formatDate(selectedDate)}
            </p>
          </div>
        </div>

        {selectedDayEvents.length === 0 ? (
          <div className="rounded-lg bg-gray-50 py-10 text-center">
            <CalendarDays
              size={30}
              className="mx-auto mb-2 text-gray-300"
            />
            <p className="text-sm font-medium text-gray-600">
              No activities found
            </p>
            <p className="mt-1 text-xs text-gray-400">
              There are no recorded team activities for this date.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-500">
                  <th className="px-3 py-3 font-medium">Employee</th>
                  <th className="px-3 py-3 font-medium">Activity</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody>
                {selectedDayEvents.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-gray-50 last:border-0"
                  >
                    <td className="px-3 py-3 font-medium text-gray-800">
                      {event.employee}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
                          event.category === 'attendance' &&
                          event.status === 'absent'
                            ? 'border-red-200 bg-red-100 text-red-700'
                            : categoryColors[event.category]
                        }`}
                      >
                        {event.category === 'holiday'
                          ? event.title
                          : event.category === 'attendance' &&
                              event.status === 'absent'
                            ? 'Absent'
                            : categoryLabels[event.category]}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-gray-600">
                      {formatDate(parseDate(event.date))}
                    </td>

                    <td className="px-3 py-3">
                      {event.category === 'holiday' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                          <CheckCircle2 size={14} />
                          Company Holiday
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium capitalize ${getStatusColor(event.status)}`}
                        >
                          {event.status === 'approved' ||
                          event.status === 'present' ? (
                            <CheckCircle2 size={14} />
                          ) : event.status === 'rejected' ||
                            event.status === 'absent' ? (
                            <XCircle size={14} />
                          ) : (
                            <Clock size={14} />
                          )}
                          {event.status.replace('_', ' ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Monthly Activity History */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList size={20} className="text-blue-600" />
            <div>
              <h2 className="font-semibold text-gray-900">
                Monthly Activity History
              </h2>
              <p className="text-sm text-gray-500">
                {currentDate.toLocaleDateString('en-IN', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {activityFilters.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setActivityFilter(filter.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activityFilter === filter.value
                    ? 'bg-blue-600 text-white'
                    : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {activityEvents.length === 0 ? (
          <div className="rounded-lg bg-gray-50 py-8 text-center">
            <ClipboardList
              size={28}
              className="mx-auto mb-2 text-gray-300"
            />
            <p className="text-sm text-gray-500">
              No activities found for this filter.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activityEvents.map((event) => (
              <div
                key={event.id}
                onClick={() => setSelectedDay(event.date)}
                className="flex cursor-pointer flex-col gap-3 rounded-lg border border-gray-100 p-3 transition hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      event.category === 'attendance' &&
                      event.status === 'absent'
                        ? 'bg-red-500'
                        : categoryDots[event.category]
                    }`}
                  />

                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {event.category === 'holiday'
                        ? event.title
                        : event.employee}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {event.category === 'holiday'
                        ? 'Company Holiday'
                        : event.category === 'attendance' &&
                            event.status === 'absent'
                          ? 'Absent'
                          : categoryLabels[event.category]}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 sm:justify-end">
                  <span className="text-xs text-gray-500">
                    {formatDate(parseDate(event.date))}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                      categoryColors[event.category]
                    }`}
                  >
                    {event.category === 'holiday'
                      ? 'Holiday'
                      : event.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default TeamCalendar
