
// import { Fragment, useEffect, useState } from 'react'
// import {
//   CalendarDays,
//   Search,
//   Plus,
//   ChevronDown,
//   ChevronRight,
//   XCircle,
// } from 'lucide-react'

// import { useAuth } from '../../hooks/useAuth'

// import {
//   getEmployeeLeaveRequests,
//   getEmployeeWFHRequests,
//   getEmployeeCompOffRequests,
//   cancelLeaveRequest,
//   getAllLeaveTypes,
//   type LeaveRequest,
//   type WFHRequest,
//   type CompOffRequest,
//   type LeaveType,
// } from '../../services/leaveService'

// type RequestCategory = 'all' | 'leave' | 'wfh' | 'comp_off'

// type DisplayRequest = {
//   uniqueId: string
//   requestId: number
//   category: Exclude<RequestCategory, 'all'>
//   typeName: string
//   reason: string | null
//   comments: string | null
//   status: string
//   startDate: string
//   endDate: string
//   totalDays: number | null
//   paidDays?: number
//   lopDays?: number
//   workedDate?: string
//   requestedDate?: string
//   canCancel: boolean
// }

// export default function EmployeeLeaveRequests() {
//   const { user } = useAuth()

//   const [requests, setRequests] = useState<DisplayRequest[]>([])
//   const [, setLeaveTypes] = useState<LeaveType[]>([])

//   const [loading, setLoading] = useState(true)
//   const [error, setError] = useState('')
//   const [success, setSuccess] = useState('')

//   const [filter, setFilter] = useState('all')
//   const [categoryFilter, setCategoryFilter] =
//     useState<RequestCategory>('all')

//   const [search, setSearch] = useState('')
//   const [cancellingId, setCancellingId] = useState<number | null>(null)
//   const [expandedId, setExpandedId] = useState<string | null>(null)

//   // Load Leave, WFH and Comp Off requests separately.
//   const loadRequests = async () => {
//     if (!user?.employee_id) {
//       setLoading(false)
//       return
//     }

//     try {
//       setLoading(true)
//       setError('')

//       const [
//         leaveData,
//         wfhData,
//         compOffData,
//         typeData,
//       ] = await Promise.all([
//         getEmployeeLeaveRequests(user.employee_id),
//         getEmployeeWFHRequests(user.employee_id),
//         getEmployeeCompOffRequests(user.employee_id),
//         getAllLeaveTypes(),
//       ])

//       setLeaveTypes(typeData)

//       // Convert regular Leave requests into a common display format.
//       const leaveRequests: DisplayRequest[] = leaveData.map(
//         (request: LeaveRequest) => {
//           const leaveName =
//             typeData.find(
//               (type: LeaveType) =>
//                 type.leave_type_id === request.leave_type_id
//             )?.leave_name || 'Leave'

//           return {
//             uniqueId: `leave-${request.leave_request_id}`,
//             requestId: request.leave_request_id,
//             category: 'leave',
//             typeName: leaveName,
//             reason: request.reason,
//             comments: request.comments,
//             status: request.status,
//             startDate: request.start_date,
//             endDate: request.end_date,
//             totalDays: Number(request.total_days),
//             paidDays: Number(request.paid_days ?? 0),
//             lopDays: Number(request.lop_days ?? 0),
//             canCancel: true,
//           }
//         }
//       )

//       // Convert WFH requests into the common display format.
//       const wfhRequests: DisplayRequest[] = wfhData.map(
//         (request: WFHRequest) => ({
//           uniqueId: `wfh-${request.wfh_request_id}`,
//           requestId: request.wfh_request_id,
//           category: 'wfh',
//           typeName: 'Work From Home',
//           reason: request.reason,
//           comments: request.comments,
//           status: request.status,
//           startDate: request.start_date,
//           endDate: request.end_date,
//           totalDays: null,
//           canCancel: false,
//         })
//       )

//       // Each Comp Off worked date is displayed as an individual request.
//       const compOffRequests: DisplayRequest[] = compOffData.map(
//         (request: CompOffRequest) => ({
//           uniqueId: `comp-off-${request.comp_off_request_id}`,
//           requestId: request.comp_off_request_id,
//           category: 'comp_off',
//           typeName: 'Comp Off',
//           reason: request.reason,
//           comments: request.comments,
//           status: request.status,
//           startDate: request.worked_date,
//           endDate: request.worked_date,
//           totalDays: Number(request.requested_days),
//           workedDate: request.worked_date,
//           requestedDate: request.requested_date,
//           canCancel: false,
//         })
//       )

