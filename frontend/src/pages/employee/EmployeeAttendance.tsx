
// import { useEffect, useState } from 'react'

// import {
//   CalendarDays,
//   Clock,
//   CheckCircle2,
//   XCircle,
//   RefreshCw,
//   LogIn,
//   LogOut,
// } from 'lucide-react'

// import {
//   getMyattendance,
//   checkIn,
//   checkOut,
// } from '../../services/attendanceService'

// import type { attendance } from '../../services/attendanceService'

// import { formatLocalTime } from '../../utils/dateTimeUtils'

// const Employeeattendance = () => {

//   const [attendance, setattendance] = useState<attendance[]>([])

//   const [loading, setLoading] = useState(true)

//   const [error, setError] = useState('')

//   const [actionMessage, setActionMessage] = useState('')

//   const [actionLoading, setActionLoading] = useState<
//     'check-in' | 'check-out' | null
//   >(null)

//   // Get current Indian date
//   const getTodayDate = () => {

//     return new Intl.DateTimeFormat('en-CA', {
//       timeZone: 'Asia/Kolkata',
//       year: 'numeric',
//       month: '2-digit',
//       day: '2-digit',
//     }).format(new Date())

//   }

//   const [selectedMonth, setSelectedMonth] = useState(
//     getTodayDate().slice(0, 7)
//   )

//   const [selectedStatus, setSelectedStatus] = useState('all')

//   const [selectedDate, setSelectedDate] = useState('')

//   const today = getTodayDate()

//   // --------------------------------------------------
//   // Load attendance records
//   // --------------------------------------------------

//   const loadattendance = async () => {

//     try {

//       setLoading(true)
//       setError('')

//       const data = await getMyattendance()

//       const sortedData = [...data].sort(
//         (a, b) =>
//           new Date(b.attendance_date).getTime() -
//           new Date(a.attendance_date).getTime()
//       )

//       setattendance(sortedData)

//     } catch (err: any) {

//       setError(
//         err.response?.data?.detail ||
//         'Unable to load attendance records.'
//       )

//     } finally {

//       setLoading(false)

//     }

//   }

//   // Load attendance when page opens
//   useEffect(() => {

//     void loadattendance()

//   }, [])

//   // --------------------------------------------------
//   // Check In
//   // --------------------------------------------------

//   const handleCheckIn = async () => {

//     try {

//       setActionLoading('check-in')

//       setError('')
//       setActionMessage('')

//       await checkIn()

//       setActionMessage('Checked in successfully!')

//       await loadattendance()

//     } catch (err: any) {

//       setError(
//         err.response?.data?.detail ||
//         'Unable to check in.'
//       )

//     } finally {

//       setActionLoading(null)

//     }

//   }

//   // --------------------------------------------------
//   // Check Out
//   // --------------------------------------------------

//   const handleCheckOut = async () => {

//     try {

//       setActionLoading('check-out')

//       setError('')
//       setActionMessage('')

//       await checkOut()

//       setActionMessage('Checked out successfully!')

//       await loadattendance()

//     } catch (err: any) {

//       setError(
//         err.response?.data?.detail ||
//         'Unable to check out.'
//       )

//     } finally {

//       setActionLoading(null)

//     }

//   }

//   // --------------------------------------------------
//   // Format Date
//   // --------------------------------------------------

//   const formatDate = (date: string) => {

//     if (!date) return '--'

//     const datePart = date.slice(0, 10)

//     const [year, month, day] = datePart.split('-').map(Number)

//     if (!year || !month || !day) return '--'

//     const parsedDate = new Date(year, month - 1, day)

//     if (Number.isNaN(parsedDate.getTime())) return '--'

//     return parsedDate.toLocaleDateString('en-IN', {
//       day: '2-digit',
//       month: 'short',
//       year: 'numeric',
//     })

//   }

//   // --------------------------------------------------
//   // Get time in minutes
//   // --------------------------------------------------

//   const getTimeInMinutes = (
//     value: string | null
//   ): number | null => {

//     if (!value) return null

//     // Handle time-only values
//     const timeOnly = value.match(
//       /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/
//     )

//     if (timeOnly) {

//       const hours = Number(timeOnly[1])
//       const minutes = Number(timeOnly[2])

//       if (hours > 23 || minutes > 59) return null

//       return hours * 60 + minutes

//     }

//     // Handle timezone-aware datetime
//     const parsedDate = new Date(value)

//     if (Number.isNaN(parsedDate.getTime())) {
//       return null
//     }

