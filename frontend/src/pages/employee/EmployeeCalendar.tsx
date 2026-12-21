// import { useEffect, useMemo, useState } from 'react'
// import { useAuth } from '../../hooks/useAuth'

// import {
//   getMyattendance,
//   type attendance,
// } from '../../services/attendanceService'

// import {
//   getEmployeeLeaveRequests,
//   type LeaveRequest,
// } from '../../services/leaveService'

// import {
//   getEmployeeWFHRequests,
//   type WFHRequest,
// } from '../../services/wfhServices'

// import {
//   getEmployeeCompOffRequests,
//   type CompOffRequest,
// } from '../../services/compOffService'

// import {
//   CalendarDays,
//   ChevronLeft,
//   ChevronRight,
//   CheckCircle2,
//   RefreshCw,
//   Home,
//   Coffee,
//   BriefcaseBusiness,
//   CircleHelp,
//   Filter,
//   CalendarCheck,
// } from 'lucide-react'

// type EventType =
//   | 'attendance'
//   | 'leave'
//   | 'wfh'
//   | 'comp-off'

// type CalendarEvent = {
//   id: string
//   date: string
//   title: string
//   type: EventType
//   status: string
//   details?: string
// }

// type ActivityFilter =
//   | 'all'
//   | EventType

// const FILTER_OPTIONS: {
//   label: string
//   value: ActivityFilter
// }[] = [
//   { label: 'All', value: 'all' },
//   { label: 'attendance', value: 'attendance' },
//   { label: 'Leave', value: 'leave' },
//   { label: 'WFH', value: 'wfh' },
//   { label: 'Comp-Off', value: 'comp-off' },
// ]

// const getLocalDate = (date: Date) => {
//   const year = date.getFullYear()
//   const month = String(date.getMonth() + 1).padStart(2, '0')
//   const day = String(date.getDate()).padStart(2, '0')

//   return `${year}-${month}-${day}`
// }

// const formatDate = (date: string) => {
//   return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
//     'en-IN',
//     {
//       day: '2-digit',
//       month: 'short',
//       year: 'numeric',
//     }
//   )
// }

// // Company working days: Monday to Friday
// const isWorkingDay = (date: Date) => {
//   const day = date.getDay()
//   return day !== 0 && day !== 6
// }

// const isApproved = (status: string) =>
//   status?.toLowerCase() === 'approved'

// const isPending = (status: string) =>
//   status?.toLowerCase() === 'pending'

// const isCancelled = (status: string) =>
//   ['rejected', 'cancelled'].includes(status?.toLowerCase())

// const getStatusText = (status: string) =>
//   status.replace(/_/g, ' ')

// const getattendanceText = (status: string) => {
//   const normalized = status.toLowerCase()

//   switch (normalized) {
//     case 'present':
//       return 'Present'
//     case 'late':
//       return 'Late'
//     case 'half_day':
//       return 'Half Day'
//     case 'absent':
//       return 'absent'
//     default:
//       return getStatusText(status)
//   }
// }

// const getLeaveDetails = (item: LeaveRequest) => {
//   if (item.is_half_day) {
//     return item.half_day_period === 'first_half'
//       ? 'First Half'
//       : item.half_day_period === 'second_half'
//         ? 'Second Half'
//         : 'Half Day'
//   }

//   return `${Number(item.total_days).toFixed(2).replace(/\.?0+$/, '')} day(s)`
// }

// const getEventIcon = (type: EventType) => {
//   switch (type) {
//     case 'attendance':
//       return BriefcaseBusiness
//     case 'leave':
//       return CalendarDays
//     case 'wfh':
//       return Home
//     case 'comp-off':
//       return Coffee
//   }
// }

// const getEventStyle = (
//   type: EventType,
//   status: string
// ) => {
//   const normalized = status.toLowerCase()

//   if (normalized === 'pending') {
//     return 'bg-amber-100 text-amber-800 border-amber-200'
//   }

//   if (normalized === 'rejected' || normalized === 'cancelled') {
//     return 'bg-slate-100 text-slate-600 border-slate-200'
//   }

//   if (type === 'attendance') {
//     switch (normalized) {
//       case 'present':
//         return 'bg-emerald-100 text-emerald-800 border-emerald-200'
//       case 'late':
//         return 'bg-amber-100 text-amber-800 border-amber-200'
//       case 'half_day':
//         return 'bg-orange-100 text-orange-800 border-orange-200'
//       case 'absent':
//         return 'bg-red-100 text-red-800 border-red-200'
//       default:
//         return 'bg-blue-100 text-blue-800 border-blue-200'
//     }
//   }

//   switch (type) {
//     case 'leave':
//       return 'bg-green-100 text-green-800 border-green-200'
//     case 'wfh':
//       return 'bg-purple-100 text-purple-800 border-purple-200'
//     case 'comp-off':
//       return 'bg-blue-100 text-blue-800 border-blue-200'
//   }
// }

// const EmployeeCalendar = () => {
//   const { user } = useAuth()

//   const today = new Date()

//   const [currentDate, setCurrentDate] = useState(
//     new Date(today.getFullYear(), today.getMonth(), 1)
//   )

//   const [selectedDate, setSelectedDate] = useState(
//     getLocalDate(today)
//   )

//   const [attendance, setattendance] = useState<attendance[]>([])
//   const [leaves, setLeaves] = useState<LeaveRequest[]>([])
//   const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
//   const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])

//   const [loading, setLoading] = useState(true)
//   const [refreshing, setRefreshing] = useState(false)
//   const [error, setError] = useState('')
//   const [activityFilter, setActivityFilter] =
//     useState<ActivityFilter>('all')

//   // Load employee calendar information
//   const loadCalendarData = async (initialLoad = false) => {
//     if (!user?.employee_id) {
//       setLoading(false)
//       return
//     }

//     try {
//       if (initialLoad) {
//         setLoading(true)
//       }

//       setRefreshing(true)
//       setError('')

//       const [
//         attendanceData,
//         leaveData,
//         wfhData,
//         compOffData,
//       ] = await Promise.all([
//         getMyattendance(),
//         getEmployeeLeaveRequests(user.employee_id),
//         getEmployeeWFHRequests(user.employee_id),
//         getEmployeeCompOffRequests(user.employee_id),
//       ])

//       setattendance(attendanceData)
//       setLeaves(leaveData)
//       setWfhRequests(wfhData)
//       setCompOffRequests(compOffData)

//     } catch (err: any) {
//       setError(
//         err.response?.data?.detail ||
//           'Unable to load calendar information.'
//       )
//     } finally {
//       setLoading(false)
//       setRefreshing(false)
//     }
//   }

//   useEffect(() => {
//     void loadCalendarData(true)
//   }, [user?.employee_id])

//   // Generate calendar events
//   const events = useMemo<CalendarEvent[]>(() => {
//     const result: CalendarEvent[] = []

//     // attendance events
//     attendance.forEach((item) => {
//       result.push({
//         id: `attendance-${item.attendance_id}`,
//         date: item.attendance_date.slice(0, 10),
//         title: 'attendance',
//         type: 'attendance',
//         status: item.status,
//         details: getattendanceText(item.status),
//       })
//     })

//     // Leave events - Monday to Friday only
//     leaves.forEach((item) => {
//       if (isCancelled(item.status)) return

//       const start = new Date(
//         `${item.start_date.slice(0, 10)}T00:00:00`
//       )

//       const end = new Date(
//         `${item.end_date.slice(0, 10)}T00:00:00`
//       )

//       for (
//         const date = new Date(start);
//         date <= end;
//         date.setDate(date.getDate() + 1)
//       ) {
//         // Skip Saturday and Sunday
//         if (!isWorkingDay(date)) continue

//         const dateString = getLocalDate(date)

//         result.push({
//           id: `leave-${item.leave_request_id}-${dateString}`,
//           date: dateString,
//           title: 'Leave',
//           type: 'leave',
//           status: item.status,
//           details: getLeaveDetails(item),
//         })
//       }
//     })

