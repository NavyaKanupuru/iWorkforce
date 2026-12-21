import { useEffect, useMemo, useState } from 'react'
import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

function TeamMembers() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load employees from the backend
  const fetchEmployees = async () => {
    try {
      setError('')
      setLoading(true)

      const data = await getAllEmployees()

      // Show only employees, not managers or HR
      setEmployees(data.filter((employee) => employee.role === 'employee'))
    } catch (err) {
      console.error('Error fetching employees:', err)
      setError('Unable to load team members. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEmployees()
  }, [])

  // Search employees by name, email or employee code
  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const search = searchTerm.toLowerCase()

      return (
        employee.full_name.toLowerCase().includes(search) ||
        employee.email.toLowerCase().includes(search) ||
        employee.employee_code.toLowerCase().includes(search)
      )
    })
  }, [employees, searchTerm])

  const activeEmployees = employees.filter(
    (employee) => employee.is_active
  ).length

  const inactiveEmployees = employees.filter(
    (employee) => !employee.is_active
  ).length

  return (
    <div className="space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Team Members
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View and manage employees in your team.
        </p>
      </div>

      {/* Employee Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Employees</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-800">
            {employees.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Employees</p>
          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {activeEmployees}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Inactive Employees</p>
          <h2 className="mt-2 text-3xl font-bold text-red-500">
            {inactiveEmployees}
          </h2>
        </div>
      </div>

      {/* Employee List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Employee List
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              All employees assigned to your team.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-700 sm:w-64"
            />

            <button
              onClick={fetchEmployees}
              disabled={loading}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading employees...
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-slate-600">
              No employees found.
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Try another search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Employee
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Employee Code
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Designation
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Joining Date
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.map((employee) => (
                  <tr
                    key={employee.employee_id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800">
                        {employee.full_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {employee.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {employee.employee_code}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {employee.designation || '—'}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {employee.joining_date
                        ? new Date(employee.joining_date).toLocaleDateString()
                        : '—'}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          employee.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {employee.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredEmployees.length > 0 && (
          <div className="border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
            Showing {filteredEmployees.length} of {employees.length} employees
          </div>
        )}
      </div>
    </div>
  )
}

export default TeamMembers