//     return (
//       parsedDate.getHours() * 60 +
//       parsedDate.getMinutes()
//     )

//   }

//   // --------------------------------------------------
//   // Format Time
//   // --------------------------------------------------

//   const formatTime = (value: string | null) => {

//     if (!value) return '--'

//     // Handle time-only values
//     if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(value)) {

//       const [hours, minutes] = value.split(':').map(Number)

//       if (hours > 23 || minutes > 59) return '--'

//       const date = new Date()

//       date.setHours(hours, minutes, 0, 0)

//       return date.toLocaleTimeString(undefined, {
//         hour: '2-digit',
//         minute: '2-digit',
//         hour12: true,
//       })

//     }

//     return formatLocalTime(value)

//   }

//   // --------------------------------------------------
//   // Calculate Working Hours
//   // --------------------------------------------------

//   const calculateHours = (
//     checkInTime: string | null,
//     checkOutTime: string | null
//   ) => {

//     if (!checkInTime || !checkOutTime) return '--'

//     const isDateTime =
//       checkInTime.includes('T') ||
//       checkInTime.includes(' ')

//     const isCheckOutDateTime =
//       checkOutTime.includes('T') ||
//       checkOutTime.includes(' ')

//     if (isDateTime && isCheckOutDateTime) {

//       const start = new Date(checkInTime).getTime()
//       const end = new Date(checkOutTime).getTime()

//       if (Number.isNaN(start) || Number.isNaN(end)) {
//         return '--'
//       }

//       const difference = Math.max(0, end - start)

//       const totalMinutes = Math.floor(
//         difference / (1000 * 60)
//       )

//       const hours = Math.floor(totalMinutes / 60)
//       const minutes = totalMinutes % 60

//       return `${hours}h ${minutes}m`

//     }

//     // Handle time-only values
//     const start = getTimeInMinutes(checkInTime)
//     const end = getTimeInMinutes(checkOutTime)

//     if (start === null || end === null) return '--'

//     let difference = end - start

//     if (difference < 0) {
//       difference += 24 * 60
//     }

//     const hours = Math.floor(difference / 60)
//     const minutes = difference % 60

//     return `${hours}h ${minutes}m`

//   }

//   // --------------------------------------------------
//   // Today's attendance Record
//   // --------------------------------------------------

//   const todayRecord = attendance.find(
//     (record) =>
//       record.attendance_date.slice(0, 10) === today
//   )

//   // --------------------------------------------------
//   // Filter attendance
//   // --------------------------------------------------

//   const filteredattendance = attendance.filter((record) => {

//     const recordDate = record.attendance_date.slice(0, 10)

//     const matchesMonth =
//       !selectedMonth ||
//       recordDate.slice(0, 7) === selectedMonth

//     const matchesStatus =
//       selectedStatus === 'all' ||
//       record.status === selectedStatus

//     const matchesDate =
//       !selectedDate ||
//       recordDate === selectedDate

//     return matchesMonth && matchesStatus && matchesDate

//   })

//   // --------------------------------------------------
//   // Attendance Summary
//   // --------------------------------------------------

//   const presentCount = filteredattendance.filter(
//     (record) => record.status === 'present'
//   ).length

//   const halfDayCount = filteredattendance.filter(
//     (record) => record.status === 'half_day'
//   ).length

//   const absentCount = filteredattendance.filter(
//     (record) => record.status === 'absent'
//   ).length

//   // --------------------------------------------------
//   // Status Styling
//   // --------------------------------------------------

//   const getStatusStyle = (status: string) => {

//     switch (status) {

//       case 'present':
//         return 'bg-emerald-50 text-emerald-700 border-emerald-100'

//       case 'half_day':
//         return 'bg-orange-50 text-orange-700 border-orange-100'

//       case 'absent':
//         return 'bg-red-50 text-red-700 border-red-100'

//       default:
//         return 'bg-slate-100 text-slate-600 border-slate-200'

//     }

//   }

//   // --------------------------------------------------
//   // Status Label
//   // --------------------------------------------------

//   const getStatusLabel = (status: string) => {

//     switch (status) {

//       case 'half_day':
//         return 'Half Day'

//       default:
//         return status.charAt(0).toUpperCase() + status.slice(1)

//     }

//   }

//   // --------------------------------------------------
//   // Clear Filters
//   // --------------------------------------------------

//   const clearFilters = () => {

//     setSelectedMonth('')
//     setSelectedStatus('all')
//     setSelectedDate('')

//   }

//   // --------------------------------------------------
//   // UI
//   // --------------------------------------------------

