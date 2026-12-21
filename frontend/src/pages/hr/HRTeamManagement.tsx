
// import { useEffect, useState } from 'react'
// import {
//   Users,
//   UserRound,
//   UsersRound,
//   RefreshCw,
//   Search,
//   ChevronDown,
//   ChevronUp,
//   Building2,
//   Plus,
//   X,
//   Pencil,
// } from 'lucide-react'

// import {
//   getTeamManagementDetails,
//   createTeam,
//   updateTeam,
//   type TeamManagement,
// } from '../../services/teamService'

// function HRTeamManagement() {
//   const [teams, setTeams] = useState<TeamManagement[]>([])
//   const [loading, setLoading] = useState(true)
//   const [error, setError] = useState('')
//   const [search, setSearch] = useState('')
//   const [expandedTeam, setExpandedTeam] = useState<number | null>(null)

//   const [showCreateModal, setShowCreateModal] = useState(false)
//   const [showEditModal, setShowEditModal] = useState(false)
//   const [selectedTeam, setSelectedTeam] = useState<TeamManagement | null>(null)

//   const [teamName, setTeamName] = useState('')
//   const [description, setDescription] = useState('')
//   const [saving, setSaving] = useState(false)
//   const [formError, setFormError] = useState('')
//   const [successMessage, setSuccessMessage] = useState('')

//   const loadTeams = async () => {
//     try {
//       setLoading(true)
//       setError('')

//       const data = await getTeamManagementDetails()
//       setTeams(data)
//     } catch (err: any) {
//       setError(
//         err.response?.data?.detail ||
//         'Unable to load team details.'
//       )
//     } finally {
//       setLoading(false)
//     }
//   }

//   useEffect(() => {
//     loadTeams()
//   }, [])

//   const handleCreateTeam = async (e: React.FormEvent<HTMLFormElement>) => {
//     e.preventDefault()

//     const trimmedName = teamName.trim()

//     if (!trimmedName) {
//       setFormError('Please enter a team name.')
//       return
//     }

//     try {
//       setSaving(true)
//       setFormError('')
//       setSuccessMessage('')

//       await createTeam({
//         team_name: trimmedName,
//         description: description.trim() || null,
//       })

//       setTeamName('')
//       setDescription('')
//       setShowCreateModal(false)
//       setSuccessMessage('Team created successfully.')

//       await loadTeams()
//     } catch (err: any) {
//       setFormError(
//         err.response?.data?.detail ||
//         'Unable to create team. Please try again.'
//       )
//     } finally {
//       setSaving(false)
//     }
//   }

//   const openEditModal = (team: TeamManagement) => {
//     setSelectedTeam(team)
//     setTeamName(team.team_name)
//     setDescription(team.description || '')
//     setFormError('')
//     setSuccessMessage('')
//     setShowEditModal(true)
//   }

//   const handleUpdateTeam = async (e: React.FormEvent<HTMLFormElement>) => {
//     e.preventDefault()

//     if (!selectedTeam) return

//     const trimmedName = teamName.trim()

//     if (!trimmedName) {
//       setFormError('Please enter a team name.')
//       return
//     }

//     try {
//       setSaving(true)
//       setFormError('')
//       setSuccessMessage('')

//       await updateTeam(selectedTeam.team_id, {
//         team_name: trimmedName,
//         description: description.trim() || null,
//       })

//       setShowEditModal(false)
//       setSelectedTeam(null)
//       setTeamName('')
//       setDescription('')
//       setSuccessMessage('Team updated successfully.')

//       await loadTeams()
//     } catch (err: any) {
//       setFormError(
//         err.response?.data?.detail ||
//         'Unable to update team. Please try again.'
//       )
//     } finally {
//       setSaving(false)
//     }
//   }

//   const totalEmployees = teams.reduce(
//     (total, team) => total + team.employee_count,
//     0
//   )