//       // Combine all three categories.
//       const allRequests = [
//         ...leaveRequests,
//         ...wfhRequests,
//         ...compOffRequests,
//       ]

//       // Sort newest requests first.
//       allRequests.sort(
//         (a, b) =>
//           new Date(b.startDate).getTime() -
//           new Date(a.startDate).getTime()
//       )

//       setRequests(allRequests)
//     } catch (err: any) {
//       setError(
//         err.response?.data?.detail || 'Unable to load requests.'
//       )
//     } finally {
//       setLoading(false)
//     }
//   }

//   useEffect(() => {
//     void loadRequests()
//   }, [user?.employee_id])

//   // Cancel only regular Leave requests.
//   const handleCancel = async (requestId: number) => {
//     const confirmed = window.confirm(
//       'Are you sure you want to cancel this request?'
//     )

//     if (!confirmed) return

//     try {
//       setCancellingId(requestId)
//       setError('')
//       setSuccess('')

//       await cancelLeaveRequest(requestId)

//       setSuccess('Leave request cancelled successfully.')
//       setExpandedId(null)

//       await loadRequests()
//     } catch (err: any) {
//       setError(
//         err.response?.data?.detail || 'Unable to cancel request.'
//       )
//     } finally {
//       setCancellingId(null)
//     }
//   }

//   const getCategoryLabel = (category: RequestCategory) => {
//     switch (category) {
//       case 'wfh':
//         return 'Work From Home'
//       case 'comp_off':
//         return 'Comp Off'
//       case 'leave':
//         return 'Leave'
//       default:
//         return 'All Requests'
//     }
//   }

//   const getStatusStyle = (status: string) => {
//     switch (status.toLowerCase()) {
//       case 'approved':
//         return 'bg-green-50 text-green-700'
//       case 'rejected':
//         return 'bg-red-50 text-red-700'
//       case 'cancelled':
//         return 'bg-slate-100 text-slate-600'
//       default:
//         return 'bg-amber-50 text-amber-700'
//     }
//   }

//   const getCategoryStyle = (category: RequestCategory) => {
//     switch (category) {
//       case 'wfh':
//         return 'bg-blue-50 text-blue-700'
//       case 'comp_off':
//         return 'bg-purple-50 text-purple-700'
//       default:
//         return 'bg-indigo-50 text-indigo-700'
//     }
//   }

//   const formatDate = (date: string) =>
//     new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
//       'en-IN',
//       {
//         day: '2-digit',
//         month: 'short',
//         year: 'numeric',
//       }
//     )

//   // Apply category, status and search filters.
//   const filteredRequests = requests.filter((request) => {
//     const matchesStatus =
//       filter === 'all' ||
//       request.status.toLowerCase() === filter

//     const matchesCategory =
//       categoryFilter === 'all' ||
//       request.category === categoryFilter

//     const searchText = [
//       request.typeName,
//       getCategoryLabel(request.category),
//       request.reason || '',
//       request.status,
//       String(request.requestId),
//       request.workedDate || '',
//     ]
//       .join(' ')
//       .toLowerCase()

//     const matchesSearch = searchText.includes(
//       search.toLowerCase().trim()
//     )

//     return matchesStatus && matchesCategory && matchesSearch
//   })

//   return (
//     <div className="w-full min-w-0 space-y-7">

//       {/* Page Heading */}
//       <div className="flex flex-wrap items-center justify-between gap-4">
//         <div>
//           <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">
//             My Requests
//           </h1>

//           <p className="mt-1.5 text-[15px] text-slate-500">
//             View and track your Leave, Work From Home and Comp Off requests.
//           </p>
//         </div>

//         <a
//           href="/employee/apply-leave"
//           className="inline-flex items-center gap-2 rounded-lg bg-[#173B70] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#102F5B]"
//         >
//           <Plus size={18} />
//           Apply Leave
//         </a>
//       </div>

//       {/* Messages */}
//       {error && (
//         <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
//           {error}
//         </div>
//       )}

//       {success && (
//         <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
//           {success}
//         </div>
//       )}

//       {/* Request History */}
//       <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

//         {/* Section Header */}
//         <div className="border-b border-slate-200 px-6 py-5">
//           <h2 className="text-lg font-semibold text-slate-900">
//             Request History
//           </h2>

//           <p className="mt-1 text-sm text-slate-500">
//             Your requests and their current status
//           </p>
//         </div>