//   return (

//     <div className="w-full min-w-0 space-y-6">

//       {/* PAGE HEADER */}

//       <div className="flex flex-wrap items-center justify-between gap-4">

//         <div>

//           <h1 className="text-2xl font-bold text-slate-900">
//             My attendance
//           </h1>

//           <p className="mt-1 text-sm text-slate-500">
//             Your working days, all accounted for.
//           </p>

//         </div>

//         <button
//           onClick={() => void loadattendance()}
//           disabled={loading || actionLoading !== null}
//           className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
//         >

//           <RefreshCw
//             size={16}
//             className={loading ? 'animate-spin' : ''}
//           />

//           Refresh

//         </button>

//       </div>

//       {/* ERROR MESSAGE */}

//       {error && (

//         <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
//           {error}
//         </div>

//       )}

//       {/* TODAY'S ATTENDANCE */}

//       <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

//         <div className="border-b border-slate-200 px-5 py-5">

//           <h2 className="font-semibold text-slate-900">
//             Today's attendance
//           </h2>

//           <p className="mt-1 text-sm text-slate-500">

//             {new Date().toLocaleDateString('en-IN', {
//               timeZone: 'Asia/Kolkata',
//               weekday: 'long',
//               day: '2-digit',
//               month: 'long',
//               year: 'numeric',
//             })}

//           </p>

//         </div>

//         {/* SUCCESS MESSAGE */}

//         {actionMessage && (

//           <div className="mx-5 mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
//             {actionMessage}
//           </div>

//         )}

//         <div className="flex flex-wrap items-center justify-between gap-6 px-5 py-6">

//           {/* TODAY'S DETAILS */}

//           <div className="flex flex-wrap gap-10">

//             {/* STATUS */}

//             <div>

//               <p className="text-sm text-slate-500">
//                 Current Status
//               </p>

//               <span
//                 className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
//                   todayRecord
//                     ? getStatusStyle(todayRecord.status)
//                     : 'border-slate-200 bg-slate-50 text-slate-500'
//                 }`}
//               >

//                 {todayRecord
//                   ? getStatusLabel(todayRecord.status)
//                   : 'Not Marked'}

//               </span>

//             </div>

//             {/* LOGIN TIME */}

//             <div>

//               <p className="text-sm text-slate-500">
//                 Login Time
//               </p>

//               <p className="mt-2 text-lg font-semibold text-slate-800">

//                 {todayRecord
//                   ? formatTime(todayRecord.check_in)
//                   : '--'}

//               </p>

//             </div>

//             {/* LOGOFF TIME */}

//             <div>

//               <p className="text-sm text-slate-500">
//                 Logoff Time
//               </p>

//               <p className="mt-2 text-lg font-semibold text-slate-800">

//                 {todayRecord
//                   ? formatTime(todayRecord.check_out)
//                   : '--'}

//               </p>

//             </div>

//           </div>

//           {/* CHECK IN / CHECK OUT BUTTONS */}

//           <div className="flex flex-wrap gap-3">

//             <button
//               onClick={() => void handleCheckIn()}
//               disabled={
//                 loading ||
//                 !!todayRecord?.check_in ||
//                 !!todayRecord?.check_out ||
//                 actionLoading !== null
//               }
//               className="flex items-center gap-2 rounded-lg bg-[#15396B] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#102D55] disabled:cursor-not-allowed disabled:bg-slate-300"
//             >

//               <LogIn size={17} />

//               {actionLoading === 'check-in'
//                 ? 'Checking In...'
//                 : 'Check In'}

//             </button>

//             <button
//               onClick={() => void handleCheckOut()}
//               disabled={
//                 loading ||
//                 !todayRecord?.check_in ||
//                 !!todayRecord?.check_out ||
//                 actionLoading !== null
//               }
//               className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
//             >

//               <LogOut size={17} />

//               {actionLoading === 'check-out'
//                 ? 'Checking Out...'
//                 : 'Check Out'}

//             </button>

//           </div>

//         </div>

//       </div>

//       {/* ATTENDANCE SUMMARY CARDS */}

//       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

//         {/* PRESENT DAYS */}

//         <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

//           <div className="flex items-center justify-between">

//             <p className="text-sm text-slate-500">
//               Present Days
//             </p>

//             <div className="rounded-lg bg-emerald-50 p-2.5">

//               <CheckCircle2
//                 size={20}
//                 className="text-emerald-600"
//               />

//             </div>

//           </div>

//           <h2 className="mt-3 text-3xl font-bold text-slate-900">
//             {presentCount}
//           </h2>