//   const filteredTeams = teams.filter((team) =>
//     team.team_name.toLowerCase().includes(search.toLowerCase())
//   )

//   return (
//     <div className="space-y-7">

//       {/* Page Heading */}
//       <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
//         <div>
//           <h1 className="text-2xl font-bold text-[#173b70]">
//             Team Management
//           </h1>
//           <p className="mt-1 text-sm text-slate-500">
//             Manage company teams, managers and team members.
//           </p>
//         </div>

//         <div className="flex gap-3">
//           <button
//             onClick={loadTeams}
//             disabled={loading}
//             className="flex items-center justify-center gap-2 rounded-lg border border-[#dce5f3] bg-white px-4 py-2.5 text-sm font-medium text-[#173d73] hover:bg-[#f8faff] disabled:opacity-50"
//           >
//             <RefreshCw size={16} />
//             Refresh
//           </button>

//           <button
//             onClick={() => {
//               setFormError('')
//               setSuccessMessage('')
//               setTeamName('')
//               setDescription('')
//               setShowCreateModal(true)
//             }}
//             className="flex items-center justify-center gap-2 rounded-lg bg-[#173d73] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#214d8c]"
//           >
//             <Plus size={17} />
//             Create Team
//           </button>
//         </div>
//       </div>

//       {/* Success Message */}
//       {successMessage && (
//         <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
//           {successMessage}
//         </div>
//       )}

//       {/* Summary Cards */}
//       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//         <div className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
//           <div className="flex items-center justify-between">
//             <div>
//               <p className="text-sm text-slate-500">Total Teams</p>
//               <h2 className="mt-2 text-3xl font-bold text-[#173b70]">
//                 {teams.length}
//               </h2>
//             </div>
//             <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
//               <Building2 size={24} />
//             </div>
//           </div>
//         </div>

//         <div className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
//           <div className="flex items-center justify-between">
//             <div>
//               <p className="text-sm text-slate-500">Total Team Members</p>
//               <h2 className="mt-2 text-3xl font-bold text-[#173b70]">
//                 {totalEmployees}
//               </h2>
//             </div>
//             <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
//               <Users size={24} />
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Search */}
//       <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
//         <div className="relative max-w-md">
//           <Search
//             size={18}
//             className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
//           />
//           <input
//             type="text"
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             placeholder="Search teams..."
//             className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
//           />
//         </div>
//       </div>

//       {/* Loading */}
//       {loading && (
//         <div className="rounded-xl bg-white p-10 text-center text-slate-500">
//           Loading team details...
//         </div>
//       )}

//       {/* Error */}
//       {!loading && error && (
//         <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
//           {error}
//         </div>
//       )}

//       {/* Team List */}
//       {!loading && !error && (
//         <div className="space-y-4">
//           {filteredTeams.length === 0 ? (
//             <div className="rounded-xl border border-[#e2e8f0] bg-white p-10 text-center">
//               <UsersRound size={35} className="mx-auto text-slate-300" />
//               <p className="mt-3 font-medium text-slate-600">
//                 No teams found
//               </p>
//               <p className="mt-1 text-sm text-slate-400">
//                 Try another search.
//               </p>
//             </div>
//           ) : (
//             filteredTeams.map((team) => (
//               <div
//                 key={team.team_id}
//                 className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm"
//               >
//                 {/* Team Header */}
//                 <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
//                   <div>
//                     <div className="flex items-center gap-3">
//                       <div className="rounded-lg bg-[#eaf1ff] p-3 text-[#1554c0]">
//                         <UsersRound size={22} />
//                       </div>

//                       <div>
//                         <h3 className="font-semibold text-[#173b70]">
//                           {team.team_name}
//                         </h3>
//                         <p className="mt-1 text-xs text-slate-500">
//                           Team ID: {team.team_id}
//                         </p>
//                       </div>
//                     </div>

