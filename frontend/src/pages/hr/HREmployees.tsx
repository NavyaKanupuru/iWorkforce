
import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  Download,
  Wallet,
  X,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  BriefcaseBusiness,
  Pencil,
  Mail,
  UserRound,
  Save,
} from 'lucide-react'

import {
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  activateEmployee,
  deactivateEmployee,
  type Employee,
} from '../../services/employeeService'

import {
  getEmployeeLeaveBalances,
  type EmployeeLeaveBalance,
} from '../../services/leaveService'

import {
  getTeamManagementDetails,
  type TeamManagement,
} from '../../services/teamService'

interface EmployeeFormData {
  full_name: string
  email: string
  designation: string
  joining_date: string
  is_active: boolean
}

function HREmployees() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [teams, setTeams] = useState<TeamManagement[]>([])

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [teamFilter, setTeamFilter] = useState('all')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Edit employee
  const [showEditModal, setShowEditModal] = useState(false)
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null)
  const [editLoading, setEditLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [formData, setFormData] = useState<EmployeeFormData>({
    full_name: '',
    email: '',
    designation: '',
    joining_date: '',
    is_active: true,
  })

  // Leave balance modal
  const [showBalanceModal, setShowBalanceModal] = useState(false)
  const [selectedEmployee, setSelectedEmployee] =
    useState<Employee | null>(null)
  const [leaveBalances, setLeaveBalances] =
    useState<EmployeeLeaveBalance[]>([])
  const [balanceLoading, setBalanceLoading] = useState(false)
  const [balanceError, setBalanceError] = useState('')
  const [leaveYear, setLeaveYear] = useState(new Date().getFullYear())

  // Fetch employees
  const fetchEmployees = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getAllEmployees()

      // HR accounts are excluded from this directory.
      setEmployees(
        data.filter(
          (employee) =>
            employee.role === 'employee' ||
            employee.role === 'manager'
        )
      )
    } catch (err) {
      console.error('Error fetching employees:', err)
      setError('Unable to load employees. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Fetch teams
  const fetchTeams = async () => {
    try {
      const data = await getTeamManagementDetails()
      setTeams(data)
    } catch (err) {
      console.error('Error fetching teams:', err)
    }
  }

  useEffect(() => {
    fetchEmployees()
    fetchTeams()
  }, [])

  // Format date
  const formatDate = (date: string | null | undefined) => {
    if (!date) return '—'

    return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    )
  }

  // Open edit form with latest employee details
  const openEditModal = async (employee: Employee) => {
    setShowEditModal(true)
    setEditEmployee(employee)
    setEditError('')
    setSuccessMessage('')
    setEditLoading(true)

    try {
      const data = await getEmployeeById(employee.employee_id)

      setEditEmployee(data)

      setFormData({
        full_name: data.full_name || '',
        email: data.email || '',
        designation: data.designation || '',
        joining_date: data.joining_date
          ? data.joining_date.slice(0, 10)
          : '',
        is_active: data.is_active,
      })
    } catch (err) {
      console.error('Error fetching employee for editing:', err)
      setEditError('Unable to load employee information.')
    } finally {
      setEditLoading(false)
    }
  }

  const closeEditModal = () => {
    if (saving) return

    setShowEditModal(false)
    setEditEmployee(null)
    setEditError('')
    setSuccessMessage('')
  }

  // Handle text form input
  const handleFormChange = (
    field: 'full_name' | 'email' | 'designation' | 'joining_date',
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  // Save employee changes
  const handleUpdateEmployee = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    if (!editEmployee) return

    if (!formData.full_name.trim()) {
      setEditError('Please enter the employee name.')
      return
    }

    if (!formData.email.trim()) {
      setEditError('Please enter the employee email.')
      return
    }

    try {
      setSaving(true)
      setEditError('')
      setSuccessMessage('')

      // Step 1: Update employee profile details.
      let updatedEmployee = await updateEmployee(
        editEmployee.employee_id,
        {
          full_name: formData.full_name.trim(),
          email: formData.email.trim(),
          designation: formData.designation.trim() || null,
          joining_date: formData.joining_date || null,
        }
      )

      setEmployees((previous) =>
        previous.map((employee) =>
          employee.employee_id === updatedEmployee.employee_id
            ? updatedEmployee
            : employee
        )
      )

      // Step 2: Check whether employee status has changed.
      if (formData.is_active !== editEmployee.is_active) {
        if (formData.is_active) {
          updatedEmployee = await activateEmployee(
            editEmployee.employee_id
          )
        } else {
          updatedEmployee = await deactivateEmployee(
            editEmployee.employee_id
          )
        }
      }

      // Step 3: Update employee list with latest response.
      setEmployees((previous) =>
        previous.map((employee) =>
          employee.employee_id === updatedEmployee.employee_id
            ? updatedEmployee
            : employee
        )
      )

      setEditEmployee(updatedEmployee)

      setSuccessMessage(
        'Employee details and status updated successfully.'
      )

      // Close edit popup after successful save.
      setTimeout(() => {
        setShowEditModal(false)
        setEditEmployee(null)
        setSuccessMessage('')
      }, 1000)

    } catch (err: any) {
      console.error('Error updating employee:', err)

      const detail = err?.response?.data?.detail

      setEditError(
        typeof detail === 'string'
          ? detail
          : 'Unable to update employee. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Fetch leave balances
  const fetchLeaveBalances = async (
    employeeId: number,
    year: number
  ) => {
    try {
      setBalanceLoading(true)
      setBalanceError('')
      setLeaveBalances([])

      const data = await getEmployeeLeaveBalances(employeeId, year)

      setLeaveBalances(data)
    } catch (err) {
      console.error('Error fetching leave balances:', err)
      setBalanceError('Unable to load leave balances. Please try again.')
    } finally {
      setBalanceLoading(false)
    }
  }

  const openBalanceModal = (employee: Employee) => {
    setSelectedEmployee(employee)
    setShowBalanceModal(true)

    const currentYear = new Date().getFullYear()
    setLeaveYear(currentYear)

    fetchLeaveBalances(employee.employee_id, currentYear)
  }

  const closeBalanceModal = () => {
    setShowBalanceModal(false)
    setSelectedEmployee(null)
    setLeaveBalances([])
    setBalanceError('')
  }

  const handleLeaveYearChange = (year: number) => {
    setLeaveYear(year)

    if (selectedEmployee) {
      fetchLeaveBalances(selectedEmployee.employee_id, year)
    }
  }

  // Search and filters
  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const search = searchTerm.trim().toLowerCase()

      const matchesSearch =
        employee.full_name.toLowerCase().includes(search) ||
        employee.email.toLowerCase().includes(search) ||
        employee.employee_code.toLowerCase().includes(search)

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && employee.is_active) ||
        (statusFilter === 'inactive' && !employee.is_active)

      const matchesRole =
        roleFilter === 'all' ||
        employee.role === roleFilter

      const matchesTeam =
        teamFilter === 'all' ||
        (teamFilter === 'unassigned' && employee.team_id === null) ||
        employee.team_id === Number(teamFilter)

      return (
        matchesSearch &&
        matchesStatus &&
        matchesRole &&
        matchesTeam
      )
    })
  }, [
    employees,
    searchTerm,
    statusFilter,
    roleFilter,
    teamFilter,
  ])

  // Summary cards
  const totalEmployees = employees.length

  const activeEmployees = employees.filter(
    (employee) => employee.is_active
  ).length

  const inactiveEmployees = employees.filter(
    (employee) => !employee.is_active
  ).length

  const totalManagers = employees.filter(
    (employee) => employee.role === 'manager'
  ).length

  // Export CSV
  const exportEmployees = () => {
    if (filteredEmployees.length === 0) return

    const headers = [
      'Employee Name',
      'Employee Code',
      'Email',
      'Designation',
      'Role',
      'Joining Date',
      'Status',
    ]

    const rows = filteredEmployees.map((employee) => [
      employee.full_name,
      employee.employee_code,
      employee.email,
      employee.designation || '',
      employee.role,
      employee.joining_date || '',
      employee.is_active ? 'Active' : 'Inactive',
    ])

    const escapeCSV = (value: string) =>
      `"${String(value).replace(/"/g, '""')}"`

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(',')),
    ].join('\n')

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'iWorkforce_Employee_Directory.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 pb-8">

      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-blue-50 p-2">
              <Users className="h-6 w-6 text-[#173b70]" />
            </div>

            <h1 className="text-2xl font-bold text-[#173b70]">
              Employee Directory
            </h1>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Manage and monitor employee information across the company.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchEmployees}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={exportEmployees}
            disabled={filteredEmployees.length === 0}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#173b70] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#102e59] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Workforce
              </p>
              <h2 className="mt-2 text-3xl font-bold text-[#173b70]">
                {totalEmployees}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Employees and managers
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3">
              <Users className="h-6 w-6 text-blue-700" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Active Employees
              </p>
              <h2 className="mt-2 text-3xl font-bold text-green-600">
                {activeEmployees}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Currently active accounts
              </p>
            </div>
            <div className="rounded-xl bg-green-50 p-3">
              <UserCheck className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Inactive Employees
              </p>
              <h2 className="mt-2 text-3xl font-bold text-red-500">
                {inactiveEmployees}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Inactive accounts
              </p>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <UserX className="h-6 w-6 text-red-500" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Managers
              </p>
              <h2 className="mt-2 text-3xl font-bold text-violet-600">
                {totalManagers}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Company managers
              </p>
            </div>
            <div className="rounded-xl bg-violet-50 p-3">
              <BriefcaseBusiness className="h-6 w-6 text-violet-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Employee Directory Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#173b70]">
                All Employees
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View employee details, leave balances and employment status.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search name, email or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#173b70] focus:ring-2 focus:ring-blue-100 sm:w-64"
                />
              </div>

              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b70]"
              >
                <option value="all">All Roles</option>
                <option value="employee">Employees</option>
                <option value="manager">Managers</option>
              </select>

              {/* Team Filter */}
              <select
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b70]"
              >
                <option value="all">All Teams</option>

                {teams.map((team) => (
                  <option
                    key={team.team_id}
                    value={team.team_id}
                  >
                    {team.team_name}
                  </option>
                ))}

                <option value="unassigned">Unassigned</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b70]"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="m-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center p-14">
            <RefreshCw className="h-7 w-7 animate-spin text-[#173b70]" />
            <p className="mt-3 text-sm text-slate-500">
              Loading employee information...
            </p>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-14 text-center">
            <div className="rounded-full bg-slate-100 p-4">
              <Users className="h-7 w-7 text-slate-400" />
            </div>
            <p className="mt-3 font-semibold text-slate-700">
              No employees found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Try changing your search or filters.
            </p>
            <button
              onClick={() => {
                setSearchTerm('')
                setStatusFilter('all')
                setRoleFilter('all')
                setTeamFilter('all')
              }}
              className="mt-4 text-sm font-medium text-[#173b70] hover:underline"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    'Employee',
                    'Employee ID',
                    'Designation',
                    'Role',
                    'Joining Date',
                    'Leave Balance',
                    'Status',
                    'Actions',
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.map((employee) => (
                  <tr
                    key={employee.employee_id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-[#173b70]">
                          {employee.full_name
                            .split(' ')
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {employee.full_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {employee.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-600">
                      {employee.employee_code}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {employee.designation || '—'}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          employee.role === 'manager'
                            ? 'bg-violet-100 text-violet-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {employee.role === 'manager' ? 'Manager' : 'Employee'}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(employee.joining_date)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => openBalanceModal(employee)}
                        className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#173b70] transition hover:bg-blue-100"
                      >
                        <Wallet className="h-4 w-4" />
                        View Balance
                      </button>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                          employee.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            employee.is_active
                              ? 'bg-green-600'
                              : 'bg-red-600'
                          }`}
                        />
                        {employee.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(employee)}
                          title="Edit employee"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-[#173b70] transition hover:bg-blue-100"
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* EDIT EMPLOYEE MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="text-lg font-bold text-[#173b70]">
                  Edit Employee
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update employee profile information.
                </p>
              </div>

              <button
                onClick={closeEditModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Close edit employee"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editLoading ? (
              <div className="flex flex-col items-center justify-center p-12">
                <RefreshCw className="h-7 w-7 animate-spin text-[#173b70]" />
                <p className="mt-3 text-sm text-slate-500">
                  Loading employee information...
                </p>
              </div>
            ) : (
              <form onSubmit={handleUpdateEmployee}>
                <div className="space-y-5 p-5">

                  {editError && (
                    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      {editError}
                    </div>
                  )}

                  {successMessage && (
                    <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                      <CheckCircle2 className="h-4 w-4" />
                      {successMessage}
                    </div>
                  )}

                  {editEmployee && (
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">
                        Employee Code
                      </p>
                      <p className="mt-1 font-semibold text-slate-700">
                        {editEmployee.employee_code}
                      </p>
                    </div>
                  )}

                  {/* Full Name */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={formData.full_name}
                        onChange={(e) =>
                          handleFormChange('full_name', e.target.value)
                        }
                        required
                        disabled={saving}
                        className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#173b70] focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
                        placeholder="Enter full name"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          handleFormChange('email', e.target.value)
                        }
                        required
                        disabled={saving}
                        className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#173b70] focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
                        placeholder="Enter email address"
                      />
                    </div>
                  </div>

                  {/* Designation */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Designation
                    </label>
                    <input
                      type="text"
                      value={formData.designation}
                      onChange={(e) =>
                        handleFormChange('designation', e.target.value)
                      }
                      disabled={saving}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#173b70] focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
                      placeholder="Enter designation"
                    />
                  </div>

                  {/* Joining Date */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Joining Date
                    </label>
                    <input
                      type="date"
                      value={formData.joining_date}
                      onChange={(e) =>
                        handleFormChange('joining_date', e.target.value)
                      }
                      disabled={saving}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#173b70] focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
                    />
                  </div>

                  {/* Employee Status */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Employee Status
                    </label>

                    <select
                      value={formData.is_active ? 'active' : 'inactive'}
                      onChange={(e) =>
                        setFormData((previous) => ({
                          ...previous,
                          is_active: e.target.value === 'active',
                        }))
                      }
                      disabled={saving}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b70] focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>

                    <p className="mt-2 text-xs text-slate-500">
                      Change whether this employee's account is active or inactive.
                    </p>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    disabled={saving}
                    className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || editLoading}
                    className="flex items-center justify-center gap-2 rounded-lg bg-[#173b70] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#102e59] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* LEAVE BALANCE MODAL */}
      {showBalanceModal && selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

            <div className="flex items-start justify-between border-b border-slate-200 p-5 sm:p-6">
              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2">
                    <Wallet className="h-5 w-5 text-[#173b70]" />
                  </div>
                  <h2 className="text-lg font-bold text-[#173b70]">
                    Leave Balance
                  </h2>
                </div>

                <p className="mt-2 text-sm font-medium text-slate-700">
                  {selectedEmployee.full_name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedEmployee.employee_code} ·{' '}
                  {selectedEmployee.designation || 'No designation'}
                </p>
              </div>

              <button
                onClick={closeBalanceModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close leave balance"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold text-slate-800">
                    Leave Overview
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Allocated, used and remaining leave days.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-slate-500" />
                  <select
                    value={leaveYear}
                    onChange={(e) =>
                      handleLeaveYearChange(Number(e.target.value))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#173b70]"
                  >
                    {Array.from(
                      { length: 5 },
                      (_, index) => new Date().getFullYear() - index
                    ).map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {balanceLoading && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 p-10">
                  <RefreshCw className="h-7 w-7 animate-spin text-[#173b70]" />
                  <p className="mt-3 text-sm text-slate-500">
                    Loading leave balances...
                  </p>
                </div>
              )}

              {!balanceLoading && balanceError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
                  <AlertCircle className="mx-auto h-7 w-7 text-red-500" />
                  <p className="mt-2 text-sm text-red-600">
                    {balanceError}
                  </p>
                  <button
                    onClick={() =>
                      fetchLeaveBalances(
                        selectedEmployee.employee_id,
                        leaveYear
                      )
                    }
                    className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {!balanceLoading && !balanceError && (
                <>
                  {leaveBalances.length > 0 ? (
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                        <h3 className="text-sm font-semibold text-[#173b70]">
                          Leave Type Details
                        </h3>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[500px] text-left">
                          <thead>
                            <tr className="border-b border-slate-100">
                              {[
                                'Leave Type',
                                'Allocated',
                                'Used',
                                'Available',
                              ].map((heading) => (
                                <th
                                  key={heading}
                                  className="px-4 py-3 text-xs font-semibold uppercase text-slate-500"
                                >
                                  {heading}
                                </th>
                              ))}
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {leaveBalances.map((balance) => (
                              <tr key={balance.leave_type_id}>
                                <td className="px-4 py-4 text-sm font-medium text-slate-700">
                                  {balance.leave_name}
                                </td>
                                <td className="px-4 py-4 text-sm text-slate-600">
                                  {balance.allocated_days}
                                </td>
                                <td className="px-4 py-4 text-sm text-orange-600">
                                  {balance.used_days}
                                </td>
                                <td className="px-4 py-4">
                                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                    {balance.available_days}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 p-10 text-center">
                      <Wallet className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="mt-3 font-medium text-slate-700">
                        No leave balance found
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        No leave balance records are available for {leaveYear}.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-4">
              <button
                onClick={closeBalanceModal}
                className="rounded-lg bg-[#173b70] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#102e59]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default HREmployees