//           <p className="mt-1 text-xs text-slate-400">
//             Selected period
//           </p>

//         </div>

//         {/* HALF DAYS */}

//         <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

//           <div className="flex items-center justify-between">

//             <p className="text-sm text-slate-500">
//               Half Days
//             </p>

//             <div className="rounded-lg bg-orange-50 p-2.5">

//               <Clock
//                 size={20}
//                 className="text-orange-600"
//               />

//             </div>

//           </div>

//           <h2 className="mt-3 text-3xl font-bold text-slate-900">
//             {halfDayCount}
//           </h2>

//           <p className="mt-1 text-xs text-slate-400">
//             Selected period
//           </p>

//         </div>

//         {/* ABSENT DAYS */}

//         <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

//           <div className="flex items-center justify-between">

//             <p className="text-sm text-slate-500">
//               Absent Days
//             </p>

//             <div className="rounded-lg bg-red-50 p-2.5">

//               <XCircle
//                 size={20}
//                 className="text-red-600"
//               />

//             </div>

//           </div>

//           <h2 className="mt-3 text-3xl font-bold text-slate-900">
//             {absentCount}
//           </h2>

//           <p className="mt-1 text-xs text-slate-400">
//             Selected period
//           </p>

//         </div>

//       </div>

//       {/* ATTENDANCE HISTORY */}

//       <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

//         {/* HISTORY HEADER */}

//         <div className="border-b border-slate-200 px-5 py-5">

//           <h2 className="font-semibold text-slate-900">
//             Attendance History
//           </h2>

//           <p className="mt-1 text-sm text-slate-500">
//             All recorded working days
//           </p>

//         </div>

//         {/* FILTER SECTION */}

//         <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-4">

//           {/* MONTH FILTER */}

//           <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">

//             <CalendarDays
//               size={17}
//               className="text-slate-500"
//             />

//             <input
//               type="month"
//               value={selectedMonth}
//               onChange={(e) => setSelectedMonth(e.target.value)}
//               className="w-full bg-transparent text-sm text-slate-700 outline-none"
//             />

//           </div>

//           {/* STATUS FILTER */}

//           <select
//             value={selectedStatus}
//             onChange={(e) => setSelectedStatus(e.target.value)}
//             className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#15396B]"
//           >

//             <option value="all">
//               All Statuses
//             </option>

//             <option value="present">
//               Present
//             </option>

//             <option value="half_day">
//               Half Day
//             </option>

//             <option value="absent">
//               Absent
//             </option>

//           </select>

//           {/* SPECIFIC DATE FILTER */}

//           <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">

//             <CalendarDays
//               size={17}
//               className="text-slate-500"
//             />

//             <input
//               type="date"
//               value={selectedDate}
//               onChange={(e) => setSelectedDate(e.target.value)}
//               className="text-sm text-slate-700 outline-none"
//             />

//           </div>

//           {/* CLEAR FILTERS */}

//           {(selectedMonth ||
//             selectedStatus !== 'all' ||
//             selectedDate) && (

//             <button
//               onClick={clearFilters}
//               className="text-sm font-medium text-[#15396B] hover:underline"
//             >
//               Clear Filters
//             </button>

//           )}

//           <span className="ml-auto text-xs text-slate-500">
//             {filteredattendance.length} records
//           </span>

//         </div>

//         {/* ATTENDANCE TABLE */}

//         {loading ? (

//           <div className="p-12 text-center text-sm text-slate-500">
//             Loading attendance records...
//           </div>

//         ) : filteredattendance.length === 0 ? (

//           <div className="p-12 text-center">

//             <CalendarDays
//               size={36}
//               className="mx-auto mb-3 text-slate-300"
//             />

//             <h3 className="font-semibold text-slate-700">
//               No attendance records found
//             </h3>

//             <p className="mt-1 text-sm text-slate-500">
//               Try changing your selected filters.
//             </p>

//           </div>

//         ) : (

//           <div className="w-full overflow-x-auto">

//             <table className="w-full min-w-[750px] text-left text-sm">

//               <thead className="bg-slate-50 text-slate-500">

//                 <tr>

//                   <th className="px-5 py-4 font-medium">
//                     Date
//                   </th>

//                   <th className="px-5 py-4 font-medium">
//                     Login Time
//                   </th>

//                   <th className="px-5 py-4 font-medium">
//                     Logoff Time
//                   </th>

//                   <th className="px-5 py-4 font-medium">
//                     Hours
//                   </th>

