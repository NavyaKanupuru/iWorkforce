
// import { useEffect, useMemo, useState } from 'react'
// import {
//   CalendarDays,
//   CheckCircle,
//   Clock,
//   XCircle,
//   RefreshCw,
//   Check,
//   X,
// } from 'lucide-react'

// import {
//   getAllCompOffRequests,
//   reviewCompOffRequest,
//   type CompOffRequest,
// } from '../../services/compOffService'

// import { getAllEmployees, type Employee } from '../../services/employeeService'

// type FilterStatus = 'all' | 'pending' | 'approved' | 'rejected'

// const CompOff = () => {
//   const [requests, setRequests] = useState<CompOffRequest[]>([])
//   const [employees, setEmployees] = useState<Employee[]>([])
//   const [activeFilter, setActiveFilter] = useState<FilterStatus>('all')
//   const [comments, setComments] = useState<Record<number, string>>({})
//   const [loading, setLoading] = useState(true)
//   const [processingId, setProcessingId] = useState<number | null>(null)
//   const [error, setError] = useState('')
//   const [success, setSuccess] = useState('')

//   const loadData = async () => {
//     try {
//       setLoading(true)
//       setError('')

//       const [requestData, employeeData] = await Promise.all([
//         getAllCompOffRequests(),
//         getAllEmployees(),
//       ])

//       setRequests(requestData)
//       setEmployees(employeeData)
//     } catch (err: any) {
//       setError(err.response?.data?.detail || 'Unable to load Comp Off requests.')
//     } finally {
//       setLoading(false)
//     }
//   }

//   useEffect(() => {
//     loadData()
//   }, [])

//   const employeeMap = useMemo(() => {
//     return new Map(
//       employees.map((employee) => [
//         employee.employee_id,
//         employee,
//       ])
//     )
//   }, [employees])

//   const counts = {
//     total: requests.length,
//     pending: requests.filter((r) => r.status === 'pending').length,
//     approved: requests.filter((r) => r.status === 'approved').length,
//     rejected: requests.filter((r) => r.status === 'rejected').length,
//   }

//   const filteredRequests = requests.filter((request) => {
//     return activeFilter === 'all' || request.status === activeFilter
//   })

//   const handleReview = async (
//     requestId: number,
//     status: 'approved' | 'rejected'
//   ) => {
//     try {
//       setProcessingId(requestId)
//       setError('')
//       setSuccess('')

//       await reviewCompOffRequest(
//         requestId,
//         status,
//         comments[requestId] || undefined
//       )

//       setSuccess(`Comp Off request ${status} successfully.`)

//       setComments((prev) => ({
//         ...prev,
//         [requestId]: '',
//       }))

//       await loadData()
//     } catch (err: any) {
//       setError(
//         err.response?.data?.detail || 'Unable to review this request.'
//       )
//     } finally {
//       setProcessingId(null)
//     }
//   }

//   const summaryCards = [
//     {
//       label: 'Total Requests',
//       value: counts.total,
//       icon: CalendarDays,
//       color: 'text-blue-600',
//       bg: 'bg-blue-50',
//     },
//     {
//       label: 'Pending',
//       value: counts.pending,
//       icon: Clock,
//       color: 'text-amber-600',
//       bg: 'bg-amber-50',
//     },
//     {
//       label: 'Approved',
//       value: counts.approved,
//       icon: CheckCircle,
//       color: 'text-green-600',
//       bg: 'bg-green-50',
//     },
//     {
//       label: 'Rejected',
//       value: counts.rejected,
//       icon: XCircle,
//       color: 'text-red-600',
//       bg: 'bg-red-50',
//     },
//   ]

//   const filters: FilterStatus[] = [
//     'all',
//     'pending',
//     'approved',
//     'rejected',
//   ]

//   return (
//     <div className="space-y-6 p-6">
//       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
//         <div>
//           <h1 className="text-2xl font-bold text-slate-800">
//             Comp Off Management
//           </h1>
//           <p className="mt-1 text-sm text-slate-500">
//             Review and manage your team's Comp Off requests.
//           </p>
//         </div>

//         <button
//           onClick={loadData}
//           disabled={loading}
//           className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
//         >
//           <RefreshCw size={16} />
//           Refresh
//         </button>
//       </div>

//       {error && (
//         <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
//           {error}
//         </div>
//       )}

//       {success && (
//         <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
//           {success}
//         </div>
//       )}

//       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
//         {summaryCards.map((card) => {
//           const Icon = card.icon

//           return (
//             <div
//               key={card.label}
//               className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
//             >
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm text-slate-500">{card.label}</p>
//                   <p className="mt-2 text-2xl font-bold text-slate-800">
//                     {card.value}
//                   </p>
//                 </div>

//                 <div className={`rounded-lg p-3 ${card.bg}`}>
//                   <Icon className={card.color} size={22} />
//                 </div>
//               </div>
//             </div>
//           )
//         })}
//       </div>