//     // Work From Home events
//     wfhRequests.forEach((item) => {
//       if (isCancelled(item.status)) return

//       const start = new Date(
//         `${item.start_date.slice(0, 10)}T00:00:00`
//       )

//       const end = new Date(
//         `${item.end_date.slice(0, 10)}T00:00:00`
//       )

//       for (
//         const date = new Date(start);
//         date <= end;
//         date.setDate(date.getDate() + 1)
//       ) {
//         const dateString = getLocalDate(date)

//         result.push({
//           id: `wfh-${item.wfh_request_id}-${dateString}`,
//           date: dateString,
//           title: 'Work From Home',
//           type: 'wfh',
//           status: item.status,
//         })
//       }
//     })

//     // Comp-Off events
//     compOffRequests.forEach((item) => {
//       if (isCancelled(item.status)) return

//       result.push({
//         id: `comp-off-${item.comp_off_request_id}`,
//         date: item.worked_date.slice(0, 10),
//         title: 'Comp-Off',
//         type: 'comp-off',
//         status: item.status,
//         details: item.reason || 'Worked on a weekly holiday',
//       })
//     })

//     return result
//   }, [
//     attendance,
//     leaves,
//     wfhRequests,
//     compOffRequests,
//   ])

//   // Calendar calculations
//   const year = currentDate.getFullYear()
//   const month = currentDate.getMonth()

//   const firstDay = new Date(year, month, 1)
//   const lastDay = new Date(year, month + 1, 0)

//   // Calendar starts on Monday
//   const startingDay = (firstDay.getDay() + 6) % 7
//   const totalDays = lastDay.getDate()

//   const totalCells =
//     Math.ceil((startingDay + totalDays) / 7) * 7

//   const calendarDays = Array.from(
//     { length: totalCells },
//     (_, index) => {
//       const dayNumber = index - startingDay + 1

//       if (dayNumber < 1 || dayNumber > totalDays) {
//         return null
//       }

//       return new Date(year, month, dayNumber)
//     }
//   )

//   const todayString = getLocalDate(new Date())

//   // Month navigation
//   const changeMonth = (amount: number) => {
//     const nextMonth = new Date(year, month + amount, 1)

//     setCurrentDate(nextMonth)

//     // Keep selected date within the displayed month
//     setSelectedDate(getLocalDate(nextMonth))
//   }

//   const goToToday = () => {
//     const now = new Date()

//     setCurrentDate(
//       new Date(now.getFullYear(), now.getMonth(), 1)
//     )

//     setSelectedDate(getLocalDate(now))
//   }

//   // Events for current month
//   const monthEvents = useMemo(() => {
//     return events.filter((event) => {
//       const eventDate = new Date(
//         `${event.date}T00:00:00`
//       )

//       return (
//         eventDate.getFullYear() === year &&
//         eventDate.getMonth() === month
//       )
//     })
//   }, [events, year, month])

//   // Events for selected date
//   const selectedDayEvents = events.filter(
//     (event) => event.date === selectedDate
//   )

//   // Selected date information
//   const selectedDateObject = new Date(
//     `${selectedDate}T00:00:00`
//   )

//   const selectedattendance = attendance.filter(
//     (item) =>
//       item.attendance_date.slice(0, 10) === selectedDate
//   )

//   // Selected leave - only count on working days
//   const selectedLeave = leaves.filter((item) => {
//     return (
//       isWorkingDay(selectedDateObject) &&
//       selectedDate >= item.start_date.slice(0, 10) &&
//       selectedDate <= item.end_date.slice(0, 10) &&
//       !isCancelled(item.status)
//     )
//   })

//   const selectedWFH = wfhRequests.filter((item) => {
//     return (
//       selectedDate >= item.start_date.slice(0, 10) &&
//       selectedDate <= item.end_date.slice(0, 10) &&
//       !isCancelled(item.status)
//     )
//   })

//   const selectedCompOff = compOffRequests.filter(
//     (item) =>
//       item.worked_date.slice(0, 10) === selectedDate &&
//       !isCancelled(item.status)
//   )

//   const attendanceMarked = selectedattendance.length > 0

//   const approvedLeave = selectedLeave.some(
//     (item) => isApproved(item.status)
//   )

//   const approvedWFH = selectedWFH.some(
//     (item) => isApproved(item.status)
//   )

//   const approvedCompOff = selectedCompOff.some(
//     (item) => isApproved(item.status)
//   )

//   const pendingLeaveCount = selectedLeave.filter(
//     (item) => isPending(item.status)
//   ).length

//   const pendingWFHCount = selectedWFH.filter(
//     (item) => isPending(item.status)
//   ).length

//   const pendingCompOffCount = selectedCompOff.filter(
//     (item) => isPending(item.status)
//   ).length

//   const pendingCount =
//     pendingLeaveCount +
//     pendingWFHCount +
//     pendingCompOffCount

//   const isWeekend =
//     selectedDateObject.getDay() === 0 ||
//     selectedDateObject.getDay() === 6

//   // attendance status summary
//   const attendanceStatus = selectedattendance[0]?.status

//   // Filter monthly activities
//   const filteredMonthEvents = monthEvents.filter((event) => {
//     return (
//       activityFilter === 'all' ||
//       event.type === activityFilter
//     )
//   })

//   // Monthly counts
//   const monthlyattendanceCount = monthEvents.filter(
//     (event) => event.type === 'attendance'
//   ).length

//   const monthlyLeaveCount = monthEvents.filter(
//     (event) => event.type === 'leave'
//   ).length

//   const monthlyWFHCount = monthEvents.filter(
//     (event) => event.type === 'wfh'
//   ).length

//   const monthlyCompOffCount = monthEvents.filter(
//     (event) => event.type === 'comp-off'
//   ).length

//   if (loading) {
//     return (
//       <div className="flex min-h-60 items-center justify-center text-slate-500">
//         Loading your calendar...
//       </div>
//     )
//   }

//   return (
//     <div className="min-w-0 space-y-6">

//       {/* Page Header */}
//       <div className="flex flex-wrap items-center justify-between gap-4">
//         <div>
//           <h1 className="text-2xl font-bold text-slate-800">
//             Personal Calendar
//           </h1>

//           <p className="mt-1 text-sm text-slate-500">
//             A clear view of your attendance, leave, remote work and Comp-Off activities.
//           </p>
//         </div>

//         <button
//           type="button"
//           onClick={() => void loadCalendarData()}
//           disabled={refreshing}
//           className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
//         >
//           <RefreshCw
//             size={16}
//             className={refreshing ? 'animate-spin' : ''}
//           />

//           {refreshing ? 'Refreshing...' : 'Refresh'}
//         </button>
//       </div>

//       {/* Error */}
//       {error && (
//         <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
//           <p>{error}</p>

//           <button
//             type="button"
//             onClick={() => void loadCalendarData()}
//             className="shrink-0 font-semibold underline"
//           >
//             Retry
//           </button>
//         </div>
//       )}

//       {/* Monthly Summary Cards */}
//       <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">

//         {[
//           {
//             label: 'attendance',
//             count: monthlyattendanceCount,
//             icon: BriefcaseBusiness,
//             color: 'text-emerald-700',
//             background: 'bg-emerald-50',
//           },
//           {
//             label: 'Leave',
//             count: monthlyLeaveCount,
//             icon: CalendarDays,
//             color: 'text-green-700',
//             background: 'bg-green-50',
//           },
//           {
//             label: 'WFH',
//             count: monthlyWFHCount,
//             icon: Home,
//             color: 'text-purple-700',
//             background: 'bg-purple-50',
//           },
//           {
//             label: 'Comp-Off',
//             count: monthlyCompOffCount,
//             icon: Coffee,
//             color: 'text-blue-700',
//             background: 'bg-blue-50',
//           },
//         ].map((item) => {
//           const Icon = item.icon