//                     {team.description && (
//                       <p className="mt-3 text-sm text-slate-500">
//                         {team.description}
//                       </p>
//                     )}
//                   </div>

//                   <div className="flex flex-wrap items-center gap-3">
//                     <div>
//                       <p className="text-xs text-slate-500">
//                         Team Members
//                       </p>
//                       <p className="mt-1 font-semibold text-[#173b70]">
//                         {team.employee_count}
//                       </p>
//                     </div>

//                     <button
//                       onClick={() => openEditModal(team)}
//                       className="flex items-center gap-2 rounded-lg border border-[#dce5f3] px-3 py-2 text-sm font-medium text-[#173d73] hover:bg-[#f8faff]"
//                     >
//                       <Pencil size={15} />
//                       Edit Team
//                     </button>

//                     <button
//                       onClick={() =>
//                         setExpandedTeam(
//                           expandedTeam === team.team_id
//                             ? null
//                             : team.team_id
//                         )
//                       }
//                       className="flex items-center gap-2 rounded-lg bg-[#173d73] px-4 py-2 text-sm font-medium text-white hover:bg-[#214d8c]"
//                     >
//                       {expandedTeam === team.team_id
//                         ? 'Hide Members'
//                         : 'View Members'}

//                       {expandedTeam === team.team_id
//                         ? <ChevronUp size={16} />
//                         : <ChevronDown size={16} />
//                       }
//                     </button>
//                   </div>
//                 </div>

//                 {/* Manager Details */}
//                 <div className="border-t border-slate-100 bg-[#f8faff] px-5 py-4">
//                   <div className="flex items-center gap-3">
//                     <div className="rounded-full bg-blue-100 p-2 text-blue-700">
//                       <UserRound size={18} />
//                     </div>

//                     <div>
//                       <p className="text-xs text-slate-500">
//                         Team Manager
//                       </p>
//                       <p className="mt-1 text-sm font-semibold text-[#173b70]">
//                         {team.manager?.full_name || 'Not assigned'}
//                       </p>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Members Table */}
//                 {expandedTeam === team.team_id && (
//                   <div className="overflow-x-auto border-t border-slate-100">
//                     <table className="w-full min-w-[650px] text-left text-sm">
//                       <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                         <tr>
//                           <th className="px-5 py-3">Employee</th>
//                           <th className="px-5 py-3">Employee Code</th>
//                           <th className="px-5 py-3">Designation</th>
//                           <th className="px-5 py-3">Role</th>
//                           <th className="px-5 py-3">Status</th>
//                         </tr>
//                       </thead>

//                       <tbody className="divide-y divide-slate-100">
//                         {team.members.map((member) => (
//                           <tr key={member.employee_id}>
//                             <td className="px-5 py-4">
//                               <p className="font-medium text-slate-700">
//                                 {member.full_name}
//                               </p>
//                               <p className="mt-1 text-xs text-slate-400">
//                                 {member.email}
//                               </p>
//                             </td>

//                             <td className="px-5 py-4 text-slate-600">
//                               {member.employee_code}
//                             </td>

//                             <td className="px-5 py-4 text-slate-600">
//                               {member.designation}
//                             </td>

//                             <td className="px-5 py-4 capitalize text-slate-600">
//                               {member.role}
//                             </td>

//                             <td className="px-5 py-4">
//                               <span
//                                 className={`rounded-full px-3 py-1 text-xs font-medium ${
//                                   member.is_active
//                                     ? 'bg-green-50 text-green-700'
//                                     : 'bg-red-50 text-red-700'
//                                 }`}
//                               >
//                                 {member.is_active ? 'Active' : 'Inactive'}
//                               </span>
//                             </td>
//                           </tr>
//                         ))}
//                       </tbody>
//                     </table>

//                     {team.members.length === 0 && (
//                       <p className="p-6 text-center text-sm text-slate-500">
//                         No employees assigned to this team.
//                       </p>
//                     )}
//                   </div>
//                 )}
//               </div>
//             ))
//           )}
//         </div>
//       )}