//         {/* Search and Filters */}
//         <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5">
//           <div className="flex flex-1 flex-wrap items-center gap-3">

//             {/* Search */}
//             <div className="relative w-full max-w-md">
//               <Search
//                 size={18}
//                 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
//               />

//               <input
//                 type="text"
//                 value={search}
//                 onChange={(e) => setSearch(e.target.value)}
//                 placeholder="Search requests..."
//                 className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
//               />
//             </div>

//             {/* Category Filter */}
//             <div className="relative">
//               <select
//                 value={categoryFilter}
//                 onChange={(e) =>
//                   setCategoryFilter(e.target.value as RequestCategory)
//                 }
//                 className="h-11 min-w-44 appearance-none rounded-lg border border-slate-200 bg-white px-4 pr-10 text-sm text-slate-700 outline-none focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
//               >
//                 <option value="all">All Requests</option>
//                 <option value="leave">Leave</option>
//                 <option value="wfh">Work From Home</option>
//                 <option value="comp_off">Comp Off</option>
//               </select>

//               <ChevronDown
//                 size={16}
//                 className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
//               />
//             </div>

//             {/* Status Filter */}
//             <div className="relative">
//               <select
//                 value={filter}
//                 onChange={(e) => setFilter(e.target.value)}
//                 className="h-11 min-w-40 appearance-none rounded-lg border border-slate-200 bg-white px-4 pr-10 text-sm text-slate-700 outline-none focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
//               >
//                 <option value="all">All Statuses</option>
//                 <option value="pending">Pending</option>
//                 <option value="approved">Approved</option>
//                 <option value="rejected">Rejected</option>
//                 <option value="cancelled">Cancelled</option>
//               </select>

//               <ChevronDown
//                 size={16}
//                 className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
//               />
//             </div>
//           </div>

//           <p className="text-sm text-slate-500">
//             {filteredRequests.length} requests
//           </p>
//         </div>

//         {/* Table */}
//         {loading ? (
//           <div className="flex min-h-60 items-center justify-center">
//             <p className="text-sm text-slate-500">
//               Loading requests...
//             </p>
//           </div>
//         ) : filteredRequests.length === 0 ? (
//           <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
//             <CalendarDays size={38} className="mb-3 text-slate-400" />

//             <h3 className="font-semibold text-slate-700">
//               No requests found
//             </h3>

//             <p className="mt-1 text-sm text-slate-500">
//               Try changing your category, search or status filter.
//             </p>
//           </div>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[950px] border-collapse text-left">
//               <thead>
//                 <tr className="border-b border-slate-200 bg-slate-50">
//                   <th className="px-5 py-4 text-xs font-semibold text-slate-500">
//                     Request Type
//                   </th>

//                   <th className="px-5 py-4 text-xs font-semibold text-slate-500">
//                     Reason
//                   </th>

//                   <th className="px-5 py-4 text-xs font-semibold text-slate-500">
//                     Request Period
//                   </th>

//                   <th className="px-5 py-4 text-xs font-semibold text-slate-500">
//                     Status
//                   </th>

//                   <th className="px-5 py-4 text-right text-xs font-semibold text-slate-500">
//                     Actions
//                   </th>
//                 </tr>
//               </thead>

//               <tbody className="divide-y divide-slate-100">
//                 {filteredRequests.map((request) => {
//                   const isExpanded =
//                     expandedId === request.uniqueId

//                   const isApproved =
//                     request.status.toLowerCase() === 'approved'

//                   return (
//                     <Fragment key={request.uniqueId}>
//                       <tr className="transition hover:bg-slate-50/70">

//                         {/* Request Type */}
//                         <td className="px-5 py-4">
//                           <span
//                             className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${getCategoryStyle(request.category)}`}
//                           >
//                             {getCategoryLabel(request.category)}
//                           </span>

//                           <p className="mt-2 text-sm font-medium text-slate-800">
//                             {request.typeName}
//                           </p>

//                           <p className="mt-1 text-xs text-slate-500">
//                             {request.totalDays !== null
//                               ? `${request.totalDays} days`
//                               : '—'}
//                           </p>
//                         </td>

//                         {/* Reason */}
//                         <td className="max-w-xs px-5 py-4">
//                           <p className="text-sm text-slate-700">
//                             {request.reason || '—'}
//                           </p>

//                           {request.comments && (
//                             <p className="mt-1 truncate text-xs text-slate-500">
//                               Comment: {request.comments}
//                             </p>
//                           )}
//                         </td>