//       <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
//         <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
//           <h2 className="text-lg font-semibold text-slate-800">
//             Comp Off Requests
//           </h2>

//           <div className="flex flex-wrap gap-2">
//             {filters.map((filter) => (
//               <button
//                 key={filter}
//                 onClick={() => setActiveFilter(filter)}
//                 className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${
//                   activeFilter === filter
//                     ? 'bg-blue-700 text-white'
//                     : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//                 }`}
//               >
//                 {filter}
//               </button>
//             ))}
//           </div>
//         </div>

//         {loading ? (
//           <div className="p-10 text-center text-slate-500">
//             Loading Comp Off requests...
//           </div>
//         ) : filteredRequests.length === 0 ? (
//           <div className="p-10 text-center">
//             <CalendarDays className="mx-auto mb-3 text-slate-400" size={36} />
//             <p className="font-medium text-slate-700">
//               No Comp Off requests found
//             </p>
//             <p className="mt-1 text-sm text-slate-500">
//               Requests will appear here when employees apply.
//             </p>
//           </div>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[850px] text-left">
//               <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                 <tr>
//                   <th className="px-5 py-4">Employee</th>
//                   <th className="px-5 py-4">Worked Date</th>
//                   <th className="px-5 py-4">Requested Date</th>
//                   <th className="px-5 py-4">Days</th>
//                   <th className="px-5 py-4">Reason</th>
//                   <th className="px-5 py-4">Status</th>
//                   <th className="px-5 py-4">Review</th>
//                 </tr>
//               </thead>

//               <tbody className="divide-y divide-slate-100">
//                 {filteredRequests.map((request) => {
//                   const employee = employeeMap.get(request.employee_id)

//                   return (
//                     <tr
//                       key={request.comp_off_request_id}
//                       className="hover:bg-slate-50"
//                     >
//                       <td className="px-5 py-4">
//                         <p className="font-medium text-slate-800">
//                           {employee?.full_name || `Employee #${request.employee_id}`}
//                         </p>
//                         <p className="text-xs text-slate-500">
//                           {employee?.employee_code || ''}
//                         </p>
//                       </td>

//                       <td className="px-5 py-4 text-sm text-slate-600">
//                         {request.worked_date}
//                       </td>

//                       <td className="px-5 py-4 text-sm text-slate-600">
//                         {request.requested_date}
//                       </td>

//                       <td className="px-5 py-4 text-sm font-medium text-slate-700">
//                         {Number(request.requested_days).toFixed(2)}
//                       </td>

//                       <td className="max-w-[200px] px-5 py-4 text-sm text-slate-600">
//                         {request.reason || '—'}
//                       </td>

//                       <td className="px-5 py-4">
//                         <span
//                           className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
//                             request.status === 'approved'
//                               ? 'bg-green-100 text-green-700'
//                               : request.status === 'rejected'
//                               ? 'bg-red-100 text-red-700'
//                               : request.status === 'pending'
//                               ? 'bg-amber-100 text-amber-700'
//                               : 'bg-slate-100 text-slate-600'
//                           }`}
//                         >
//                           {request.status}
//                         </span>
//                       </td>

//                       <td className="px-5 py-4">
//                         {request.status === 'pending' ? (
//                           <div className="min-w-[190px] space-y-2">
//                             <input
//                               type="text"
//                               value={comments[request.comp_off_request_id] || ''}
//                               onChange={(e) =>
//                                 setComments((prev) => ({
//                                   ...prev,
//                                   [request.comp_off_request_id]: e.target.value,
//                                 }))
//                               }
//                               placeholder="Optional comment"
//                               className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
//                             />

//                             <div className="flex gap-2">
//                               <button
//                                 onClick={() =>
//                                   handleReview(
//                                     request.comp_off_request_id,
//                                     'approved'
//                                   )
//                                 }
//                                 disabled={processingId === request.comp_off_request_id}
//                                 className="flex items-center gap-1 rounded-md bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
//                               >
//                                 <Check size={14} />
//                                 Approve
//                               </button>

//                               <button
//                                 onClick={() =>
//                                   handleReview(
//                                     request.comp_off_request_id,
//                                     'rejected'
//                                   )
//                                 }
//                                 disabled={processingId === request.comp_off_request_id}
//                                 className="flex items-center gap-1 rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
//                               >
//                                 <X size={14} />
//                                 Reject
//                               </button>
//                             </div>
//                           </div>
//                         ) : (
//                           <span className="text-xs text-slate-400">
//                             Reviewed
//                           </span>
//                         )}
//                       </td>
//                     </tr>
//                   )
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>
//     </div>
//   )
// }

// export default CompOff



import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle,
  Clock,
  XCircle,
  RefreshCw,
  Check,
  X,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  getAllCompOffRequests,
  reviewCompOffRequest,
  type CompOffRequest,
} from '../../services/compOffService'

import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

type FilterStatus = 'all' | 'pending' | 'approved' | 'rejected'
type EmployeeWithManager = Employee & {
  reporting_manager_id?: number | null
}