//           return (
//             <div
//               key={item.label}
//               className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
//             >
//               <div className="flex items-center justify-between gap-2">
//                 <p className="text-xs font-medium text-slate-500 sm:text-sm">
//                   {item.label}
//                 </p>

//                 <div className={`rounded-lg p-2 ${item.background} ${item.color}`}>
//                   <Icon size={19} />
//                 </div>
//               </div>

//               <p className="mt-3 text-2xl font-bold text-slate-800">
//                 {item.count}
//               </p>

//               <p className="mt-1 text-xs text-slate-400">
//                 This month
//               </p>
//             </div>
//           )
//         })}

//       </div>

//       {/* Main Calendar and Selected Day */}
//       <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.8fr_1fr]">

//         {/* Monthly Calendar */}
//         <section className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">

//           <div className="border-b border-slate-200 px-5 py-5">
//             <h2 className="font-semibold text-slate-800">
//               Your monthly calendar
//             </h2>

//             <p className="mt-1 text-sm text-slate-500">
//               Select a date to view its activity details.
//             </p>
//           </div>

//           <div className="p-4 sm:p-5">

//             {/* Month Navigation */}
//             <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

//               <h3 className="text-lg font-semibold text-slate-800">
//                 {currentDate.toLocaleDateString('en-IN', {
//                   month: 'long',
//                   year: 'numeric',
//                 })}
//               </h3>

//               <div className="flex items-center gap-2">

//                 <button
//                   type="button"
//                   onClick={() => changeMonth(-1)}
//                   aria-label="Previous month"
//                   className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
//                 >
//                   <ChevronLeft size={19} />
//                 </button>

//                 <button
//                   type="button"
//                   onClick={goToToday}
//                   className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
//                 >
//                   Today
//                 </button>

//                 <button
//                   type="button"
//                   onClick={() => changeMonth(1)}
//                   aria-label="Next month"
//                   className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
//                 >
//                   <ChevronRight size={19} />
//                 </button>

//               </div>
//             </div>

//             {/* Week Days */}
//             <div className="grid grid-cols-7 border-l border-t border-slate-200">

//               {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
//                 (day) => (
//                   <div
//                     key={day}
//                     className={`border-b border-r border-slate-200 p-2 text-center text-[10px] font-semibold sm:p-3 sm:text-sm ${
//                       day === 'Sat' || day === 'Sun'
//                         ? 'bg-slate-100 text-slate-500'
//                         : 'bg-slate-50 text-slate-600'
//                     }`}
//                   >
//                     {day}
//                   </div>
//                 )
//               )}

//               {/* Calendar Dates */}
//               {calendarDays.map((date, index) => {
//                 if (!date) {
//                   return (
//                     <div
//                       key={`empty-${index}`}
//                       className="min-h-20 border-b border-r border-slate-200 bg-slate-50 sm:min-h-28"
//                     />
//                   )
//                 }

//                 const dateString = getLocalDate(date)

//                 const dayEvents = monthEvents.filter(
//                   (event) => event.date === dateString
//                 )

//                 const weekend =
//                   date.getDay() === 0 || date.getDay() === 6

//                 const isToday = dateString === todayString
//                 const isSelected = dateString === selectedDate

//                 const hasApproved = dayEvents.some(
//                   (event) => isApproved(event.status)
//                 )

//                 const hasPending = dayEvents.some(
//                   (event) => isPending(event.status)
//                 )

//                 return (
//                   <button
//                     key={dateString}
//                     type="button"
//                     onClick={() => setSelectedDate(dateString)}
//                     aria-label={`Select ${formatDate(dateString)}`}
//                     aria-pressed={isSelected}
//                     className={`min-h-20 border-b border-r border-slate-200 p-1 text-left transition hover:bg-blue-50 sm:min-h-28 sm:p-2 ${
//                       isSelected
//                         ? 'bg-blue-50 ring-1 ring-inset ring-blue-500'
//                         : weekend
//                           ? 'bg-slate-50'
//                           : 'bg-white'
//                     }`}
//                   >

//                     {/* Date Number */}
//                     <div className="mb-1 flex items-center justify-between gap-1">
//                       <div
//                         className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold sm:h-7 sm:w-7 sm:text-sm ${
//                           isToday
//                             ? 'bg-[#15396B] text-white'
//                             : isSelected
//                               ? 'bg-blue-100 text-blue-800'
//                               : weekend
//                                 ? 'text-slate-400'
//                                 : 'text-slate-700'
//                         }`}
//                       >
//                         {date.getDate()}
//                       </div>

//                       {dayEvents.length > 0 && (
//                         <div className="flex items-center gap-1">
//                           {hasApproved && (
//                             <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
//                           )}

//                           {hasPending && (
//                             <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
//                           )}
//                         </div>
//                       )}
//                     </div>

//                     {/* Events */}
//                     <div className="space-y-1">
//                       {dayEvents.slice(0, 2).map((event) => (
//                         <div
//                           key={event.id}
//                           title={`${event.title} - ${event.status}`}
//                           className={`truncate rounded border px-1 py-1 text-[8px] font-medium sm:text-[10px] ${getEventStyle(event.type, event.status)}`}
//                         >
//                           {event.title}
//                         </div>
//                       ))}

//                       {dayEvents.length > 2 && (
//                         <p className="text-[9px] font-semibold text-slate-500 sm:text-[10px]">
//                           +{dayEvents.length - 2} more
//                         </p>
//                       )}
//                     </div>

//                   </button>
//                 )
//               })}

//             </div>

//             {/* Calendar Legend */}
//             <div className="mt-5 space-y-3">

//               <div className="flex flex-wrap gap-x-4 gap-y-3 text-xs text-slate-600">

//                 {[
//                   ['bg-emerald-500', 'attendance - Present'],
//                   ['bg-green-500', 'Approved Leave'],
//                   ['bg-purple-500', 'Approved WFH'],
//                   ['bg-blue-500', 'Comp-Off'],
//                   ['bg-amber-500', 'Pending'],
//                   ['bg-red-500', 'absent'],
//                 ].map(([color, label]) => (
//                   <span
//                     key={label}
//                     className="flex items-center gap-2"
//                   >
//                     <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
//                     {label}
//                   </span>
//                 ))}

//               </div>

//               <p className="text-xs text-slate-400">
//                 Saturday and Sunday are weekly holidays. Select any date to view its details.
//               </p>

//             </div>

//           </div>
//         </section>

//         {/* Selected Day Overview */}
//         <div className="space-y-5">

//           {/* Overview Card */}
//           <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

//             <div className="border-b border-slate-200 px-5 py-5">
//               <h2 className="text-base font-semibold text-slate-800">
//                 {selectedDateObject.toLocaleDateString('en-IN', {
//                   weekday: 'long',
//                   day: 'numeric',
//                   month: 'short',
//                   year: 'numeric',
//                 })}
//               </h2>

//               <p className="mt-1 text-sm text-slate-500">
//                 Selected day overview
//               </p>
//             </div>

//             <div className="grid grid-cols-2 gap-5 p-5">

//               <div>
//                 <p className="text-xs text-slate-500">
//                   attendance marked
//                 </p>

//                 <h3 className="mt-2 text-2xl font-semibold text-slate-800">
//                   {attendanceMarked ? 1 : 0}
//                 </h3>

//                 {attendanceStatus && (
//                   <p className="mt-1 text-xs font-medium capitalize text-emerald-700">
//                     {getattendanceText(attendanceStatus)}
//                   </p>
//                 )}
//               </div>

//               <div>
//                 <p className="text-xs text-slate-500">
//                   attendance not marked
//                 </p>

//                 <h3 className="mt-2 text-2xl font-semibold text-slate-800">
//                   {attendanceMarked || isWeekend || approvedLeave || approvedWFH ? 0 : 1}
//                 </h3>
//               </div>

//               <div>
//                 <p className="text-xs text-slate-500">
//                   Approved WFH
//                 </p>

//                 <h3 className="mt-2 text-2xl font-semibold text-purple-700">
//                   {approvedWFH ? 1 : 0}
//                 </h3>
//               </div>