//       {/* Create Team Modal */}
//       {showCreateModal && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
//           <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
//             <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
//               <div>
//                 <h2 className="text-lg font-bold text-[#173b70]">
//                   Create New Team
//                 </h2>
//                 <p className="mt-1 text-xs text-slate-500">
//                   Add a new team to your company.
//                 </p>
//               </div>

//               <button
//                 onClick={() => setShowCreateModal(false)}
//                 className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
//                 aria-label="Close"
//               >
//                 <X size={20} />
//               </button>
//             </div>

//             <form onSubmit={handleCreateTeam} className="space-y-5 p-6">
//               <div>
//                 <label className="mb-2 block text-sm font-medium text-slate-700">
//                   Team Name <span className="text-red-500">*</span>
//                 </label>

//                 <input
//                   type="text"
//                   value={teamName}
//                   onChange={(e) => setTeamName(e.target.value)}
//                   placeholder="Enter team name"
//                   maxLength={100}
//                   required
//                   className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
//                 />
//               </div>

//               <div>
//                 <label className="mb-2 block text-sm font-medium text-slate-700">
//                   Description
//                 </label>

//                 <textarea
//                   value={description}
//                   onChange={(e) => setDescription(e.target.value)}
//                   placeholder="Enter team description (optional)"
//                   rows={3}
//                   maxLength={255}
//                   className="w-full resize-none rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
//                 />
//               </div>

//               {formError && (
//                 <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
//                   {formError}
//                 </p>
//               )}

//               <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
//                 <button
//                   type="button"
//                   onClick={() => setShowCreateModal(false)}
//                   disabled={saving}
//                   className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
//                 >
//                   Cancel
//                 </button>

//                 <button
//                   type="submit"
//                   disabled={saving}
//                   className="flex items-center gap-2 rounded-lg bg-[#173d73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#214d8c] disabled:cursor-not-allowed disabled:opacity-60"
//                 >
//                   {saving ? 'Creating...' : 'Create Team'}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}

//       {/* Edit Team Modal */}
//       {showEditModal && selectedTeam && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
//           <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
//             <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
//               <div>
//                 <h2 className="text-lg font-bold text-[#173b70]">
//                   Edit Team
//                 </h2>
//                 <p className="mt-1 text-xs text-slate-500">
//                   Update team information.
//                 </p>
//               </div>

//               <button
//                 onClick={() => setShowEditModal(false)}
//                 className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
//                 aria-label="Close"
//               >
//                 <X size={20} />
//               </button>
//             </div>

//             <form onSubmit={handleUpdateTeam} className="space-y-5 p-6">
//               <div>
//                 <label className="mb-2 block text-sm font-medium text-slate-700">
//                   Team Name <span className="text-red-500">*</span>
//                 </label>

//                 <input
//                   type="text"
//                   value={teamName}
//                   onChange={(e) => setTeamName(e.target.value)}
//                   placeholder="Enter team name"
//                   maxLength={100}
//                   required
//                   className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
//                 />
//               </div>

//               <div>
//                 <label className="mb-2 block text-sm font-medium text-slate-700">
//                   Description
//                 </label>

//                 <textarea
//                   value={description}
//                   onChange={(e) => setDescription(e.target.value)}
//                   placeholder="Enter team description"
//                   rows={3}
//                   maxLength={255}
//                   className="w-full resize-none rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
//                 />
//               </div>

//               {formError && (
//                 <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
//                   {formError}
//                 </p>
//               )}

//               <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
//                 <button
//                   type="button"
//                   onClick={() => setShowEditModal(false)}
//                   disabled={saving}
//                   className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
//                 >
//                   Cancel
//                 </button>

//                 <button
//                   type="submit"
//                   disabled={saving}
//                   className="rounded-lg bg-[#173d73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#214d8c] disabled:cursor-not-allowed disabled:opacity-60"
//                 >
//                   {saving ? 'Saving...' : 'Save Changes'}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}

