
import { useEffect, useMemo, useState } from 'react'
import {
  getAllattendance,
  type attendance,
} from '../../services/attendanceService'
import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'
import attendanceModal from './attendanceModal'

function Teamattendance() {
  const [attendance, setattendance] = useState<attendance[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedattendance, setSelectedattendance] =
    useState<attendance | null>(null)

  const fetchattendanceData = async () => {
    try {
      setError('')
      setLoading(true)

      const [attendanceData, employeeData] = await Promise.all([
        getAllattendance(),
        getAllEmployees(),
      ])

      setattendance(attendanceData)
      setEmployees(
        employeeData.filter(
          (employee) =>
            employee.role === 'employee' && employee.is_active
        )
      )
    } catch (err) {
      console.error('Error loading attendance:', err)
      setError('Unable to load attendance records. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchattendanceData()
  }, [])

  const employeeattendance = useMemo(() => {
    return attendance.filter(
      (record) =>
        record.attendance_date?.slice(0, 10) === selectedDate
    )
  }, [attendance, selectedDate])

  const filteredattendance = useMemo(() => {
    return employeeattendance.filter((record) => {
      const employee = employees.find(
        (item) => item.employee_id === record.employee_id
      )

      const search = searchTerm.toLowerCase()

      return (
        employee?.full_name.toLowerCase().includes(search) ||
        employee?.employee_code.toLowerCase().includes(search)
      )
    })
  }, [employeeattendance, employees, searchTerm])

  const presentCount = employeeattendance.filter((record) =>
    ['present', 'late', 'half_day'].includes(record.status.toLowerCase())
  ).length

  const absentCount = employeeattendance.filter(
    (record) => record.status.toLowerCase() === 'absent'
  ).length

  const notMarkedCount = Math.max(
    employees.length - employeeattendance.length,
    0
  )

  const openAddModal = () => {
    setSelectedattendance(null)
    setIsModalOpen(true)
  }

  const openEditModal = (record: attendance) => {
    setSelectedattendance(record)
    setIsModalOpen(true)
  }

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'present':
        return 'bg-green-100 text-green-700'
      case 'late':
        return 'bg-amber-100 text-amber-700'
      case 'half_day':
        return 'bg-orange-100 text-orange-700'
      case 'absent':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-slate-100 text-slate-600'
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Team attendance
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor daily attendance of your team members.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchattendanceData}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Refresh
          </button>

          <button
            onClick={openAddModal}
            className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            + Mark attendance
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Employees</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-800">
            {employees.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Present</p>
          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {presentCount}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">absent</p>
          <h2 className="mt-2 text-3xl font-bold text-red-500">
            {absentCount}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Not Marked</p>
          <h2 className="mt-2 text-3xl font-bold text-amber-600">
            {notMarkedCount}
          </h2>
        </div>
      </div>

      {/* attendance Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Daily attendance
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              attendance records for the selected date.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-700"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search employee..."
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-700"
            />
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading attendance...
          </div>
        ) : filteredattendance.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No attendance records found for this date.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Employee
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Employee Code
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Check In
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Check Out
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredattendance.map((record) => {
                  const employee = employees.find(
                    (item) => item.employee_id === record.employee_id
                  )

                  return (
                    <tr
                      key={record.attendance_id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 text-sm font-medium text-slate-800">
                        {employee?.full_name || `Employee #${record.employee_id}`}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {employee?.employee_code || '—'}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {record.check_in || '—'}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {record.check_out || '—'}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(record.status)}`}
                        >
                          {record.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => openEditModal(record)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredattendance.length > 0 && (
          <div className="border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
            Showing {filteredattendance.length} attendance records
          </div>
        )}
      </div>

      {/* Mark / Edit attendance Modal */}
      <attendanceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={fetchattendanceData}
        employees={employees}
        selectedattendance={selectedattendance}
        selectedDate={selectedDate}
      />
    </div>
  )
}

export default Teamattendance;