//                         {/* Request Period */}
//                         <td className="px-5 py-4">
//                           {request.category === 'comp_off' ? (
//                             <>
//                               <p className="text-xs text-slate-500">
//                                 Worked date
//                               </p>

//                               <p className="mt-1 text-sm text-slate-700">
//                                 {formatDate(request.workedDate!)}
//                               </p>

//                               <p className="mt-2 text-xs text-slate-500">
//                                 Requested date
//                               </p>

//                               <p className="mt-1 text-sm text-slate-700">
//                                 {formatDate(request.requestedDate!)}
//                               </p>
//                             </>
//                           ) : (
//                             <>
//                               <p className="text-sm text-slate-700">
//                                 {formatDate(request.startDate)}
//                               </p>

//                               <p className="mt-1 text-xs text-slate-500">
//                                 To {formatDate(request.endDate)}
//                               </p>
//                             </>
//                           )}
//                         </td>

//                         {/* Status */}
//                         <td className="px-5 py-4">
//                           <span
//                             className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${getStatusStyle(request.status)}`}
//                           >
//                             <span className="h-1.5 w-1.5 rounded-full bg-current" />
//                             {request.status}
//                           </span>
//                         </td>

//                         {/* Actions */}
//                         <td className="px-5 py-4 text-right">
//                           <button
//                             onClick={() =>
//                               setExpandedId(
//                                 isExpanded ? null : request.uniqueId
//                               )
//                             }
//                             className="inline-flex items-center gap-1 text-sm font-medium text-[#173B70] transition hover:underline"
//                           >
//                             Details

//                             <ChevronRight
//                               size={15}
//                               className={`transition-transform ${
//                                 isExpanded ? 'rotate-90' : ''
//                               }`}
//                             />
//                           </button>
//                         </td>
//                       </tr>

//                       {/* Expanded Details */}
//                       {isExpanded && (
//                         <tr>
//                           <td
//                             colSpan={5}
//                             className="bg-slate-50 px-6 py-5"
//                           >
//                             <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

//                               <div>
//                                 <p className="text-xs font-semibold text-slate-500">
//                                   Request ID
//                                 </p>

//                                 <p className="mt-1 text-sm text-slate-800">
//                                   #{request.requestId}
//                                 </p>
//                               </div>

//                               <div>
//                                 <p className="text-xs font-semibold text-slate-500">
//                                   Request Category
//                                 </p>

//                                 <p className="mt-1 text-sm text-slate-800">
//                                   {getCategoryLabel(request.category)}
//                                 </p>
//                               </div>

//                               <div>
//                                 <p className="text-xs font-semibold text-slate-500">
//                                   Total Days
//                                 </p>

//                                 <p className="mt-1 text-sm text-slate-800">
//                                   {request.totalDays !== null
//                                     ? `${request.totalDays} days`
//                                     : 'Not provided'}
//                                 </p>
//                               </div>

//                               {/* Comp Off Details */}
//                               {request.category === 'comp_off' && (
//                                 <>
//                                   <div>
//                                     <p className="text-xs font-semibold text-slate-500">
//                                       Worked Date
//                                     </p>

//                                     <p className="mt-1 text-sm text-slate-800">
//                                       {formatDate(request.workedDate!)}
//                                     </p>
//                                   </div>

//                                   <div>
//                                     <p className="text-xs font-semibold text-slate-500">
//                                       Requested Date
//                                     </p>

//                                     <p className="mt-1 text-sm text-slate-800">
//                                       {formatDate(request.requestedDate!)}
//                                     </p>
//                                   </div>
//                                 </>
//                               )}

//                               {/* Paid Days and LOP for regular Leave */}
//                               {request.category === 'leave' && isApproved && (
//                                 <>
//                                   <div>
//                                     <p className="text-xs font-semibold text-slate-500">
//                                       Paid Leave Days
//                                     </p>

//                                     <p className="mt-1 text-sm font-semibold text-green-700">
//                                       {Number(request.paidDays ?? 0).toFixed(2)} days
//                                     </p>
//                                   </div>

//                                   <div>
//                                     <p className="text-xs font-semibold text-slate-500">
//                                       LOP Days
//                                     </p>

//                                     <p className="mt-1 text-sm font-semibold text-red-600">
//                                       {Number(request.lopDays ?? 0).toFixed(2)} days
//                                     </p>
//                                   </div>
//                                 </>
//                               )}

//                               {request.category === 'leave' && !isApproved && (
//                                 <div>
//                                   <p className="text-xs font-semibold text-slate-500">
//                                     Paid Days / LOP
//                                   </p>