//               <div>
//                 <p className="text-xs text-slate-500">
//                   Approved leave
//                 </p>

//                 <h3 className="mt-2 text-2xl font-semibold text-green-700">
//                   {approvedLeave ? 1 : 0}
//                 </h3>
//               </div>

//               <div>
//                 <p className="text-xs text-slate-500">
//                   Approved Comp-Off
//                 </p>

//                 <h3 className="mt-2 text-2xl font-semibold text-blue-700">
//                   {approvedCompOff ? 1 : 0}
//                 </h3>
//               </div>

//               <div>
//                 <p className="text-xs text-slate-500">
//                   Pending requests
//                 </p>

//                 <h3 className="mt-2 text-2xl font-semibold text-amber-600">
//                   {pendingCount}
//                 </h3>
//               </div>

//             </div>

//             {/* Weekend / Working Day Information */}
//             <div className={`border-t p-4 ${
//               isWeekend
//                 ? 'border-slate-200 bg-slate-50'
//                 : 'border-blue-100 bg-blue-50'
//             }`}>
//               <p className={`text-sm font-semibold ${
//                 isWeekend ? 'text-slate-700' : 'text-[#15396B]'
//               }`}>
//                 {isWeekend ? 'Weekly Holiday' : 'Working Day'}
//               </p>

//               <p className="mt-1 text-xs text-slate-600">
//                 {isWeekend
//                   ? 'Saturday and Sunday are weekly holidays.'
//                   : 'This date falls within the company working week.'}
//               </p>
//             </div>

//             {/* Pending Summary */}
//             <div className="border-t border-amber-100 bg-amber-50 p-5">
//               <p className="text-sm font-semibold text-amber-700">
//                 Pending requests
//               </p>

//               <p className="mt-2 text-xs text-slate-600">
//                 Leave: {pendingLeaveCount}
//                 <span className="mx-2">|</span>
//                 WFH: {pendingWFHCount}
//                 <span className="mx-2">|</span>
//                 Comp-Off: {pendingCompOffCount}
//               </p>
//             </div>

//           </section>

//           {/* Day Requests */}
//           <section className="rounded-xl border border-slate-200 bg-white shadow-sm">

//             <div className="border-b border-slate-200 px-5 py-5">
//               <h2 className="font-semibold text-slate-800">
//                 Day's activities
//               </h2>

//               <p className="mt-1 text-xs text-slate-500">
//                 All records for the selected date.
//               </p>
//             </div>

//             <div className="p-5">

//               {selectedDayEvents.length === 0 ? (
//                 <div className="flex min-h-40 flex-col items-center justify-center text-center">
//                   <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
//                     <CheckCircle2
//                       size={24}
//                       className="text-slate-500"
//                     />
//                   </div>

//                   <p className="font-medium text-slate-700">
//                     No activities this day
//                   </p>

//                   <p className="mt-2 text-xs text-slate-400">
//                     No attendance, leave, WFH or Comp-Off records found.
//                   </p>
//                 </div>
//               ) : (
//                 <div className="space-y-4">

//                   {selectedDayEvents.map((event) => {
//                     const Icon = getEventIcon(event.type)

//                     return (
//                       <div
//                         key={event.id}
//                         className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
//                       >

//                         <div className="flex min-w-0 items-start gap-3">
//                           <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#15396B]">
//                             <Icon size={19} />
//                           </div>

//                           <div className="min-w-0">
//                             <p className="text-sm font-semibold text-slate-800">
//                               {event.title}
//                             </p>

//                             <p className="mt-1 text-xs capitalize text-slate-500">
//                               {event.type === 'attendance'
//                                 ? getattendanceText(event.status)
//                                 : getStatusText(event.status)}
//                             </p>

//                             {event.details && (
//                               <p className="mt-1 break-words text-xs text-slate-500">
//                                 {event.details}
//                               </p>
//                             )}
//                           </div>
//                         </div>

//                         <span
//                           className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${getEventStyle(event.type, event.status)}`}
//                         >
//                           {event.type === 'attendance'
//                             ? getattendanceText(event.status)
//                             : getStatusText(event.status)}
//                         </span>

//                       </div>
//                     )
//                   })}

//                 </div>
//               )}

//             </div>
//           </section>

//         </div>
//       </div>

//       {/* Monthly Activities */}
//       <section className="rounded-xl border border-slate-200 bg-white shadow-sm">

//         <div className="border-b border-slate-200 px-5 py-5">
//           <div className="flex flex-wrap items-center justify-between gap-3">
//             <div>
//               <h2 className="text-lg font-semibold text-slate-800">
//                 This Month's Activities
//               </h2>

//               <p className="mt-1 text-sm text-slate-500">
//                 Your attendance, leave, WFH and Comp-Off history.
//               </p>
//             </div>

//             <div className="flex items-center gap-2 text-xs text-slate-500">
//               <Filter size={15} />
//               Filter activities
//             </div>
//           </div>
//         </div>

//         <div className="p-5">

//           {/* Activity Filters */}
//           <div className="mb-5 flex flex-wrap gap-2">
//             {FILTER_OPTIONS.map((filter) => (
//               <button
//                 key={filter.value}
//                 type="button"
//                 onClick={() => setActivityFilter(filter.value)}
//                 className={`rounded-lg border px-4 py-2 text-xs font-medium transition sm:text-sm ${
//                   activityFilter === filter.value
//                     ? 'border-[#15396B] bg-[#15396B] text-white'
//                     : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
//                 }`}
//               >
//                 {filter.label}
//               </button>
//             ))}
//           </div>

//           {/* Activities List */}
//           {filteredMonthEvents.length === 0 ? (
//             <div className="py-10 text-center">
//               <CircleHelp
//                 size={28}
//                 className="mx-auto mb-3 text-slate-400"
//               />

//               <p className="text-sm font-medium text-slate-600">
//                 No activities found.
//               </p>

//               <p className="mt-2 text-xs text-slate-400">
//                 Try selecting another filter or month.
//               </p>
//             </div>
//           ) : (
//             <div className="space-y-3">

//               {[...filteredMonthEvents]
//                 .sort((a, b) => a.date.localeCompare(b.date))
//                 .map((event) => {
//                   const Icon = getEventIcon(event.type)

//                   return (
//                     <button
//                       type="button"
//                       key={event.id}
//                       onClick={() => setSelectedDate(event.date)}
//                       className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-left transition hover:bg-slate-50 ${
//                         selectedDate === event.date
//                           ? 'border-blue-300 bg-blue-50'
//                           : 'border-slate-100'
//                       }`}
//                     >

//                       <div className="flex min-w-0 items-center gap-3">
//                         <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#15396B]">
//                           <Icon size={19} />
//                         </div>

//                         <div className="min-w-0">
//                           <p className="text-sm font-semibold text-slate-800">
//                             {event.title}
//                           </p>

//                           <p className="mt-1 text-xs text-slate-500">
//                             {formatDate(event.date)}
//                           </p>

//                           {event.details && (
//                             <p className="mt-1 truncate text-xs text-slate-400">
//                               {event.details}
//                             </p>
//                           )}
//                         </div>
//                       </div>

//                       <span
//                         className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${getEventStyle(event.type, event.status)}`}
//                       >
//                         {event.type === 'attendance'
//                           ? getattendanceText(event.status)
//                           : getStatusText(event.status)}
//                       </span>

//                     </button>
//                   )
//                 })}

//             </div>
//           )}

//           <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
//             <CalendarCheck size={15} />
//             Showing {filteredMonthEvents.length} activity record(s) for this month.
//           </div>

//         </div>
//       </section>

//     </div>
//   )
// }

// export default EmployeeCalendar


import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'

import {
  getMyattendance,
  type attendance,
} from '../../services/attendanceService'

import {
  getEmployeeLeaveRequests,
  type LeaveRequest,
} from '../../services/leaveService'

