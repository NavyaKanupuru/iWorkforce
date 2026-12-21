
import { useEffect, useState } from 'react'
import {
  markattendance,
  updateattendance,
  type attendance,
} from '../../services/attendanceService'
import type { Employee } from '../../services/employeeService'

interface attendanceModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
  employees: Employee[]
  selectedattendance: attendance | null
  selectedDate: string
}

function attendanceModal({
  isOpen,
  onClose,
  onSaved,
  employees,
  selectedattendance,
  selectedDate,
}: attendanceModalProps) {
  const isEditing = selectedattendance !== null

  const [employeeId, setEmployeeId] = useState('')
  const [attendanceDate, setattendanceDate] = useState(selectedDate)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [status, setStatus] = useState<
    'present' | 'late' | 'half_day' | 'absent'
  >('present')
  const [remark, setRemark] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return

    if (selectedattendance) {
      setEmployeeId(String(selectedattendance.employee_id))
      setattendanceDate(
        selectedattendance.attendance_date.slice(0, 10)
      )
      setCheckIn(
        selectedattendance.check_in
          ? selectedattendance.check_in.slice(0, 16)
          : ''
      )
      setCheckOut(
        selectedattendance.check_out
          ? selectedattendance.check_out.slice(0, 16)
          : ''
      )
      setStatus(
        selectedattendance.status as
          | 'present'
          | 'late'
          | 'half_day'
          | 'absent'
      )
      setRemark(selectedattendance.remark || '')
    } else {
      setEmployeeId('')
      setattendanceDate(selectedDate)
      setCheckIn('')
      setCheckOut('')
      setStatus('present')
      setRemark('')
    }

    setError('')
  }, [isOpen, selectedattendance, selectedDate])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const toISODateTime = (value: string) =>
      value ? new Date(value).toISOString() : null

    try {
      if (isEditing && selectedattendance) {
        await updateattendance(selectedattendance.attendance_id, {
          check_in: toISODateTime(checkIn),
          check_out: toISODateTime(checkOut),
          status,
          remark: remark || null,
        })
      } else {
        await markattendance({
          employee_id: Number(employeeId),
          attendance_date: attendanceDate,
          check_in: toISODateTime(checkIn),
          check_out: toISODateTime(checkOut),
          status,
          remark: remark || null,
        })
      }

      onSaved()
      onClose()
    } catch (err) {
      const apiError = err as {
        response?: { data?: { detail?: string } }
      }

      setError(
        apiError.response?.data?.detail ||
          'Unable to save attendance. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-800">
              {isEditing ? 'Edit attendance' : 'Mark attendance'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isEditing
                ? 'Update the attendance record.'
                : 'Enter employee attendance details.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-2xl text-slate-400 hover:text-slate-700"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEditing && (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Employee *
                </label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option
                      key={employee.employee_id}
                      value={employee.employee_id}
                    >
                      {employee.full_name} ({employee.employee_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  attendance Date *
                </label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setattendanceDate(e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Check-in Time
            </label>
            <input
              type="datetime-local"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Check-out Time
            </label>
            <input
              type="datetime-local"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              attendance Status *
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(
                  e.target.value as
                    | 'present'
                    | 'late'
                    | 'half_day'
                    | 'absent'
                )
              }
              className={inputClass}
              required
            >
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="half_day">Half Day</option>
              <option value="absent">absent</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Remarks
            </label>
            <textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Enter remarks (optional)"
              rows={3}
              className={inputClass}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {loading
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Mark attendance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default attendanceModal