//                                   <p className="mt-1 text-sm text-slate-500">
//                                     Calculated after approval
//                                   </p>
//                                 </div>
//                               )}

//                               {request.reason && (
//                                 <div className="sm:col-span-3">
//                                   <p className="text-xs font-semibold text-slate-500">
//                                     Reason
//                                   </p>

//                                   <p className="mt-1 text-sm text-slate-700">
//                                     {request.reason}
//                                   </p>
//                                 </div>
//                               )}

//                               {request.comments && (
//                                 <div className="sm:col-span-3">
//                                   <p className="text-xs font-semibold text-slate-500">
//                                     Manager / HR Comments
//                                   </p>

//                                   <p className="mt-1 text-sm text-slate-700">
//                                     {request.comments}
//                                   </p>
//                                 </div>
//                               )}
//                             </div>

//                             {/* Cancel Pending Leave Only */}
//                             {request.canCancel &&
//                               request.status.toLowerCase() === 'pending' && (
//                                 <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
//                                   <button
//                                     onClick={() =>
//                                       void handleCancel(request.requestId)
//                                     }
//                                     disabled={
//                                       cancellingId === request.requestId
//                                     }
//                                     className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
//                                   >
//                                     <XCircle size={16} />

//                                     {cancellingId === request.requestId
//                                       ? 'Cancelling...'
//                                       : 'Cancel Request'}
//                                   </button>
//                                 </div>
//                               )}
//                           </td>
//                         </tr>
//                       )}
//                     </Fragment>
//                   )
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}

//         {/* Footer */}
//         {!loading && requests.length > 0 && (
//           <div className="border-t border-slate-200 bg-white px-6 py-4">
//             <p className="text-xs text-slate-500">
//               Only approved regular Leave requests are deducted from the
//               regular leave balance. Pending, rejected and cancelled
//               requests do not affect it.
//             </p>
//           </div>
//         )}
//       </section>
//     </div>
//   )
// }


import { Fragment, useEffect, useState } from 'react'
import {
  CalendarDays,
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  XCircle,
  RefreshCw,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  getEmployeeLeaveRequests,
  getEmployeeWFHRequests,
  getEmployeeCompOffRequests,
  cancelLeaveRequest,
  getAllLeaveTypes,
  type LeaveRequest,
  type WFHRequest,
  type CompOffRequest,
  type LeaveType,
} from '../../services/leaveService'

type RequestCategory = 'all' | 'leave' | 'wfh' | 'comp_off'

type DisplayRequest = {
  uniqueId: string
  requestId: number
  category: Exclude<RequestCategory, 'all'>
  typeName: string
  reason: string | null
  comments: string | null
  managerComments: string | null
  hrComments: string | null
  status: string
  startDate: string
  endDate: string
  totalDays: number | null
  paidDays?: number
  lopDays?: number
  workedDate?: string
  requestedDate?: string
  canCancel: boolean
}