import {
  getEmployeeWFHRequests,
  type WFHRequest,
} from '../../services/wfhServices'

import {
  getEmployeeCompOffRequests,
  type CompOffRequest,
} from '../../services/compOffService'

import {
  getCompanyHolidays,
  type CompanyHoliday,
} from '../../services/calendarService'

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  RefreshCw,
  Home,
  Coffee,
  BriefcaseBusiness,
  CircleHelp,
  Filter,
  CalendarCheck,
  PartyPopper,
} from 'lucide-react'


type EventType =
  | 'attendance'
  | 'leave'
  | 'wfh'
  | 'comp-off'
  | 'holiday'

type CalendarEvent = {
  id: string
  date: string
  title: string
  type: EventType
  status: string
  details?: string
}

type ActivityFilter = 'all' | EventType

const FILTER_OPTIONS: {
  label: string
  value: ActivityFilter
}[] = [
  { label: 'All', value: 'all' },
  { label: 'Attendance', value: 'attendance' },
  { label: 'Leave', value: 'leave' },
  { label: 'WFH', value: 'wfh' },
  { label: 'Comp-Off', value: 'comp-off' },
  { label: 'Holidays', value: 'holiday' },
]


const getLocalDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}


const formatDate = (date: string) => {
  return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
    'en-IN',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }
  )
}


// Company working days: Monday to Friday
const isWorkingDay = (date: Date) => {
  const day = date.getDay()
  return day !== 0 && day !== 6
}


const isApproved = (status: string) =>
  status?.toLowerCase() === 'approved'

const isPending = (status: string) =>
  status?.toLowerCase() === 'pending'

const isCancelled = (status: string) =>
  ['rejected', 'cancelled'].includes(status?.toLowerCase())


const getStatusText = (status: string) =>
  status.replace(/_/g, ' ')


const getAttendanceText = (status: string) => {
  const normalized = status.toLowerCase()

  switch (normalized) {
    case 'present':
      return 'Present'
    case 'late':
      return 'Late'
    case 'half_day':
      return 'Half Day'
    case 'absent':
      return 'Absent'
    default:
      return getStatusText(status)
  }
}


const getLeaveDetails = (item: LeaveRequest) => {
  if (item.is_half_day) {
    return item.half_day_period === 'first_half'
      ? 'First Half'
      : item.half_day_period === 'second_half'
        ? 'Second Half'
        : 'Half Day'
  }

  return `${Number(item.total_days).toFixed(2).replace(/\.?0+$/, '')} day(s)`
}


const getEventIcon = (type: EventType) => {
  switch (type) {
    case 'attendance':
      return BriefcaseBusiness
    case 'leave':
      return CalendarDays
    case 'wfh':
      return Home
    case 'comp-off':
      return Coffee
    case 'holiday':
      return PartyPopper
  }
}