const CompOff = () => {
  const { user } = useAuth()

  const [requests, setRequests] = useState<CompOffRequest[]>([])
  const [employees, setEmployees] = useState<EmployeeWithManager[]>([])
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('all')
  const [comments, setComments] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [requestData, employeeData] = await Promise.all([
        getAllCompOffRequests(),
        getAllEmployees(),
      ])

      // Get only employees reporting to the logged-in manager.
      // Exclude the manager's own employee record.
      const managerEmployeeData = employeeData as EmployeeWithManager[]
      const teamEmployees = managerEmployeeData.filter(
        (employee) =>
          employee.reporting_manager_id === user?.employee_id &&
          employee.employee_id !== user?.employee_id
      )

      const teamEmployeeIds = new Set(
        teamEmployees.map((employee) => employee.employee_id)
      )

      // Show only Comp-Off requests submitted by the manager's team.
      const teamRequests = requestData.filter((request) =>
        teamEmployeeIds.has(request.employee_id)
      )

      setEmployees(teamEmployees)
      setRequests(teamRequests)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to load Comp Off requests.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.employee_id) {
      loadData()
    }
  }, [user?.employee_id])

  const employeeMap = useMemo(() => {
    return new Map(
      employees.map((employee) => [
        employee.employee_id,
        employee,
      ])
    )
  }, [employees])

  const counts = {
    total: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    rejected: requests.filter((r) => r.status === 'rejected').length,
  }

  const filteredRequests = requests.filter((request) => {
    return activeFilter === 'all' || request.status === activeFilter
  })

  const handleReview = async (
    requestId: number,
    status: 'approved' | 'rejected'
  ) => {
    try {
      setProcessingId(requestId)
      setError('')
      setSuccess('')

      const comment = comments[requestId]?.trim()

      await reviewCompOffRequest(
        requestId,
        status,
        comment || undefined
      )

      setSuccess(`Comp Off request ${status} successfully.`)

      setComments((prev) => ({
        ...prev,
        [requestId]: '',
      }))

      await loadData()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to review this request.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  const summaryCards = [
    {
      label: 'Total Requests',
      value: counts.total,
      icon: CalendarDays,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Pending',
      value: counts.pending,
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Approved',
      value: counts.approved,
      icon: CheckCircle,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Rejected',
      value: counts.rejected,
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ]

  const filters: FilterStatus[] = [
    'all',
    'pending',
    'approved',
    'rejected',
  ]

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Comp Off Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review and manage your team's Comp Off requests.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">{card.label}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-800">
                    {card.value}
                  </p>
                </div>

                <div className={`rounded-lg p-3 ${card.bg}`}>
                  <Icon className={card.color} size={22} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-800">
            Comp Off Requests
          </h2>

          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${
                  activeFilter === filter
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500">
            Loading Comp Off requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarDays
              className="mx-auto mb-3 text-slate-400"
              size={36}
            />
            <p className="font-medium text-slate-700">
              No Comp Off requests found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Requests will appear here when your team employees apply.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Worked Date</th>
                  <th className="px-5 py-4">Requested Date</th>
                  <th className="px-5 py-4">Days</th>
                  <th className="px-5 py-4">Reason</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Review</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((request) => {
                  const employee = employeeMap.get(request.employee_id)

                  return (
                    <tr
                      key={request.comp_off_request_id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {employee?.full_name ||
                            `Employee #${request.employee_id}`}
                        </p>
                        <p className="text-xs text-slate-500">
                          {employee?.employee_code || ''}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {request.worked_date}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {request.requested_date}
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {Number(request.requested_days).toFixed(2)}
                      </td>

                      <td className="max-w-[200px] px-5 py-4 text-sm text-slate-600">
                        {request.reason || '—'}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                            request.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : request.status === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : request.status === 'pending'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {request.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {request.status === 'pending' ? (
                          <div className="min-w-[190px] space-y-2">
                            <input
                              type="text"
                              value={
                                comments[request.comp_off_request_id] || ''
                              }
                              onChange={(e) =>
                                setComments((prev) => ({
                                  ...prev,
                                  [request.comp_off_request_id]:
                                    e.target.value,
                                }))
                              }
                              placeholder="Optional comment"
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                            />

                            <div className="flex gap-2">
                              <button
                                onClick={() =>
                                  handleReview(
                                    request.comp_off_request_id,
                                    'approved'
                                  )
                                }
                                disabled={processingId !== null}
                                className="flex items-center gap-1 rounded-md bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                              >
                                <Check size={14} />
                                {processingId === request.comp_off_request_id
                                  ? 'Processing...'
                                  : 'Approve'}
                              </button>

                              <button
                                onClick={() =>
                                  handleReview(
                                    request.comp_off_request_id,
                                    'rejected'
                                  )
                                }
                                disabled={processingId !== null}
                                className="flex items-center gap-1 rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                <X size={14} />
                                {processingId === request.comp_off_request_id
                                  ? 'Processing...'
                                  : 'Reject'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Reviewed
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default CompOff