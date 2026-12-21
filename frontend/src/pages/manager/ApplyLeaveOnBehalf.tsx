import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, Send, RefreshCw } from 'lucide-react'

import {
  applyLeaveOnBehalf,
  getAllLeaveTypes,
  getEmployeeLeaveBalances,
  type LeaveType,
  type EmployeeLeaveBalance,
} from '../../services/leaveService'

import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

import {
  getEmployeeCompOffBalance,
  type CompOffBalance,
} from '../../services/compOffService'

import { useAuth } from '../../hooks/useAuth'

type EmployeeWithReportingManager = Employee & {
  reporting_manager_id?: number | null
}

const getToday = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const calculateWorkingDays = (start: string, end: string) => {
  if (!start || !end || end < start) return 0

  let count = 0
  const current = new Date(`${start}T00:00:00`)
  const last = new Date(`${end}T00:00:00`)

  while (current <= last) {
    const day = current.getDay()

    if (day !== 0 && day !== 6) {
      count++
    }

    current.setDate(current.getDate() + 1)
  }

  return count
}

const ApplyLeaveOnBehalf = () => {
  const { user } = useAuth()

  const [employees, setEmployees] = useState<Employee[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [leaveBalances, setLeaveBalances] = useState<EmployeeLeaveBalance[]>([])
  const [compOffBalance, setCompOffBalance] = useState<CompOffBalance | null>(null)

  const [employeeId, setEmployeeId] = useState('')
  const [leaveTypeId, setLeaveTypeId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  const [isHalfDay, setIsHalfDay] = useState(false)
  const [halfDayPeriod, setHalfDayPeriod] = useState<
    'first_half' | 'second_half'
  >('first_half')

  const [loading, setLoading] = useState(true)
  const [balanceLoading, setBalanceLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = async () => {
    if (!user?.employee_id) return

    try {
      setLoading(true)
      setError('')

      const [employeeData, leaveTypeData] = await Promise.all([
        getAllEmployees(),
        getAllLeaveTypes(),
      ])

      setEmployees(
        (employeeData as EmployeeWithReportingManager[]).filter(
          (employee) =>
            employee.is_active &&
            employee.role === 'employee' &&
            employee.reporting_manager_id === user.employee_id
        )
      )

      setLeaveTypes(
        leaveTypeData.filter((type) => {
          const name = type.leave_name
            .trim()
            .toLowerCase()
            .replace(/[-_]/g, ' ')

          return (
            type.is_active &&
            (name === 'casual leave' || name === 'sick leave')
          )
        })
      )
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to load employees and leave types.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [user?.employee_id])

  // Load the selected employee's leave balances.
  useEffect(() => {
    const loadEmployeeBalances = async () => {
      if (!employeeId) {
        setLeaveBalances([])
        setCompOffBalance(null)
        return
      }

      try {
        setBalanceLoading(true)
        setError('')

        const [balances, compOff] = await Promise.all([
          getEmployeeLeaveBalances(Number(employeeId)),
          getEmployeeCompOffBalance(Number(employeeId)),
        ])

        setLeaveBalances(balances)
        setCompOffBalance(compOff)
      } catch (err: any) {
        setLeaveBalances([])
        setCompOffBalance(null)
        setError(
          err.response?.data?.detail ||
          'Unable to load the selected employee’s leave balance.'
        )
      } finally {
        setBalanceLoading(false)
      }
    }

    loadEmployeeBalances()
  }, [employeeId])

  const selectedType = useMemo(
    () =>
      leaveTypes.find(
        (type) => type.leave_type_id === Number(leaveTypeId)
      ),
    [leaveTypes, leaveTypeId]
  )

  const selectedBalance = useMemo(
    () =>
      leaveBalances.find(
        (balance) => balance.leave_type_id === Number(leaveTypeId)
      ),
    [leaveBalances, leaveTypeId]
  )

  const normalizedLeaveName = selectedType?.leave_name
    .trim()
    .toLowerCase()
    .replace(/[-_]/g, ' ')

  const isCasualLeave = normalizedLeaveName === 'casual leave'
  const isSickLeave = normalizedLeaveName === 'sick leave'

  const isSameDate = startDate === endDate

  const isValidHalfDay =
    isHalfDay &&
    isSameDate &&
    startDate !== '' &&
    new Date(`${startDate}T00:00:00`).getDay() !== 0 &&
    new Date(`${startDate}T00:00:00`).getDay() !== 6

  const totalDays = isHalfDay
    ? isValidHalfDay ? 0.5 : 0
    : calculateWorkingDays(startDate, endDate)

  const casualLeaveAvailable = isCasualLeave
    ? Math.max(0, Number(selectedBalance?.available_days ?? 0))
    : Math.max(
        0,
        Number(
          leaveBalances.find((balance) => {
            const matchingType = leaveTypes.find(
              (type) => type.leave_type_id === balance.leave_type_id
            )
            return matchingType?.leave_name
              .trim()
              .toLowerCase()
              .replace(/[-_]/g, ' ') === 'casual leave'
          })?.available_days ?? 0
        )
      )

  const sickLeaveAvailable = Math.max(
    0,
    Number(
      leaveBalances.find((balance) => {
        const matchingType = leaveTypes.find(
          (type) => type.leave_type_id === balance.leave_type_id
        )
        return matchingType?.leave_name
          .trim()
          .toLowerCase()
          .replace(/[-_]/g, ' ') === 'sick leave'
      })?.available_days ?? 0
    )
  )

  const compOffAvailable = Math.max(
    0,
    Number(compOffBalance?.granted_days ?? 0) -
      Number(compOffBalance?.used_days ?? 0)
  )

  // Casual Leave uses available Comp-Off first, then Casual Leave balance.
  const estimatedCompOffUsed = isCasualLeave
    ? Math.min(totalDays, compOffAvailable)
    : 0

  const estimatedCasualLeaveUsed = isCasualLeave
    ? Math.min(
        Math.max(0, totalDays - estimatedCompOffUsed),
        casualLeaveAvailable
      )
    : 0

  // Sick Leave uses only the Sick Leave balance.
  const estimatedSickLeaveUsed = isSickLeave
    ? Math.min(totalDays, sickLeaveAvailable)
    : 0

  const estimatedPaidDays = isCasualLeave
    ? estimatedCompOffUsed + estimatedCasualLeaveUsed
    : isSickLeave
      ? estimatedSickLeaveUsed
      : 0

  const estimatedLOPDays = Math.max(0, totalDays - estimatedPaidDays)

  const resetForm = () => {
    setEmployeeId('')
    setLeaveTypeId('')
    setStartDate('')
    setEndDate('')
    setReason('')
    setIsHalfDay(false)
    setHalfDayPeriod('first_half')
    setLeaveBalances([])
    setCompOffBalance(null)
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!employeeId || !leaveTypeId || !startDate || !endDate) {
      setError('Please fill in all required fields.')
      return
    }

    if (startDate <= getToday()) {
      setError('Start date must be a future date.')
      return
    }

    if (endDate < startDate) {
      setError('End date cannot be before start date.')
      return
    }

    if (new Date(startDate).getFullYear() !== new Date(endDate).getFullYear()) {
      setError('Leave dates must be within the same calendar year.')
      return
    }

    if (isHalfDay && !isSameDate) {
      setError('Half-day leave must be for a single date.')
      return
    }

    if (isHalfDay && !isValidHalfDay) {
      setError('Half-day leave can only be applied on a working day.')
      return
    }

    if (totalDays <= 0) {
      setError('Please select at least one working day.')
      return
    }

    if (balanceLoading) {
      setError('Please wait while the employee balance is loading.')
      return
    }

    try {
      setSubmitting(true)

      await applyLeaveOnBehalf({
        employee_id: Number(employeeId),
        leave_type_id: Number(leaveTypeId),
        start_date: startDate,
        end_date: endDate,
        reason: reason.trim() || null,
        is_half_day: isHalfDay,
        half_day_period: isHalfDay ? halfDayPeriod : null,
      })

      setSuccess(
        'Leave request submitted successfully on behalf of the employee.'
      )

      resetForm()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to submit the leave request.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-center text-slate-500">
        Loading form data...
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Apply Leave on Behalf
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Submit a leave request for an employee in your team.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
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

      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-200 p-5">
          <div className="rounded-lg bg-blue-50 p-3">
            <CalendarDays className="text-blue-700" size={24} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-800">
              Employee Leave Details
            </h2>
            <p className="text-sm text-slate-500">
              Enter the details to submit a leave request.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Select Employee *
            </label>

            <select
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value)
                setLeaveTypeId('')
              }}
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
            >
              <option value="">Choose an employee</option>

              {employees.map((employee) => (
                <option
                  key={employee.employee_id}
                  value={employee.employee_id}
                >
                  {employee.full_name} ({employee.employee_code})
                </option>
              ))}
            </select>

            {employees.length === 0 && (
              <p className="mt-1 text-xs text-amber-600">
                No active employees reporting to you were found.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Leave Type *
            </label>

            <select
              value={leaveTypeId}
              onChange={(e) => {
                setLeaveTypeId(e.target.value)
                setIsHalfDay(false)
                setHalfDayPeriod('first_half')
              }}
              required
              disabled={!employeeId}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 disabled:bg-slate-100"
            >
              <option value="">Choose leave type</option>

              {leaveTypes.map((type) => (
                <option
                  key={type.leave_type_id}
                  value={type.leave_type_id}
                >
                  {type.leave_name}
                </option>
              ))}
            </select>

            {selectedType && (
              <p className="mt-2 text-xs text-slate-500">
                {selectedType.description}
                {selectedType.requires_certificate && (
                  <span className="ml-1 text-amber-600">
                    Medical certificate required
                    {selectedType.certificate_after_days
                      ? ` after ${selectedType.certificate_after_days} days`
                      : ''}.
                  </span>
                )}
              </p>
            )}
          </div>

          {employeeId && leaveTypeId && (
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">
                Employee Leave Balance
              </h3>

              {balanceLoading ? (
                <p className="text-sm text-slate-500">
                  Loading employee balance...
                </p>
              ) : (
                <>
                  {isCasualLeave && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">
                          Available Comp-Off balance
                        </span>
                        <span className="text-lg font-bold text-blue-700">
                          {compOffAvailable} days
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm text-slate-600">
                          Available Casual Leave balance
                        </span>
                        <span className="text-lg font-bold text-blue-700">
                          {casualLeaveAvailable} days
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        Comp-Off will be used first, followed by Casual Leave balance.
                      </p>
                    </>
                  )}

                  {isSickLeave && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">
                        Available Sick Leave balance
                      </span>
                      <span className="text-lg font-bold text-blue-700">
                        {sickLeaveAvailable} days
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Start Date *
              </label>

              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                min={getToday()}
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                End Date *
              </label>

              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate || getToday()}
                required
                disabled={isHalfDay && !!startDate}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 disabled:bg-slate-100"
              />
            </div>
          </div>

          {(isCasualLeave || isSickLeave) && (
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isHalfDay}
                onChange={(e) => {
                  setIsHalfDay(e.target.checked)
                  if (e.target.checked && startDate) {
                    setEndDate(startDate)
                  }
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              Apply for half day
            </label>

            {isHalfDay && (
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Half-Day Period
                </label>

                <select
                  value={halfDayPeriod}
                  onChange={(e) =>
                    setHalfDayPeriod(
                      e.target.value as 'first_half' | 'second_half'
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
                >
                  <option value="first_half">First Half</option>
                  <option value="second_half">Second Half</option>
                </select>
              </div>
            )}
          </div>
          )}

          {startDate && endDate && leaveTypeId && !balanceLoading && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">
                Leave Calculation
              </h3>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Requested days</span>
                  <span className="font-semibold text-slate-800">
                    {totalDays} days
                  </span>
                </div>

                {isCasualLeave && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Comp-Off applied first</span>
                      <span className="font-semibold text-blue-700">
                        {estimatedCompOffUsed} days
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Casual Leave balance applied</span>
                      <span className="font-semibold text-blue-700">
                        {estimatedCasualLeaveUsed} days
                      </span>
                    </div>
                  </>
                )}

                {isSickLeave && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Sick Leave balance applied</span>
                    <span className="font-semibold text-blue-700">
                      {estimatedSickLeaveUsed} days
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-slate-600">Estimated paid days</span>
                  <span className="font-semibold text-green-700">
                    {estimatedPaidDays} days
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-600">Estimated LOP days</span>
                  <span className="font-semibold text-red-600">
                    {estimatedLOPDays} days
                  </span>
                </div>
              </div>

              {estimatedLOPDays > 0 && (
                <p className="mt-3 text-xs text-amber-700">
                  The requested days exceed the available paid balance. The excess days are estimated as LOP.
                </p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                This is an estimate. Balances are updated only after the leave request is approved.
              </p>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Reason
            </label>

            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="Enter the reason for leave..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear
            </button>

            <button
              type="submit"
              disabled={
                submitting ||
                balanceLoading ||
                employees.length === 0 ||
                leaveTypes.length === 0
              }
              className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={16} />
              {submitting ? 'Submitting...' : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ApplyLeaveOnBehalf