const getEventStyle = (type: EventType, status: string) => {
  const normalized = status.toLowerCase()

  if (normalized === 'pending') {
    return 'bg-amber-100 text-amber-800 border-amber-200'
  }

  if (normalized === 'rejected' || normalized === 'cancelled') {
    return 'bg-slate-100 text-slate-600 border-slate-200'
  }

  if (type === 'holiday') {
    return 'bg-red-100 text-red-800 border-red-200'
  }

  if (type === 'attendance') {
    switch (normalized) {
      case 'present':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200'
      case 'late':
        return 'bg-amber-100 text-amber-800 border-amber-200'
      case 'half_day':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'absent':
        return 'bg-red-100 text-red-800 border-red-200'
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200'
    }
  }

  switch (type) {
    case 'leave':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'wfh':
      return 'bg-purple-100 text-purple-800 border-purple-200'
    case 'comp-off':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}


const EmployeeCalendar = () => {
  const { user } = useAuth()

  const today = new Date()

  const [currentDate, setCurrentDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  )

  const [selectedDate, setSelectedDate] = useState(
    getLocalDate(today)
  )

  const [attendance, setAttendance] = useState<attendance[]>([])
  const [leaves, setLeaves] = useState<LeaveRequest[]>([])
  const [wfhRequests, setWfhRequests] = useState<WFHRequest[]>([])
  const [compOffRequests, setCompOffRequests] = useState<CompOffRequest[]>([])

  // Company holidays
  const [companyHolidays, setCompanyHolidays] = useState<CompanyHoliday[]>([])
  const [holidayLoading, setHolidayLoading] = useState(false)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [activityFilter, setActivityFilter] =
    useState<ActivityFilter>('all')


  // Load employee calendar information
  const loadCalendarData = async (initialLoad = false) => {
    if (!user?.employee_id) {
      setLoading(false)
      return
    }

    try {
      if (initialLoad) {
        setLoading(true)
      }

      setRefreshing(true)
      setError('')

      const [
        attendanceData,
        leaveData,
        wfhData,
        compOffData,
      ] = await Promise.all([
        getMyattendance(),
        getEmployeeLeaveRequests(user.employee_id),
        getEmployeeWFHRequests(user.employee_id),
        getEmployeeCompOffRequests(user.employee_id),
      ])

      setAttendance(attendanceData)
      setLeaves(leaveData)
      setWfhRequests(wfhData)
      setCompOffRequests(compOffData)

    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to load calendar information.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }


  useEffect(() => {
    void loadCalendarData(true)
  }, [user?.employee_id])


  // Load company holidays for the currently displayed year
  const calendarYear = currentDate.getFullYear()

  useEffect(() => {
    const loadHolidays = async () => {
      try {
        setHolidayLoading(true)

        const holidays = await getCompanyHolidays(calendarYear)

        setCompanyHolidays(
          holidays.filter((holiday) => holiday.is_active)
        )

      } catch (err) {
        console.error('Failed to load company holidays:', err)
      } finally {
        setHolidayLoading(false)
      }
    }

    void loadHolidays()
  }, [calendarYear])


  // Generate calendar events
  const events = useMemo<CalendarEvent[]>(() => {
    const result: CalendarEvent[] = []

    // Attendance events
    attendance.forEach((item) => {
      result.push({
        id: `attendance-${item.attendance_id}`,
        date: item.attendance_date.slice(0, 10),
        title: 'Attendance',
        type: 'attendance',
        status: item.status,
        details: getAttendanceText(item.status),
      })
    })


    // Leave events - Monday to Friday only
    leaves.forEach((item) => {
      if (isCancelled(item.status)) return

      const start = new Date(
        `${item.start_date.slice(0, 10)}T00:00:00`
      )

      const end = new Date(
        `${item.end_date.slice(0, 10)}T00:00:00`
      )

      for (
        const date = new Date(start);
        date <= end;
        date.setDate(date.getDate() + 1)
      ) {
        if (!isWorkingDay(date)) continue

        const dateString = getLocalDate(date)

        result.push({
          id: `leave-${item.leave_request_id}-${dateString}`,
          date: dateString,
          title: 'Leave',
          type: 'leave',
          status: item.status,
          details: getLeaveDetails(item),
        })
      }
    })


    // Work From Home events
    wfhRequests.forEach((item) => {
      if (isCancelled(item.status)) return

      const start = new Date(
        `${item.start_date.slice(0, 10)}T00:00:00`
      )

      const end = new Date(
        `${item.end_date.slice(0, 10)}T00:00:00`
      )

      for (
        const date = new Date(start);
        date <= end;
        date.setDate(date.getDate() + 1)
      ) {
        const dateString = getLocalDate(date)

        result.push({
          id: `wfh-${item.wfh_request_id}-${dateString}`,
          date: dateString,
          title: 'Work From Home',
          type: 'wfh',
          status: item.status,
        })
      }
    })


    // Comp-Off events
    compOffRequests.forEach((item) => {
      if (isCancelled(item.status)) return

      result.push({
        id: `comp-off-${item.comp_off_request_id}`,
        date: item.worked_date.slice(0, 10),
        title: 'Comp-Off',
        type: 'comp-off',
        status: item.status,
        details: item.reason || 'Worked on a weekly holiday',
      })
    })


    // Company holiday events
    companyHolidays.forEach((holiday) => {
      result.push({
        id: `holiday-${holiday.holiday_id}`,
        date: holiday.holiday_date.slice(0, 10),
        title: holiday.holiday_name,
        type: 'holiday',
        status: 'active',
        details: [
          holiday.holiday_type,
          holiday.description,
        ].filter(Boolean).join(' · ') || 'Company holiday',
      })
    })


    return result

  }, [
    attendance,
    leaves,
    wfhRequests,
    compOffRequests,
    companyHolidays,
  ])


  // Calendar calculations
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  // Calendar starts on Monday
  const startingDay = (firstDay.getDay() + 6) % 7
  const totalDays = lastDay.getDate()

  const totalCells =
    Math.ceil((startingDay + totalDays) / 7) * 7

  const calendarDays = Array.from(
    { length: totalCells },
    (_, index) => {
      const dayNumber = index - startingDay + 1

      if (dayNumber < 1 || dayNumber > totalDays) {
        return null
      }

      return new Date(year, month, dayNumber)
    }
  )


  const todayString = getLocalDate(new Date())


  // Month navigation
  const changeMonth = (amount: number) => {
    const nextMonth = new Date(year, month + amount, 1)

    setCurrentDate(nextMonth)
    setSelectedDate(getLocalDate(nextMonth))
  }


  const goToToday = () => {
    const now = new Date()

    setCurrentDate(
      new Date(now.getFullYear(), now.getMonth(), 1)
    )

    setSelectedDate(getLocalDate(now))
  }


  // Events for current month
  const monthEvents = useMemo(() => {
    return events.filter((event) => {
      const eventDate = new Date(`${event.date}T00:00:00`)

      return (
        eventDate.getFullYear() === year &&
        eventDate.getMonth() === month
      )
    })
  }, [events, year, month])


  // Events for selected date
  const selectedDayEvents = events.filter(
    (event) => event.date === selectedDate
  )


  // Selected date information
  const selectedDateObject = new Date(
    `${selectedDate}T00:00:00`
  )


  const selectedAttendance = attendance.filter(
    (item) =>
      item.attendance_date.slice(0, 10) === selectedDate
  )


  const selectedLeave = leaves.filter((item) => {
    return (
      isWorkingDay(selectedDateObject) &&
      selectedDate >= item.start_date.slice(0, 10) &&
      selectedDate <= item.end_date.slice(0, 10) &&
      !isCancelled(item.status)
    )
  })


  const selectedWFH = wfhRequests.filter((item) => {
    return (
      selectedDate >= item.start_date.slice(0, 10) &&
      selectedDate <= item.end_date.slice(0, 10) &&
      !isCancelled(item.status)
    )
  })


  const selectedCompOff = compOffRequests.filter(
    (item) =>
      item.worked_date.slice(0, 10) === selectedDate &&
      !isCancelled(item.status)
  )


  const selectedHolidays = companyHolidays.filter(
    (holiday) =>
      holiday.holiday_date.slice(0, 10) === selectedDate
  )


  const attendanceMarked = selectedAttendance.length > 0

  const approvedLeave = selectedLeave.some(
    (item) => isApproved(item.status)
  )

  const approvedWFH = selectedWFH.some(
    (item) => isApproved(item.status)
  )

  const approvedCompOff = selectedCompOff.some(
    (item) => isApproved(item.status)
  )


  const pendingLeaveCount = selectedLeave.filter(
    (item) => isPending(item.status)
  ).length

  const pendingWFHCount = selectedWFH.filter(
    (item) => isPending(item.status)
  ).length

  const pendingCompOffCount = selectedCompOff.filter(
    (item) => isPending(item.status)
  ).length

  const pendingCount =
    pendingLeaveCount +
    pendingWFHCount +
    pendingCompOffCount


  const isWeekend =
    selectedDateObject.getDay() === 0 ||
    selectedDateObject.getDay() === 6


  const attendanceStatus = selectedAttendance[0]?.status


  // Filter monthly activities
  const filteredMonthEvents = monthEvents.filter((event) => {
    return (
      activityFilter === 'all' ||
      event.type === activityFilter
    )
  })


  // Monthly counts
  const monthlyAttendanceCount = monthEvents.filter(
    (event) => event.type === 'attendance'
  ).length

  const monthlyLeaveCount = monthEvents.filter(
    (event) => event.type === 'leave'
  ).length

  const monthlyWFHCount = monthEvents.filter(
    (event) => event.type === 'wfh'
  ).length

  const monthlyCompOffCount = monthEvents.filter(
    (event) => event.type === 'comp-off'
  ).length

  const monthlyHolidayCount = monthEvents.filter(
    (event) => event.type === 'holiday'
  ).length


  // Company holidays for the currently displayed month
  const currentMonthHolidays = companyHolidays
    .filter((holiday) => {
      const holidayDate = new Date(
        `${holiday.holiday_date.slice(0, 10)}T00:00:00`
      )

      return (
        holidayDate.getFullYear() === year &&
        holidayDate.getMonth() === month
      )
    })
    .sort((a, b) =>
      a.holiday_date.localeCompare(b.holiday_date)
    )


  // Upcoming company holidays for the displayed year
  const upcomingHolidays = companyHolidays
    .filter(
      (holiday) =>
        holiday.holiday_date.slice(0, 10) >= todayString
    )
    .sort((a, b) =>
      a.holiday_date.localeCompare(b.holiday_date)
    )
    .slice(0, 5)


  if (loading) {
    return (
      <div className="flex min-h-60 items-center justify-center text-slate-500">
        Loading your calendar...
      </div>
    )
  }


  return (
    <div className="min-w-0 space-y-6">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Personal Calendar
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            A clear view of your attendance, leave, remote work, Comp-Off and company holidays.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCalendarData()}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>

      </div>


      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => void loadCalendarData()}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}


      {/* Monthly Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">

        {[
          {
            label: 'Attendance',
            count: monthlyAttendanceCount,
            icon: BriefcaseBusiness,
            color: 'text-emerald-700',
            background: 'bg-emerald-50',
          },
          {
            label: 'Leave',
            count: monthlyLeaveCount,
            icon: CalendarDays,
            color: 'text-green-700',
            background: 'bg-green-50',
          },
          {
            label: 'WFH',
            count: monthlyWFHCount,
            icon: Home,
            color: 'text-purple-700',
            background: 'bg-purple-50',
          },
          {
            label: 'Comp-Off',
            count: monthlyCompOffCount,
            icon: Coffee,
            color: 'text-blue-700',
            background: 'bg-blue-50',
          },
          {
            label: 'Holidays',
            count: monthlyHolidayCount,
            icon: PartyPopper,
            color: 'text-red-700',
            background: 'bg-red-50',
          },
        ].map((item) => {
          const Icon = item.icon

          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">

                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                  {item.label}
                </p>

                <div className={`rounded-lg p-2 ${item.background} ${item.color}`}>
                  <Icon size={19} />
                </div>

              </div>

              <p className="mt-3 text-2xl font-bold text-slate-800">
                {item.count}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                This month
              </p>

            </div>
          )
        })}

      </div>


      {/* Main Calendar and Selected Day */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.8fr_1fr]">

        {/* Monthly Calendar */}
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-5 py-5">

            <h2 className="font-semibold text-slate-800">
              Your monthly calendar
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Select a date to view its activity details.
            </p>

          </div>


          <div className="p-4 sm:p-5">

            {/* Month Navigation */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

              <h3 className="text-lg font-semibold text-slate-800">
                {currentDate.toLocaleDateString('en-IN', {
                  month: 'long',
                  year: 'numeric',
                })}
              </h3>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                >
                  <ChevronLeft size={19} />
                </button>

                <button
                  type="button"
                  onClick={goToToday}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Today
                </button>

                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                >
                  <ChevronRight size={19} />
                </button>

              </div>

            </div>


            {/* Week Days and Calendar Dates */}
            <div className="grid grid-cols-7 border-l border-t border-slate-200">

              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                (day) => (
                  <div
                    key={day}
                    className={`border-b border-r border-slate-200 p-2 text-center text-[10px] font-semibold sm:p-3 sm:text-sm ${
                      day === 'Sat' || day === 'Sun'
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-slate-50 text-slate-600'
                    }`}
                  >
                    {day}
                  </div>
                )
              )}


              {calendarDays.map((date, index) => {

                if (!date) {
                  return (
                    <div
                      key={`empty-${index}`}
                      className="min-h-20 border-b border-r border-slate-200 bg-slate-50 sm:min-h-28"
                    />
                  )
                }

                const dateString = getLocalDate(date)

                const dayEvents = monthEvents.filter(
                  (event) => event.date === dateString
                )

                const weekend =
                  date.getDay() === 0 || date.getDay() === 6

                const isToday = dateString === todayString
                const isSelected = dateString === selectedDate

                const hasApproved = dayEvents.some(
                  (event) =>
                    isApproved(event.status) ||
                    event.type === 'holiday'
                )

                const hasPending = dayEvents.some(
                  (event) => isPending(event.status)
                )

                const hasHoliday = dayEvents.some(
                  (event) => event.type === 'holiday'
                )

                return (
                  <button
                    key={dateString}
                    type="button"
                    onClick={() => setSelectedDate(dateString)}
                    aria-label={`Select ${formatDate(dateString)}`}
                    aria-pressed={isSelected}
                    className={`min-h-20 border-b border-r border-slate-200 p-1 text-left transition hover:bg-blue-50 sm:min-h-28 sm:p-2 ${
                      isSelected
                        ? 'bg-blue-50 ring-1 ring-inset ring-blue-500'
                        : weekend
                          ? 'bg-slate-50'
                          : 'bg-white'
                    }`}
                  >

                    {/* Date Number */}
                    <div className="mb-1 flex items-center justify-between gap-1">

                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold sm:h-7 sm:w-7 sm:text-sm ${
                          isToday
                            ? 'bg-[#15396B] text-white'
                            : isSelected
                              ? 'bg-blue-100 text-blue-800'
                              : weekend
                                ? 'text-slate-400'
                                : 'text-slate-700'
                        }`}
                      >
                        {date.getDate()}
                      </div>

                      <div className="flex items-center gap-1">

                        {hasHoliday && (
                          <span
                            title="Company holiday"
                            className="h-2 w-2 rounded-full bg-red-500"
                          />
                        )}

                        {hasApproved && !hasHoliday && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}

                        {hasPending && (
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        )}

                      </div>

                    </div>


                    {/* Events */}
                    <div className="space-y-1">

                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          title={`${event.title} - ${event.status}`}
                          className={`truncate rounded border px-1 py-1 text-[8px] font-medium sm:text-[10px] ${getEventStyle(event.type, event.status)}`}
                        >
                          {event.title}
                        </div>
                      ))}

                      {dayEvents.length > 2 && (
                        <p className="text-[9px] font-semibold text-slate-500 sm:text-[10px]">
                          +{dayEvents.length - 2} more
                        </p>
                      )}

                    </div>

                  </button>
                )
              })}

            </div>


            {/* Calendar Legend */}
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-3 text-xs text-slate-600">

              {[
                ['bg-emerald-500', 'Attendance - Present'],
                ['bg-green-500', 'Approved Leave'],
                ['bg-purple-500', 'Approved WFH'],
                ['bg-blue-500', 'Comp-Off'],
                ['bg-amber-500', 'Pending'],
                ['bg-red-500', 'Company Holiday'],
              ].map(([color, label]) => (
                <span
                  key={label}
                  className="flex items-center gap-2"
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                  {label}
                </span>
              ))}

            </div>

            <p className="mt-3 text-xs text-slate-400">
              Saturday and Sunday are weekly holidays. Select any date to view its details.
            </p>

          </div>
        </section>


        {/* Selected Day Overview */}
        <div className="space-y-5">

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-5 py-5">

              <h2 className="text-base font-semibold text-slate-800">
                {selectedDateObject.toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Selected day overview
              </p>

            </div>


            <div className="grid grid-cols-2 gap-5 p-5">

              <div>
                <p className="text-xs text-slate-500">
                  Attendance marked
                </p>

                <h3 className="mt-2 text-2xl font-semibold text-slate-800">
                  {attendanceMarked ? 1 : 0}
                </h3>

                {attendanceStatus && (
                  <p className="mt-1 text-xs font-medium capitalize text-emerald-700">
                    {getAttendanceText(attendanceStatus)}
                  </p>
                )}
              </div>


              <div>
                <p className="text-xs text-slate-500">
                  Attendance not marked
                </p>

                <h3 className="mt-2 text-2xl font-semibold text-slate-800">
                  {attendanceMarked || isWeekend || approvedLeave || approvedWFH || selectedHolidays.length > 0 ? 0 : 1}
                </h3>
              </div>


              <div>
                <p className="text-xs text-slate-500">
                  Approved WFH
                </p>

                <h3 className="mt-2 text-2xl font-semibold text-purple-700">
                  {approvedWFH ? 1 : 0}
                </h3>
              </div>


              <div>
                <p className="text-xs text-slate-500">
                  Approved leave
                </p>

                <h3 className="mt-2 text-2xl font-semibold text-green-700">
                  {approvedLeave ? 1 : 0}
                </h3>
              </div>


              <div>
                <p className="text-xs text-slate-500">
                  Approved Comp-Off
                </p>

                <h3 className="mt-2 text-2xl font-semibold text-blue-700">
                  {approvedCompOff ? 1 : 0}
                </h3>
              </div>


              <div>
                <p className="text-xs text-slate-500">
                  Pending requests
                </p>

                <h3 className="mt-2 text-2xl font-semibold text-amber-600">
                  {pendingCount}
                </h3>
              </div>

            </div>


            {/* Company Holiday Information */}
            {selectedHolidays.length > 0 && (
              <div className="border-t border-red-200 bg-red-50 p-5">

                <div className="flex items-center gap-2 text-red-800">
                  <PartyPopper size={19} />

                  <p className="text-sm font-semibold">
                    Company Holiday
                  </p>
                </div>

                {selectedHolidays.map((holiday) => (
                  <div
                    key={holiday.holiday_id}
                    className="mt-3"
                  >
                    <p className="font-semibold text-red-900">
                      {holiday.holiday_name}
                    </p>

                    {holiday.holiday_type && (
                      <p className="mt-1 text-xs text-red-700">
                        Type: {holiday.holiday_type}
                      </p>
                    )}

                    {holiday.description && (
                      <p className="mt-1 text-xs text-red-700">
                        {holiday.description}
                      </p>
                    )}

                  </div>
                ))}

              </div>
            )}


            {/* Weekend / Working Day Information */}
            <div
              className={`border-t p-4 ${
                isWeekend
                  ? 'border-slate-200 bg-slate-50'
                  : 'border-blue-100 bg-blue-50'
              }`}
            >

              <p
                className={`text-sm font-semibold ${
                  isWeekend ? 'text-slate-700' : 'text-[#15396B]'
                }`}
              >
                {isWeekend ? 'Weekly Holiday' : 'Working Day'}
              </p>

              <p className="mt-1 text-xs text-slate-600">
                {isWeekend
                  ? 'Saturday and Sunday are weekly holidays.'
                  : 'This date falls within the company working week.'}
              </p>

            </div>


            {/* Pending Summary */}
            <div className="border-t border-amber-100 bg-amber-50 p-5">

              <p className="text-sm font-semibold text-amber-700">
                Pending requests
              </p>

              <p className="mt-2 text-xs text-slate-600">
                Leave: {pendingLeaveCount}
                <span className="mx-2">|</span>
                WFH: {pendingWFHCount}
                <span className="mx-2">|</span>
                Comp-Off: {pendingCompOffCount}
              </p>

            </div>

          </section>


          {/* Day Requests */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-5 py-5">

              <h2 className="font-semibold text-slate-800">
                Day's activities
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                All records for the selected date.
              </p>

            </div>


            <div className="p-5">

              {selectedDayEvents.length === 0 ? (

                <div className="flex min-h-40 flex-col items-center justify-center text-center">

                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                    <CheckCircle2
                      size={24}
                      className="text-slate-500"
                    />
                  </div>

                  <p className="font-medium text-slate-700">
                    No activities this day
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    No attendance, leave, WFH, Comp-Off or holiday records found.
                  </p>

                </div>

              ) : (

                <div className="space-y-4">

                  {selectedDayEvents.map((event) => {
                    const Icon = getEventIcon(event.type)

                    return (
                      <div
                        key={event.id}
                        className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                      >

                        <div className="flex min-w-0 items-start gap-3">

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#15396B]">
                            <Icon size={19} />
                          </div>

                          <div className="min-w-0">

                            <p className="text-sm font-semibold text-slate-800">
                              {event.title}
                            </p>

                            <p className="mt-1 text-xs capitalize text-slate-500">
                              {event.type === 'attendance'
                                ? getAttendanceText(event.status)
                                : event.type === 'holiday'
                                  ? 'Company Holiday'
                                  : getStatusText(event.status)}
                            </p>

                            {event.details && (
                              <p className="mt-1 break-words text-xs text-slate-500">
                                {event.details}
                              </p>
                            )}

                          </div>

                        </div>


                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${getEventStyle(event.type, event.status)}`}
                        >
                          {event.type === 'attendance'
                            ? getAttendanceText(event.status)
                            : event.type === 'holiday'
                              ? 'Holiday'
                              : getStatusText(event.status)}
                        </span>

                      </div>
                    )
                  })}

                </div>

              )}

            </div>

          </section>

        </div>

      </div>


      {/* Separate Company Holidays Card */}
      <section className="rounded-xl border border-red-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-100 px-5 py-5">

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <CalendarCheck size={22} />
            </div>

            <div>

              <h2 className="text-lg font-semibold text-slate-800">
                Company Holidays
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Official holidays for {currentDate.toLocaleDateString('en-IN', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>

            </div>

          </div>


          <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
            {currentMonthHolidays.length} holiday(s)
          </span>

        </div>


        <div className="p-5">

          {holidayLoading ? (

            <div className="py-8 text-center text-sm text-slate-500">
              Loading company holidays...
            </div>

          ) : currentMonthHolidays.length === 0 ? (

            <div className="flex flex-col items-center justify-center py-8 text-center">

              <CalendarDays
                size={30}
                className="mb-3 text-slate-300"
              />

              <p className="text-sm font-medium text-slate-600">
                No company holidays this month
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Company holidays will appear here when HR adds them.
              </p>

            </div>

          ) : (

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

              {currentMonthHolidays.map((holiday) => {

                const holidayDate = new Date(
                  `${holiday.holiday_date.slice(0, 10)}T00:00:00`
                )

                const isPast =
                  holiday.holiday_date.slice(0, 10) < todayString

                return (
                  <button
                    type="button"
                    key={holiday.holiday_id}
                    onClick={() =>
                      setSelectedDate(holiday.holiday_date.slice(0, 10))
                    }
                    className="flex items-start gap-3 rounded-lg border border-red-100 bg-red-50/50 p-4 text-left transition hover:border-red-300 hover:bg-red-50"
                  >

                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-white text-red-700 shadow-sm">

                      <span className="text-[10px] font-semibold uppercase">
                        {holidayDate.toLocaleDateString('en-IN', {
                          month: 'short',
                        })}
                      </span>

                      <span className="text-lg font-bold leading-5">
                        {holidayDate.getDate()}
                      </span>

                    </div>


                    <div className="min-w-0 flex-1">

                      <p className="truncate text-sm font-semibold text-slate-800">
                        {holiday.holiday_name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {holidayDate.toLocaleDateString('en-IN', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                        })}
                      </p>

                      {holiday.holiday_type && (
                        <span className="mt-2 inline-block rounded-full bg-white px-2 py-1 text-[10px] font-medium text-red-700">
                          {holiday.holiday_type}
                        </span>
                      )}

                      {isPast && (
                        <p className="mt-1 text-[10px] text-slate-400">
                          Past holiday
                        </p>
                      )}

                    </div>

                  </button>
                )
              })}

            </div>

          )}

        </div>


        {/* Upcoming Holidays */}
        {upcomingHolidays.length > 0 && (
          <div className="border-t border-red-100 px-5 py-4">

            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Upcoming company holidays
            </p>

            <div className="flex flex-wrap gap-2">

              {upcomingHolidays.map((holiday) => (
                <button
                  type="button"
                  key={holiday.holiday_id}
                  onClick={() => {
                    const holidayDate = new Date(
                      `${holiday.holiday_date.slice(0, 10)}T00:00:00`
                    )

                    setCurrentDate(
                      new Date(
                        holidayDate.getFullYear(),
                        holidayDate.getMonth(),
                        1
                      )
                    )

                    setSelectedDate(
                      holiday.holiday_date.slice(0, 10)
                    )
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 transition hover:border-red-200 hover:bg-red-50"
                >
                  <span className="font-semibold">
                    {holiday.holiday_name}
                  </span>

                  <span className="ml-2 text-slate-400">
                    {formatDate(holiday.holiday_date)}
                  </span>
                </button>
              ))}

            </div>

          </div>
        )}

      </section>


      {/* Monthly Activities */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 px-5 py-5">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <h2 className="text-lg font-semibold text-slate-800">
                This Month's Activities
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your attendance, leave, WFH, Comp-Off and holiday history.
              </p>

            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Filter size={15} />
              Filter activities
            </div>

          </div>

        </div>


        <div className="p-5">

          {/* Activity Filters */}
          <div className="mb-5 flex flex-wrap gap-2">

            {FILTER_OPTIONS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setActivityFilter(filter.value)}
                className={`rounded-lg border px-4 py-2 text-xs font-medium transition sm:text-sm ${
                  activityFilter === filter.value
                    ? 'border-[#15396B] bg-[#15396B] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {filter.label}
              </button>
            ))}

          </div>


          {/* Activities List */}
          {filteredMonthEvents.length === 0 ? (

            <div className="py-10 text-center">

              <CircleHelp
                size={28}
                className="mx-auto mb-3 text-slate-400"
              />

              <p className="text-sm font-medium text-slate-600">
                No activities found.
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Try selecting another filter or month.
              </p>

            </div>

          ) : (

            <div className="space-y-3">

              {[...filteredMonthEvents]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((event) => {

                  const Icon = getEventIcon(event.type)

                  return (
                    <button
                      type="button"
                      key={event.id}
                      onClick={() => setSelectedDate(event.date)}
                      className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-left transition hover:bg-slate-50 ${
                        selectedDate === event.date
                          ? 'border-blue-300 bg-blue-50'
                          : 'border-slate-100'
                      }`}
                    >

                      <div className="flex min-w-0 items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#15396B]">
                          <Icon size={19} />
                        </div>

                        <div className="min-w-0">

                          <p className="text-sm font-semibold text-slate-800">
                            {event.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {formatDate(event.date)}
                          </p>

                          {event.details && (
                            <p className="mt-1 truncate text-xs text-slate-400">
                              {event.details}
                            </p>
                          )}

                        </div>

                      </div>


                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${getEventStyle(event.type, event.status)}`}
                      >
                        {event.type === 'attendance'
                          ? getAttendanceText(event.status)
                          : event.type === 'holiday'
                            ? 'Company Holiday'
                            : getStatusText(event.status)}
                      </span>

                    </button>
                  )
                })}

            </div>

          )}


          <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">

            <CalendarCheck size={15} />

            Showing {filteredMonthEvents.length} activity record(s) for this month.

          </div>

        </div>

      </section>

    </div>
  )
}

export default EmployeeCalendar