//                   <th className="px-5 py-4 font-medium">
//                     Status
//                   </th>

//                 </tr>

//               </thead>

//               <tbody className="divide-y divide-slate-100">

//                 {filteredattendance.map((record) => (

//                   <tr
//                     key={record.attendance_id}
//                     className="transition hover:bg-slate-50"
//                   >

//                     <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
//                       {formatDate(record.attendance_date)}
//                     </td>

//                     <td className="whitespace-nowrap px-5 py-4 text-slate-600">
//                       {formatTime(record.check_in)}
//                     </td>

//                     <td className="whitespace-nowrap px-5 py-4 text-slate-600">
//                       {formatTime(record.check_out)}
//                     </td>

//                     <td className="whitespace-nowrap px-5 py-4 text-slate-600">
//                       {calculateHours(
//                         record.check_in,
//                         record.check_out
//                       )}
//                     </td>

//                     <td className="px-5 py-4">

//                       <span
//                         className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(record.status)}`}
//                       >

//                         <span className="h-1.5 w-1.5 rounded-full bg-current" />

//                         {getStatusLabel(record.status)}

//                       </span>

//                     </td>

//                   </tr>

//                 ))}

//               </tbody>

//             </table>

//           </div>

//         )}

//         {/* TABLE FOOTER */}

//         {!loading && (

//           <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">

//             Showing {filteredattendance.length} of {attendance.length} records

//           </div>

//         )}

//       </div>

//     </div>

//   )

// }

// export default Employeeattendance


import { useEffect, useState } from 'react'

import {
  CalendarDays,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  LogIn,
  LogOut,
} from 'lucide-react'

import {
  getMyattendance,
  checkIn,
  checkOut,
} from '../../services/attendanceService'

import type { attendance } from '../../services/attendanceService'

import {
  getCompanyHolidays,
  type CompanyHoliday,
} from '../../services/calendarService'

import { formatLocalTime } from '../../utils/dateTimeUtils'