//     </div>
//   )
// }

// export default HRTeamManagement


import { useEffect, useState } from 'react'
import {
  Users,
  UserRound,
  UsersRound,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  Building2,
  Plus,
  X,
  Pencil,
  UserCheck,
} from 'lucide-react'

import {
  getTeamManagementDetails,
  createTeam,
  updateTeam,
  assignTeamManager,
  type TeamManagement,
} from '../../services/teamService'

import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

function HRTeamManagement() {
  const [teams, setTeams] = useState<TeamManagement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [expandedTeam, setExpandedTeam] = useState<number | null>(null)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedTeam, setSelectedTeam] = useState<TeamManagement | null>(null)

  const [teamName, setTeamName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Manager assignment states
  const [showManagerModal, setShowManagerModal] = useState(false)
  const [managerEmployees, setManagerEmployees] = useState<Employee[]>([])
  const [selectedManagerId, setSelectedManagerId] = useState('')
  const [managerTeam, setManagerTeam] = useState<TeamManagement | null>(null)
  const [managerLoading, setManagerLoading] = useState(false)
  const [managerSaving, setManagerSaving] = useState(false)
  const [managerError, setManagerError] = useState('')

  // Load team details
  const loadTeams = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getTeamManagementDetails()
      setTeams(data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to load team details.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTeams()
  }, [])

  // Create team
  const handleCreateTeam = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const trimmedName = teamName.trim()

    if (!trimmedName) {
      setFormError('Please enter a team name.')
      return
    }

    try {
      setSaving(true)
      setFormError('')
      setSuccessMessage('')

      await createTeam({
        team_name: trimmedName,
        description: description.trim() || null,
      })

      setTeamName('')
      setDescription('')
      setShowCreateModal(false)
      setSuccessMessage('Team created successfully.')

      await loadTeams()
    } catch (err: any) {
      setFormError(
        err.response?.data?.detail ||
        'Unable to create team. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Open edit modal
  const openEditModal = (team: TeamManagement) => {
    setSelectedTeam(team)
    setTeamName(team.team_name)
    setDescription(team.description || '')
    setFormError('')
    setSuccessMessage('')
    setShowEditModal(true)
  }

  // Update team
  const handleUpdateTeam = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!selectedTeam) return

    const trimmedName = teamName.trim()

    if (!trimmedName) {
      setFormError('Please enter a team name.')
      return
    }

    try {
      setSaving(true)
      setFormError('')
      setSuccessMessage('')

      await updateTeam(selectedTeam.team_id, {
        team_name: trimmedName,
        description: description.trim() || null,
      })

      setShowEditModal(false)
      setSelectedTeam(null)
      setTeamName('')
      setDescription('')
      setSuccessMessage('Team updated successfully.')

      await loadTeams()
    } catch (err: any) {
      setFormError(
        err.response?.data?.detail ||
        'Unable to update team. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Open manager assignment modal
  const openManagerModal = async (team: TeamManagement) => {
    try {
      setManagerTeam(team)
      setSelectedManagerId(
        team.manager ? String(team.manager.employee_id) : ''
      )
      setManagerError('')
      setShowManagerModal(true)
      setManagerLoading(true)

      const employees = await getAllEmployees()

      // Get active managers
      // Exclude managers assigned to another team
      const availableManagers = employees.filter((employee) => {
        return (
          employee.role?.toLowerCase() === 'manager' &&
          employee.is_active &&
          (
            employee.team_id === null ||
            employee.team_id === team.team_id
          )
        )
      })

      setManagerEmployees(availableManagers)
    } catch (err: any) {
      setManagerError(
        err.response?.data?.detail ||
        'Unable to load available managers.'
      )
    } finally {
      setManagerLoading(false)
    }
  }

  // Assign manager
  const handleAssignManager = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    if (!managerTeam) return

    if (!selectedManagerId) {
      setManagerError('Please select a manager.')
      return
    }

    try {
      setManagerSaving(true)
      setManagerError('')

      await assignTeamManager(
        managerTeam.team_id,
        Number(selectedManagerId)
      )

      setShowManagerModal(false)
      setManagerTeam(null)
      setSelectedManagerId('')
      setSuccessMessage('Team manager assigned successfully.')

      await loadTeams()
    } catch (err: any) {
      setManagerError(
        err.response?.data?.detail ||
        'Unable to assign manager. Please try again.'
      )
    } finally {
      setManagerSaving(false)
    }
  }

  // Summary calculations
  const totalEmployees = teams.reduce(
    (total, team) => total + team.employee_count,
    0
  )

  const filteredTeams = teams.filter((team) =>
    team.team_name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-7">

      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#173b70]">
            Team Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage company teams, managers and team members.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={loadTeams}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#dce5f3] bg-white px-4 py-2.5 text-sm font-medium text-[#173d73] hover:bg-[#f8faff] disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => {
              setFormError('')
              setSuccessMessage('')
              setTeamName('')
              setDescription('')
              setShowCreateModal(true)
            }}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#173d73] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#214d8c]"
          >
            <Plus size={17} />
            Create Team
          </button>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {successMessage}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Teams</p>
              <h2 className="mt-2 text-3xl font-bold text-[#173b70]">
                {teams.length}
              </h2>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <Building2 size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Team Members</p>
              <h2 className="mt-2 text-3xl font-bold text-[#173b70]">
                {totalEmployees}
              </h2>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
              <Users size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teams..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-xl bg-white p-10 text-center text-slate-500">
          Loading team details...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Team List */}
      {!loading && !error && (
        <div className="space-y-4">
          {filteredTeams.length === 0 ? (
            <div className="rounded-xl border border-[#e2e8f0] bg-white p-10 text-center">
              <UsersRound size={35} className="mx-auto text-slate-300" />
              <p className="mt-3 font-medium text-slate-600">
                No teams found
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Try another search.
              </p>
            </div>
          ) : (
            filteredTeams.map((team) => (
              <div
                key={team.team_id}
                className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm"
              >
                {/* Team Header */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-[#eaf1ff] p-3 text-[#1554c0]">
                        <UsersRound size={22} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-[#173b70]">
                          {team.team_name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Team ID: {team.team_id}
                        </p>
                      </div>
                    </div>

                    {team.description && (
                      <p className="mt-3 text-sm text-slate-500">
                        {team.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Team Members
                      </p>
                      <p className="mt-1 font-semibold text-[#173b70]">
                        {team.employee_count}
                      </p>
                    </div>

                    <button
                      onClick={() => openEditModal(team)}
                      className="flex items-center gap-2 rounded-lg border border-[#dce5f3] px-3 py-2 text-sm font-medium text-[#173d73] hover:bg-[#f8faff]"
                    >
                      <Pencil size={15} />
                      Edit Team
                    </button>

                    <button
                      onClick={() =>
                        setExpandedTeam(
                          expandedTeam === team.team_id
                            ? null
                            : team.team_id
                        )
                      }
                      className="flex items-center gap-2 rounded-lg bg-[#173d73] px-4 py-2 text-sm font-medium text-white hover:bg-[#214d8c]"
                    >
                      {expandedTeam === team.team_id
                        ? 'Hide Members'
                        : 'View Members'}

                      {expandedTeam === team.team_id
                        ? <ChevronUp size={16} />
                        : <ChevronDown size={16} />
                      }
                    </button>
                  </div>
                </div>

                {/* Manager Details */}
                <div className="flex flex-col justify-between gap-4 border-t border-slate-100 bg-[#f8faff] px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-blue-100 p-2 text-blue-700">
                      <UserRound size={18} />
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Team Manager
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#173b70]">
                        {team.manager?.full_name || 'Not assigned'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => openManagerModal(team)}
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#cbd8ec] bg-white px-4 py-2 text-sm font-medium text-[#173d73] hover:bg-[#edf3ff]"
                  >
                    <UserCheck size={16} />
                    {team.manager ? 'Change Manager' : 'Assign Manager'}
                  </button>
                </div>

                {/* Members Table */}
                {expandedTeam === team.team_id && (
                  <div className="overflow-x-auto border-t border-slate-100">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Employee</th>
                          <th className="px-5 py-3">Employee Code</th>
                          <th className="px-5 py-3">Designation</th>
                          <th className="px-5 py-3">Role</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {team.members.map((member) => (
                          <tr key={member.employee_id}>
                            <td className="px-5 py-4">
                              <p className="font-medium text-slate-700">
                                {member.full_name}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {member.email}
                              </p>
                            </td>

                            <td className="px-5 py-4 text-slate-600">
                              {member.employee_code}
                            </td>

                            <td className="px-5 py-4 text-slate-600">
                              {member.designation}
                            </td>

                            <td className="px-5 py-4 capitalize text-slate-600">
                              {member.role}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-medium ${
                                  member.is_active
                                    ? 'bg-green-50 text-green-700'
                                    : 'bg-red-50 text-red-700'
                                }`}
                              >
                                {member.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {team.members.length === 0 && (
                      <p className="p-6 text-center text-sm text-slate-500">
                        No employees assigned to this team.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#173b70]">
                  Create New Team
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Add a new team to your company.
                </p>
              </div>

              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTeam} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Team Name <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Enter team name"
                  maxLength={100}
                  required
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter team description (optional)"
                  rows={3}
                  maxLength={255}
                  className="w-full resize-none rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-[#173d73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#214d8c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Creating...' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {showEditModal && selectedTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#173b70]">
                  Edit Team
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Update team information.
                </p>
              </div>

              <button
                onClick={() => setShowEditModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateTeam} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Team Name <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Enter team name"
                  maxLength={100}
                  required
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter team description"
                  rows={3}
                  maxLength={255}
                  className="w-full resize-none rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#173d73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#214d8c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Manager Modal */}
      {showManagerModal && managerTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">

            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#173b70]">
                  Assign Team Manager
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Select a manager for {managerTeam.team_name}.
                </p>
              </div>

              <button
                onClick={() => setShowManagerModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
                disabled={managerSaving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAssignManager} className="space-y-5 p-6">

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Select Manager <span className="text-red-500">*</span>
                </label>

                {managerLoading ? (
                  <div className="rounded-lg border border-slate-200 p-4 text-sm text-slate-500">
                    Loading available managers...
                  </div>
                ) : (
                  <select
                    value={selectedManagerId}
                    onChange={(e) => setSelectedManagerId(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Choose a manager</option>

                    {managerEmployees.map((employee) => (
                      <option
                        key={employee.employee_id}
                        value={employee.employee_id}
                      >
                        {employee.full_name} ({employee.employee_code})
                      </option>
                    ))}
                  </select>
                )}

                {!managerLoading && managerEmployees.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No available active managers found. Create or unassign a manager first.
                  </p>
                )}
              </div>

              {managerTeam.manager && (
                <div className="rounded-lg bg-blue-50 p-4">
                  <p className="text-xs font-medium text-blue-600">
                    Currently Assigned Manager
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#173b70]">
                    {managerTeam.manager.full_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {managerTeam.manager.email}
                  </p>
                </div>
              )}

              {managerError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {managerError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowManagerModal(false)}
                  disabled={managerSaving}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    managerSaving ||
                    managerLoading ||
                    !selectedManagerId
                  }
                  className="rounded-lg bg-[#173d73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#214d8c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {managerSaving ? 'Assigning...' : 'Save Manager'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default HRTeamManagement