export default function EmployeeLeaveRequests() {
  const { user } = useAuth()

  const [requests, setRequests] = useState<DisplayRequest[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [filter, setFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] =
    useState<RequestCategory>('all')

  const [search, setSearch] = useState('')
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Load Leave, WFH, Comp Off and Leave Types independently.
  const loadRequests = async () => {
    if (!user?.employee_id) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const results = await Promise.allSettled([
        getEmployeeLeaveRequests(user.employee_id),
        getEmployeeWFHRequests(user.employee_id),
        getEmployeeCompOffRequests(user.employee_id),
        getAllLeaveTypes(),
      ])

      const failures: string[] = []

      const leaveResult = results[0]
      const wfhResult = results[1]
      const compOffResult = results[2]
      const typeResult = results[3]

      const leaveData =
        leaveResult.status === 'fulfilled'
          ? leaveResult.value
          : (failures.push('Leave'), [])

      const wfhData =
        wfhResult.status === 'fulfilled'
          ? wfhResult.value
          : (failures.push('Work From Home'), [])

      const compOffData =
        compOffResult.status === 'fulfilled'
          ? compOffResult.value
          : (failures.push('Comp Off'), [])

      const typeData: LeaveType[] =
        typeResult.status === 'fulfilled'
          ? typeResult.value
          : (failures.push('Leave Types'), [])

      // Convert regular Leave requests.
      const leaveRequests: DisplayRequest[] = leaveData.map(
        (request: LeaveRequest) => {
          const leaveName =
            typeData.find(
              (type: LeaveType) =>
                type.leave_type_id === request.leave_type_id
            )?.leave_name || 'Leave'

          return {
            uniqueId: `leave-${request.leave_request_id}`,
            requestId: request.leave_request_id,
            category: 'leave',
            typeName: leaveName,
            reason: request.reason,
            comments: request.comments,
            managerComments: request.manager_comments ?? null,
            hrComments: request.hr_comments ?? null,
            status: request.status,
            startDate: request.start_date,
            endDate: request.end_date,
            totalDays: Number(request.total_days),
            paidDays: Number(request.paid_days ?? 0),
            lopDays: Number(request.lop_days ?? 0),
            canCancel: request.status.toLowerCase() === 'pending',
          }
        }
      )

      // Convert WFH requests.
      const wfhRequests: DisplayRequest[] = wfhData.map(
        (request: WFHRequest) => ({
          uniqueId: `wfh-${request.wfh_request_id}`,
          requestId: request.wfh_request_id,
          category: 'wfh',
          typeName: 'Work From Home',
          reason: request.reason,
          comments: request.comments,
          managerComments: null,
          hrComments: null,
          status: request.status,
          startDate: request.start_date,
          endDate: request.end_date,
          totalDays: null,
          canCancel: false,
        })
      )

      // Convert Comp Off requests.
      const compOffRequests: DisplayRequest[] = compOffData.map(
        (request: CompOffRequest) => ({
          uniqueId: `comp-off-${request.comp_off_request_id}`,
          requestId: request.comp_off_request_id,
          category: 'comp_off',
          typeName: 'Comp Off',
          reason: request.reason,
          comments: request.comments,
          managerComments: null,
          hrComments: null,
          status: request.status,
          startDate: request.worked_date,
          endDate: request.worked_date,
          totalDays: Number(request.requested_days),
          workedDate: request.worked_date,
          requestedDate: request.requested_date,
          canCancel: false,
        })
      )

      // Combine all requests.
      const allRequests = [
        ...leaveRequests,
        ...wfhRequests,
        ...compOffRequests,
      ]

      // Sort newest dates first.
      allRequests.sort(
        (a, b) =>
          new Date(b.startDate).getTime() -
          new Date(a.startDate).getTime()
      )

      setRequests(allRequests)

      if (failures.length > 0) {
        setError(
          `Unable to load ${failures.join(', ')}. Other available requests are displayed.`
        )
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to load requests.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [user?.employee_id])

  // Refresh requests.
  const handleRefresh = async () => {
    setSuccess('')
    await loadRequests()
  }

  // Cancel only pending regular Leave requests.
  const handleCancel = async (requestId: number) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this request?'
    )

    if (!confirmed) return

    try {
      setCancellingId(requestId)
      setError('')
      setSuccess('')

      await cancelLeaveRequest(requestId)

      setExpandedId(null)

      await loadRequests()

      setSuccess('Leave request cancelled successfully.')
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to cancel request.'
      )
    } finally {
      setCancellingId(null)
    }
  }

  const getCategoryLabel = (category: RequestCategory) => {
    switch (category) {
      case 'wfh':
        return 'Work From Home'
      case 'comp_off':
        return 'Comp Off'
      case 'leave':
        return 'Leave'
      default:
        return 'All Requests'
    }
  }

  const getStatusLabel = (status: string) => {
    if (status.toLowerCase().includes('expired')) {
      return 'Expired – Not Reviewed'
    }

    return status
  }

  const getStatusStyle = (status: string) => {
    const normalizedStatus = status.toLowerCase()

    if (normalizedStatus === 'approved') {
      return 'bg-green-50 text-green-700'
    }

    if (normalizedStatus === 'rejected') {
      return 'bg-red-50 text-red-700'
    }

    if (normalizedStatus === 'cancelled') {
      return 'bg-slate-100 text-slate-600'
    }

    if (normalizedStatus.includes('expired')) {
      return 'bg-orange-50 text-orange-700'
    }

    return 'bg-amber-50 text-amber-700'
  }

  const getCategoryStyle = (category: RequestCategory) => {
    switch (category) {
      case 'wfh':
        return 'bg-blue-50 text-blue-700'
      case 'comp_off':
        return 'bg-purple-50 text-purple-700'
      default:
        return 'bg-indigo-50 text-indigo-700'
    }
  }

  const formatDate = (date: string) =>
    new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    )

  // Apply category, status and search filters.
  const filteredRequests = requests.filter((request) => {
    const matchesStatus =
      filter === 'all' ||
      (filter === 'expired'
        ? request.status.toLowerCase().includes('expired')
        : request.status.toLowerCase() === filter)

    const matchesCategory =
      categoryFilter === 'all' ||
      request.category === categoryFilter

    const searchText = [
      request.typeName,
      getCategoryLabel(request.category),
      request.reason || '',
      request.comments || '',
      request.managerComments || '',
      request.hrComments || '',
      request.status,
      String(request.requestId),
      request.workedDate || '',
      request.requestedDate || '',
    ]
      .join(' ')
      .toLowerCase()

    const matchesSearch = searchText.includes(
      search.toLowerCase().trim()
    )

    return matchesStatus && matchesCategory && matchesSearch
  })

  return (
    <div className="w-full min-w-0 space-y-7">

      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">
            My Requests
          </h1>

          <p className="mt-1.5 text-[15px] text-slate-500">
            View and track your Leave, Work From Home and Comp Off requests.
          </p>
        </div>

        <a
          href="/employee/apply-leave"
          className="inline-flex items-center gap-2 rounded-lg bg-[#173B70] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#102F5B]"
        >
          <Plus size={18} />
          Apply Leave
        </a>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Request History */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        {/* Section Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Request History
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your requests and their current status
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="flex flex-1 flex-wrap items-center gap-3">

            {/* Search */}
            <div className="relative w-full max-w-md">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search requests..."
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Category Filter */}
            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as RequestCategory)
                }
                className="h-11 min-w-44 appearance-none rounded-lg border border-slate-200 bg-white px-4 pr-10 text-sm text-slate-700 outline-none focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
              >
                <option value="all">All Requests</option>
                <option value="leave">Leave</option>
                <option value="wfh">Work From Home</option>
                <option value="comp_off">Comp Off</option>
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="h-11 min-w-40 appearance-none rounded-lg border border-slate-200 bg-white px-4 pr-10 text-sm text-slate-700 outline-none focus:border-[#173B70] focus:ring-2 focus:ring-blue-100"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
                <option value="expired">Expired</option>
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
            </div>
          </div>

          <p className="text-sm text-slate-500">
            {filteredRequests.length} requests
          </p>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex min-h-60 items-center justify-center">
            <p className="text-sm text-slate-500">
              Loading requests...
            </p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <CalendarDays size={38} className="mb-3 text-slate-400" />

            <h3 className="font-semibold text-slate-700">
              No requests found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your category, search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Request Type
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Reason
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Request Period
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold text-slate-500">
                    Status
                  </th>

                  <th className="px-5 py-4 text-right text-xs font-semibold text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((request) => {
                  const isExpanded =
                    expandedId === request.uniqueId

                  const isApproved =
                    request.status.toLowerCase() === 'approved'

                  // Avoid showing the same comment twice.
                  const showLegacyComment =
                    request.comments &&
                    request.comments !== request.managerComments &&
                    request.comments !== request.hrComments

                  return (
                    <Fragment key={request.uniqueId}>
                      <tr className="transition hover:bg-slate-50/70">

                        {/* Request Type */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${getCategoryStyle(request.category)}`}
                          >
                            {getCategoryLabel(request.category)}
                          </span>

                          <p className="mt-2 text-sm font-medium text-slate-800">
                            {request.typeName}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {request.totalDays !== null
                              ? `${request.totalDays} days`
                              : '—'}
                          </p>
                        </td>

                        {/* Reason */}
                        <td className="max-w-xs px-5 py-4">
                          <p className="text-sm text-slate-700">
                            {request.reason || '—'}
                          </p>

                          {(request.managerComments ||
                            request.hrComments ||
                            showLegacyComment) && (
                            <p className="mt-1 truncate text-xs text-slate-500">
                              Comment:{' '}
                              {request.hrComments ||
                                request.managerComments ||
                                request.comments}
                            </p>
                          )}
                        </td>

                        {/* Request Period */}
                        <td className="px-5 py-4">
                          {request.category === 'comp_off' ? (
                            <>
                              <p className="text-xs text-slate-500">
                                Worked date
                              </p>

                              <p className="mt-1 text-sm text-slate-700">
                                {request.workedDate
                                  ? formatDate(request.workedDate)
                                  : '—'}
                              </p>

                              <p className="mt-2 text-xs text-slate-500">
                                Requested date
                              </p>

                              <p className="mt-1 text-sm text-slate-700">
                                {request.requestedDate
                                  ? formatDate(request.requestedDate)
                                  : '—'}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-slate-700">
                                {formatDate(request.startDate)}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                To {formatDate(request.endDate)}
                              </p>
                            </>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${getStatusStyle(request.status)}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {getStatusLabel(request.status)}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() =>
                              setExpandedId(
                                isExpanded ? null : request.uniqueId
                              )
                            }
                            className="inline-flex items-center gap-1 text-sm font-medium text-[#173B70] transition hover:underline"
                          >
                            Details

                            <ChevronRight
                              size={15}
                              className={`transition-transform ${
                                isExpanded ? 'rotate-90' : ''
                              }`}
                            />
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Details */}
                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={5}
                            className="bg-slate-50 px-6 py-5"
                          >
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

                              <div>
                                <p className="text-xs font-semibold text-slate-500">
                                  Request ID
                                </p>

                                <p className="mt-1 text-sm text-slate-800">
                                  #{request.requestId}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-semibold text-slate-500">
                                  Request Category
                                </p>

                                <p className="mt-1 text-sm text-slate-800">
                                  {getCategoryLabel(request.category)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-semibold text-slate-500">
                                  Total Days
                                </p>

                                <p className="mt-1 text-sm text-slate-800">
                                  {request.totalDays !== null
                                    ? `${request.totalDays} days`
                                    : 'Not provided'}
                                </p>
                              </div>

                              {/* Comp Off Details */}
                              {request.category === 'comp_off' && (
                                <>
                                  <div>
                                    <p className="text-xs font-semibold text-slate-500">
                                      Worked Date
                                    </p>

                                    <p className="mt-1 text-sm text-slate-800">
                                      {request.workedDate
                                        ? formatDate(request.workedDate)
                                        : '—'}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs font-semibold text-slate-500">
                                      Requested Date
                                    </p>

                                    <p className="mt-1 text-sm text-slate-800">
                                      {request.requestedDate
                                        ? formatDate(request.requestedDate)
                                        : '—'}
                                    </p>
                                  </div>
                                </>
                              )}

                              {/* Paid Days and LOP */}
                              {request.category === 'leave' && isApproved && (
                                <>
                                  <div>
                                    <p className="text-xs font-semibold text-slate-500">
                                      Paid Leave Days
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-green-700">
                                      {Number(request.paidDays ?? 0).toFixed(2)} days
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-xs font-semibold text-slate-500">
                                      LOP Days
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-red-600">
                                      {Number(request.lopDays ?? 0).toFixed(2)} days
                                    </p>
                                  </div>
                                </>
                              )}

                              {request.category === 'leave' && !isApproved && (
                                <div>
                                  <p className="text-xs font-semibold text-slate-500">
                                    Paid Days / LOP
                                  </p>

                                  <p className="mt-1 text-sm text-slate-500">
                                    Calculated after approval
                                  </p>
                                </div>
                              )}

                              {request.reason && (
                                <div className="sm:col-span-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    Reason
                                  </p>

                                  <p className="mt-1 text-sm text-slate-700">
                                    {request.reason}
                                  </p>
                                </div>
                              )}

                              {/* Manager Comments */}
                              {request.managerComments && (
                                <div className="sm:col-span-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    Manager Comments
                                  </p>

                                  <p className="mt-1 text-sm text-slate-700">
                                    {request.managerComments}
                                  </p>
                                </div>
                              )}

                              {/* HR Comments */}
                              {request.hrComments && (
                                <div className="sm:col-span-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    HR Comments
                                  </p>

                                  <p className="mt-1 text-sm text-slate-700">
                                    {request.hrComments}
                                  </p>
                                </div>
                              )}

                              {/* Legacy or general comments */}
                              {showLegacyComment && (
                                <div className="sm:col-span-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    Comments
                                  </p>

                                  <p className="mt-1 text-sm text-slate-700">
                                    {request.comments}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Cancel Pending Leave Only */}
                            {request.canCancel &&
                              request.status.toLowerCase() === 'pending' && (
                                <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
                                  <button
                                    onClick={() =>
                                      void handleCancel(request.requestId)
                                    }
                                    disabled={
                                      cancellingId === request.requestId
                                    }
                                    className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                  >
                                    <XCircle size={16} />

                                    {cancellingId === request.requestId
                                      ? 'Cancelling...'
                                      : 'Cancel Request'}
                                  </button>
                                </div>
                              )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {!loading && requests.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-6 py-4">
            <p className="text-xs text-slate-500">
              Only approved regular Leave requests are deducted from the
              regular leave balance. Pending, rejected, cancelled and
              expired requests do not affect it.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}