const Employeeattendance = () => {

  const [attendance, setattendance] = useState<attendance[]>([])

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [actionMessage, setActionMessage] = useState('')

  const [actionLoading, setActionLoading] = useState<
    'check-in' | 'check-out' | null
  >(null)

  const [companyHolidays, setCompanyHolidays] = useState<
    CompanyHoliday[]
  >([])

  const [holidayLoading, setHolidayLoading] = useState(true)

  const [holidayError, setHolidayError] = useState('')

  // Get current Indian date
  const getTodayDate = () => {

    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())

  }

  const [selectedMonth, setSelectedMonth] = useState(
    getTodayDate().slice(0, 7)
  )

  const [selectedStatus, setSelectedStatus] = useState('all')

  const [selectedDate, setSelectedDate] = useState('')

  const today = getTodayDate()

  // --------------------------------------------------
  // Check Weekend
  // --------------------------------------------------

  const todayDate = new Date(`${today}T00:00:00Z`)

  const dayOfWeek = todayDate.getUTCDay()

  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6

  // --------------------------------------------------
  // Load Company Holidays
  // --------------------------------------------------

  const loadCompanyHolidays = async () => {

    try {

      setHolidayLoading(true)

      setHolidayError('')

      const year = Number(getTodayDate().slice(0, 4))

      const data = await getCompanyHolidays(year)

      setCompanyHolidays(
        data.filter(holiday => holiday.is_active)
      )

    } catch (err: any) {

      setHolidayError(
        err.response?.data?.detail ||
        'Unable to verify company holidays.'
      )

    } finally {

      setHolidayLoading(false)

    }

  }

  // --------------------------------------------------
  // Check Company Holiday
  // --------------------------------------------------

  const todayHoliday = companyHolidays.find(
    holiday =>
      holiday.holiday_date.slice(0, 10) === today
  )

  const isCompanyHoliday = !!todayHoliday

  const isCheckInBlocked =
    isWeekend ||
    isCompanyHoliday ||
    holidayLoading ||
    !!holidayError

  // --------------------------------------------------
  // Check In Message
  // --------------------------------------------------

  const checkInMessage = holidayLoading
    ? 'Checking company holiday schedule...'
    : holidayError
      ? 'Unable to verify the holiday schedule. Check-in is temporarily unavailable.'
      : isWeekend
        ? 'Today is a weekend. Attendance check-in is unavailable.'
        : isCompanyHoliday
          ? `Today is a company holiday: ${todayHoliday?.holiday_name}.`
          : ''

  // --------------------------------------------------
  // Load Attendance Records
  // --------------------------------------------------

  const loadattendance = async () => {

    try {

      setLoading(true)

      setError('')

      const data = await getMyattendance()

      const sortedData = [...data].sort(
        (a, b) =>
          new Date(b.attendance_date).getTime() -
          new Date(a.attendance_date).getTime()
      )

      setattendance(sortedData)

    } catch (err: any) {

      setError(
        err.response?.data?.detail ||
        'Unable to load attendance records.'
      )

    } finally {

      setLoading(false)

    }

  }

  // --------------------------------------------------
  // Load Data When Page Opens
  // --------------------------------------------------

  useEffect(() => {

    void loadattendance()

    void loadCompanyHolidays()

  }, [])

  // --------------------------------------------------
  // Check In
  // --------------------------------------------------

  const handleCheckIn = async () => {

    if (isCheckInBlocked) return

    try {

      setActionLoading('check-in')

      setError('')

      setActionMessage('')

      await checkIn()

      setActionMessage('Checked in successfully!')

      await loadattendance()

    } catch (err: any) {

      setError(
        err.response?.data?.detail ||
        'Unable to check in.'
      )

    } finally {

      setActionLoading(null)

    }

  }

  // --------------------------------------------------
  // Check Out
  // --------------------------------------------------

  const handleCheckOut = async () => {

    try {

      setActionLoading('check-out')

      setError('')

      setActionMessage('')

      await checkOut()

      setActionMessage('Checked out successfully!')

      await loadattendance()

    } catch (err: any) {

      setError(
        err.response?.data?.detail ||
        'Unable to check out.'
      )

    } finally {

      setActionLoading(null)

    }

  }

  // --------------------------------------------------
  // Format Date
  // --------------------------------------------------

  const formatDate = (date: string) => {

    if (!date) return '--'

    const datePart = date.slice(0, 10)

    const [year, month, day] = datePart.split('-').map(Number)

    if (!year || !month || !day) return '--'

    const parsedDate = new Date(year, month - 1, day)

    if (Number.isNaN(parsedDate.getTime())) return '--'

    return parsedDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

  }

  // --------------------------------------------------
  // Get Time in Minutes
  // --------------------------------------------------

  const getTimeInMinutes = (
    value: string | null
  ): number | null => {

    if (!value) return null

    const timeOnly = value.match(
      /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/
    )

    if (timeOnly) {

      const hours = Number(timeOnly[1])

      const minutes = Number(timeOnly[2])

      if (hours > 23 || minutes > 59) return null

      return hours * 60 + minutes

    }

    const parsedDate = new Date(value)

    if (Number.isNaN(parsedDate.getTime())) {
      return null
    }

    return (
      parsedDate.getHours() * 60 +
      parsedDate.getMinutes()
    )

  }

  // --------------------------------------------------
  // Format Time
  // --------------------------------------------------

  const formatTime = (value: string | null) => {

    if (!value) return '--'

    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(value)) {

      const [hours, minutes] = value.split(':').map(Number)

      if (hours > 23 || minutes > 59) return '--'

      const date = new Date()

      date.setHours(hours, minutes, 0, 0)

      return date.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })

    }

    return formatLocalTime(value)

  }

  // --------------------------------------------------
  // Calculate Working Hours
  // --------------------------------------------------

  const calculateHours = (
    checkInTime: string | null,
    checkOutTime: string | null
  ) => {

    if (!checkInTime || !checkOutTime) return '--'

    const isDateTime =
      checkInTime.includes('T') ||
      checkInTime.includes(' ')

    const isCheckOutDateTime =
      checkOutTime.includes('T') ||
      checkOutTime.includes(' ')

    if (isDateTime && isCheckOutDateTime) {

      const start = new Date(checkInTime).getTime()

      const end = new Date(checkOutTime).getTime()

      if (Number.isNaN(start) || Number.isNaN(end)) {
        return '--'
      }

      const difference = Math.max(0, end - start)

      const totalMinutes = Math.floor(
        difference / (1000 * 60)
      )

      const hours = Math.floor(totalMinutes / 60)

      const minutes = totalMinutes % 60

      return `${hours}h ${minutes}m`

    }

    const start = getTimeInMinutes(checkInTime)

    const end = getTimeInMinutes(checkOutTime)

    if (start === null || end === null) return '--'

    let difference = end - start

    if (difference < 0) {
      difference += 24 * 60
    }

    const hours = Math.floor(difference / 60)

    const minutes = difference % 60

    return `${hours}h ${minutes}m`

  }

  // --------------------------------------------------
  // Today's Attendance Record
  // --------------------------------------------------

  const todayRecord = attendance.find(
    (record) =>
      record.attendance_date.slice(0, 10) === today
  )

  // --------------------------------------------------
  // Filter Attendance
  // --------------------------------------------------

  const filteredattendance = attendance.filter((record) => {

    const recordDate = record.attendance_date.slice(0, 10)

    const matchesMonth =
      !selectedMonth ||
      recordDate.slice(0, 7) === selectedMonth

    const matchesStatus =
      selectedStatus === 'all' ||
      record.status === selectedStatus

    const matchesDate =
      !selectedDate ||
      recordDate === selectedDate

    return matchesMonth && matchesStatus && matchesDate

  })

  // --------------------------------------------------
  // Attendance Summary
  // --------------------------------------------------

  const presentCount = filteredattendance.filter(
    (record) => record.status === 'present'
  ).length

  const halfDayCount = filteredattendance.filter(
    (record) => record.status === 'half_day'
  ).length

  const absentCount = filteredattendance.filter(
    (record) => record.status === 'absent'
  ).length

  // --------------------------------------------------
  // Status Styling
  // --------------------------------------------------

  const getStatusStyle = (status: string) => {

    switch (status) {

      case 'present':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100'

      case 'half_day':
        return 'bg-orange-50 text-orange-700 border-orange-100'

      case 'absent':
        return 'bg-red-50 text-red-700 border-red-100'

      default:
        return 'bg-slate-100 text-slate-600 border-slate-200'

    }

  }

  // --------------------------------------------------
  // Status Label
  // --------------------------------------------------

  const getStatusLabel = (status: string) => {

    switch (status) {

      case 'half_day':
        return 'Half Day'

      default:
        return status.charAt(0).toUpperCase() + status.slice(1)

    }

  }

  // --------------------------------------------------
  // Clear Filters
  // --------------------------------------------------

  const clearFilters = () => {

    setSelectedMonth('')

    setSelectedStatus('all')

    setSelectedDate('')

  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (

    <div className="w-full min-w-0 space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-2xl font-bold text-slate-900">
            My attendance
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Your working days, all accounted for.
          </p>

        </div>

        <button
          onClick={() => {
            void loadattendance()
            void loadCompanyHolidays()
          }}
          disabled={loading || actionLoading !== null || holidayLoading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >

          <RefreshCw
            size={16}
            className={loading || holidayLoading ? 'animate-spin' : ''}
          />

          Refresh

        </button>

      </div>

      {/* ERROR MESSAGE */}

      {error && (

        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>

      )}

      {/* TODAY'S ATTENDANCE */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 px-5 py-5">

          <h2 className="font-semibold text-slate-900">
            Today's attendance
          </h2>

          <p className="mt-1 text-sm text-slate-500">

            {new Date().toLocaleDateString('en-IN', {
              timeZone: 'Asia/Kolkata',
              weekday: 'long',
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}

          </p>

        </div>

        {/* SUCCESS MESSAGE */}

        {actionMessage && (

          <div className="mx-5 mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {actionMessage}
          </div>

        )}

        <div className="flex flex-wrap items-center justify-between gap-6 px-5 py-6">

          {/* TODAY'S DETAILS */}

          <div className="flex flex-wrap gap-10">

            <div>

              <p className="text-sm text-slate-500">
                Current Status
              </p>

              <span
                className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                  todayRecord
                    ? getStatusStyle(todayRecord.status)
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >

                {todayRecord
                  ? getStatusLabel(todayRecord.status)
                  : 'Not Marked'}

              </span>

            </div>

            <div>

              <p className="text-sm text-slate-500">
                Login Time
              </p>

              <p className="mt-2 text-lg font-semibold text-slate-800">

                {todayRecord
                  ? formatTime(todayRecord.check_in)
                  : '--'}

              </p>

            </div>

            <div>

              <p className="text-sm text-slate-500">
                Logoff Time
              </p>

              <p className="mt-2 text-lg font-semibold text-slate-800">

                {todayRecord
                  ? formatTime(todayRecord.check_out)
                  : '--'}

              </p>

            </div>

          </div>

          {/* CHECK IN / CHECK OUT BUTTONS */}

          <div className="flex flex-wrap gap-3">

            <button
              onClick={() => void handleCheckIn()}
              disabled={
                loading ||
                isCheckInBlocked ||
                !!todayRecord?.check_in ||
                !!todayRecord?.check_out ||
                actionLoading !== null
              }
              className="flex items-center gap-2 rounded-lg bg-[#15396B] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#102D55] disabled:cursor-not-allowed disabled:bg-slate-300"
            >

              <LogIn size={17} />

              {actionLoading === 'check-in'
                ? 'Checking In...'
                : 'Check In'}

            </button>

            <button
              onClick={() => void handleCheckOut()}
              disabled={
                loading ||
                !todayRecord?.check_in ||
                !!todayRecord?.check_out ||
                actionLoading !== null
              }
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >

              <LogOut size={17} />

              {actionLoading === 'check-out'
                ? 'Checking Out...'
                : 'Check Out'}

            </button>

          </div>

        </div>

        {/* WEEKEND / HOLIDAY MESSAGE */}

        {checkInMessage && (

          <div className="border-t border-slate-100 px-5 py-3">

            <p className="text-sm font-medium text-orange-600">
              {checkInMessage}
            </p>

          </div>

        )}

      </div>

      {/* ATTENDANCE SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <p className="text-sm text-slate-500">
              Present Days
            </p>

            <div className="rounded-lg bg-emerald-50 p-2.5">

              <CheckCircle2
                size={20}
                className="text-emerald-600"
              />

            </div>

          </div>

          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            {presentCount}
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Selected period
          </p>

        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <p className="text-sm text-slate-500">
              Half Days
            </p>

            <div className="rounded-lg bg-orange-50 p-2.5">

              <Clock
                size={20}
                className="text-orange-600"
              />

            </div>

          </div>

          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            {halfDayCount}
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Selected period
          </p>

        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="flex items-center justify-between">

            <p className="text-sm text-slate-500">
              Absent Days
            </p>

            <div className="rounded-lg bg-red-50 p-2.5">

              <XCircle
                size={20}
                className="text-red-600"
              />

            </div>

          </div>

          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            {absentCount}
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Selected period
          </p>

        </div>

      </div>

      {/* ATTENDANCE HISTORY */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 px-5 py-5">

          <h2 className="font-semibold text-slate-900">
            Attendance History
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            All recorded working days
          </p>

        </div>

        {/* FILTER SECTION */}

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-4">

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">

            <CalendarDays
              size={17}
              className="text-slate-500"
            />

            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full bg-transparent text-sm text-slate-700 outline-none"
            />

          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#15396B]"
          >

            <option value="all">
              All Statuses
            </option>

            <option value="present">
              Present
            </option>

            <option value="half_day">
              Half Day
            </option>

            <option value="absent">
              Absent
            </option>

          </select>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">

            <CalendarDays
              size={17}
              className="text-slate-500"
            />

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm text-slate-700 outline-none"
            />

          </div>

          {(selectedMonth ||
            selectedStatus !== 'all' ||
            selectedDate) && (

            <button
              onClick={clearFilters}
              className="text-sm font-medium text-[#15396B] hover:underline"
            >
              Clear Filters
            </button>

          )}

          <span className="ml-auto text-xs text-slate-500">
            {filteredattendance.length} records
          </span>

        </div>

        {/* ATTENDANCE TABLE */}

        {loading ? (

          <div className="p-12 text-center text-sm text-slate-500">
            Loading attendance records...
          </div>

        ) : filteredattendance.length === 0 ? (

          <div className="p-12 text-center">

            <CalendarDays
              size={36}
              className="mx-auto mb-3 text-slate-300"
            />

            <h3 className="font-semibold text-slate-700">
              No attendance records found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your selected filters.
            </p>

          </div>

        ) : (

          <div className="w-full overflow-x-auto">

            <table className="w-full min-w-[750px] text-left text-sm">

              <thead className="bg-slate-50 text-slate-500">

                <tr>

                  <th className="px-5 py-4 font-medium">
                    Date
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Login Time
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Logoff Time
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Hours
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Status
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredattendance.map((record) => (

                  <tr
                    key={record.attendance_id}
                    className="transition hover:bg-slate-50"
                  >

                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                      {formatDate(record.attendance_date)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatTime(record.check_in)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatTime(record.check_out)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {calculateHours(
                        record.check_in,
                        record.check_out
                      )}
                    </td>

                    <td className="px-5 py-4">

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(record.status)}`}
                      >

                        <span className="h-1.5 w-1.5 rounded-full bg-current" />

                        {getStatusLabel(record.status)}

                      </span>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* TABLE FOOTER */}

        {!loading && (

          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">

            Showing {filteredattendance.length} of {attendance.length} records

          </div>

        )}

      </div>

    </div>

  )

}

export default Employeeattendance