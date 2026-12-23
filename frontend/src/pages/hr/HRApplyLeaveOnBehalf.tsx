import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CalendarDays,
  Send,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

import {
  applyLeaveOnBehalf,
  getAllLeaveTypes,
  getEmployeeLeaveBalances,
  type LeaveType,
} from '../../services/leaveService'

import {
  getAllEmployees,
  type Employee,
} from '../../services/employeeService'

import {
  getEmployeeCompOffBalance,
} from '../../services/compOffService'

type BalanceRecord = Record<string, any>

const getToday = () => {
  const today = new Date()

  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const calculateWorkingDays = (start: string, end: string) => {
  if (!start || !end || end < start) return 0

  const current = new Date(`${start}T00:00:00`)
  const last = new Date(`${end}T00:00:00`)

  let days = 0

  while (current <= last) {
    const day = current.getDay()

    if (day !== 0 && day !== 6) {
      days++
    }

    current.setDate(current.getDate() + 1)
  }

  return days
}

const normalizeName = (value: string) =>
  value.toLowerCase().replace(/[\s_-]/g, '')

const getNumber = (value: any): number => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const getBalanceValue = (
  records: any,
  leaveName: string,
  fieldNames: string[],
): number => {
  const list = Array.isArray(records)
    ? records
    : Array.isArray(records?.balances)
      ? records.balances
      : Array.isArray(records?.data)
        ? records.data
        : []

  const matchingRecord = list.find((record: BalanceRecord) => {
    const name =
      record.leave_name ||
      record.leave_type_name ||
      record.leave_type ||
      record.name ||
      ''

    return normalizeName(String(name)) === normalizeName(leaveName)
  })

  if (!matchingRecord) return 0

  for (const field of fieldNames) {
    if (matchingRecord[field] !== undefined && matchingRecord[field] !== null) {
      return getNumber(matchingRecord[field])
    }
  }

  return 0
}

const getCompOffAvailable = (balance: any): number => {
  if (balance === null || balance === undefined) return 0

  if (typeof balance === 'number' || typeof balance === 'string') {
    return getNumber(balance)
  }

  const data = balance.data || balance

  const possibleFields = [
    'available_days',
    'available_balance',
    'remaining_days',
    'balance',
    'available',
    'total_available',
  ]

  for (const field of possibleFields) {
    if (data[field] !== undefined && data[field] !== null) {
      return getNumber(data[field])
    }
  }

  return 0
}

const HRApplyLeaveOnBehalf = () => {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])

  const [employeeId, setEmployeeId] = useState('')
  const [leaveTypeId, setLeaveTypeId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  const [isHalfDay, setIsHalfDay] = useState(false)
  const [halfDayPeriod, setHalfDayPeriod] = useState('first_half')

  const [leaveBalances, setLeaveBalances] = useState<any>(null)
  const [compOffBalance, setCompOffBalance] = useState(0)
  const [balanceLoading, setBalanceLoading] = useState(false)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const today = getToday()

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [employeeData, leaveTypeData] = await Promise.all([
        getAllEmployees(),
        getAllLeaveTypes(),
      ])

      // HR can apply leave for active employees and managers.
      // HR accounts and inactive accounts are excluded.
      setEmployees(
        employeeData.filter(
          (employee) =>
            employee.is_active &&
            (employee.role === 'employee' || employee.role === 'manager')
        )
      )

      // Exclude Earned Leave because it is not part of the company policy.
      // Comp-Off is handled separately through the Comp-Off balance.
      setLeaveTypes(
        leaveTypeData.filter((type) => {
          const name = normalizeName(type.leave_name)

          return (
            type.is_active &&
            name !== 'earnedleave' &&
            name !== 'el' &&
            name !== 'compoff'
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
  }, [])

  const selectedEmployee = useMemo(
    () =>
      employees.find(
        (employee) => employee.employee_id === Number(employeeId)
      ),
    [employees, employeeId]
  )

  const selectedType = useMemo(
    () =>
      leaveTypes.find(
        (type) => type.leave_type_id === Number(leaveTypeId)
      ),
    [leaveTypes, leaveTypeId]
  )

  // Load the selected employee's leave balances.
  useEffect(() => {
    if (!employeeId) {
      setLeaveBalances(null)
      setCompOffBalance(0)
      return
    }

    let cancelled = false

    const loadBalances = async () => {
      try {
        setBalanceLoading(true)
        setLeaveBalances(null)
        setCompOffBalance(0)

        const [leaveBalanceData, compOffData] = await Promise.all([
          getEmployeeLeaveBalances(Number(employeeId)),
          getEmployeeCompOffBalance(Number(employeeId)),
        ])

        if (!cancelled) {
          setLeaveBalances(leaveBalanceData)
          setCompOffBalance(getCompOffAvailable(compOffData))
        }
      } catch (err: any) {
        if (!cancelled) {
          setLeaveBalances(null)
          setCompOffBalance(0)
          setError(
            err.response?.data?.detail ||
            'Unable to load the selected person’s leave balances.'
          )
        }
      } finally {
        if (!cancelled) {
          setBalanceLoading(false)
        }
      }
    }

    loadBalances()

    return () => {
      cancelled = true
    }
  }, [employeeId])

  const casualLeaveAvailable = getBalanceValue(
    leaveBalances,
    'Casual Leave',
    ['remaining_days', 'available_days', 'balance', 'available_balance']
  )

  const sickLeaveAvailable = getBalanceValue(
    leaveBalances,
    'Sick Leave',
    ['remaining_days', 'available_days', 'balance', 'available_balance']
  )

  const isCasualLeave =
    selectedType &&
    normalizeName(selectedType.leave_name) === 'casualleave'

  const isSickLeave =
    selectedType &&
    normalizeName(selectedType.leave_name) === 'sickleave'

  const workingDays = calculateWorkingDays(startDate, endDate)

  const requestedDays = isHalfDay
    ? 0.5
    : workingDays

  let compOffUsed = 0
  let casualLeaveUsed = 0
  let sickLeaveUsed = 0
  let paidDays = 0
  let lopDays = 0

  if (isCasualLeave) {
    compOffUsed = Math.min(compOffBalance, requestedDays)

    const remainingAfterCompOff = Math.max(
      0,
      requestedDays - compOffUsed
    )

    casualLeaveUsed = Math.min(
      casualLeaveAvailable,
      remainingAfterCompOff
    )

    paidDays = compOffUsed + casualLeaveUsed
    lopDays = Math.max(0, requestedDays - paidDays)
  } else if (isSickLeave) {
    sickLeaveUsed = Math.min(
      sickLeaveAvailable,
      requestedDays
    )

    paidDays = sickLeaveUsed
    lopDays = Math.max(0, requestedDays - paidDays)
  }

  const isValidHalfDay = () => {
    if (!isHalfDay) return true

    if (!startDate || !endDate) return false
    if (startDate !== endDate) return false

    const date = new Date(`${startDate}T00:00:00`)
    const day = date.getDay()

    return day !== 0 && day !== 6
  }

  const resetForm = () => {
    setEmployeeId('')
    setLeaveTypeId('')
    setStartDate('')
    setEndDate('')
    setReason('')
    setIsHalfDay(false)
    setHalfDayPeriod('first_half')
    setLeaveBalances(null)
    setCompOffBalance(0)
    setError('')
    setSuccess('')
  }

  const handleEmployeeChange = (value: string) => {
    setEmployeeId(value)
    setLeaveTypeId('')
    setIsHalfDay(false)
    setStartDate('')
    setEndDate('')
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!employeeId || !leaveTypeId || !startDate || !endDate) {
      setError('Please fill in all required fields.')
      return
    }

    if (startDate <= today) {
      setError('Leave start date must be a future date.')
      return
    }

    if (endDate < startDate) {
      setError('End date cannot be before start date.')
      return
    }

    const startYear = new Date(`${startDate}T00:00:00`).getFullYear()
    const endYear = new Date(`${endDate}T00:00:00`).getFullYear()

    if (startYear !== endYear) {
      setError('Leave dates must be within the same calendar year.')
      return
    }

    if (!isValidHalfDay()) {
      setError(
        'Half-day leave must be for one working day only.'
      )
      return
    }

    if (workingDays === 0) {
      setError('Please select at least one working day.')
      return
    }

    if (balanceLoading) {
      setError('Please wait while leave balances are loading.')
      return
    }

    if (!selectedType) {
      setError('Please select a valid leave type.')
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
        half_day_period: isHalfDay
          ? (halfDayPeriod as 'first_half' | 'second_half')
          : null,
      })

      setSuccess(
        `Leave request submitted successfully for ${selectedEmployee?.full_name}.`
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
            Submit leave requests for employees and managers across the company.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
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
              Leave Details
            </h2>

            <p className="text-sm text-slate-500">
              Enter the employee or manager and leave details.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {/* Employee selection */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Select Employee or Manager *
            </label>

            <select
              value={employeeId}
              onChange={(e) => handleEmployeeChange(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
            >
              <option value="">Choose an employee or manager</option>

              {employees.map((employee) => (
                <option
                  key={employee.employee_id}
                  value={employee.employee_id}
                >
                  {employee.full_name} ({employee.employee_code}) -{' '}
                  {employee.role}
                </option>
              ))}
            </select>

            {employees.length === 0 && (
              <p className="mt-1 text-xs text-amber-600">
                No active employees or managers found.
              </p>
            )}
          </div>

          {/* Leave balances */}

          {employeeId && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">
                  Leave Balance
                </h3>

                {balanceLoading && (
                  <span className="text-xs text-slate-500">
                    Loading balances...
                  </span>
                )}
              </div>

              {balanceLoading ? (
                <div className="py-3 text-sm text-slate-500">
                  Fetching leave balances...
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <p className="text-xs text-slate-500">
                      Casual Leave
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-800">
                      {casualLeaveAvailable}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        days
                      </span>
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <p className="text-xs text-slate-500">
                      Sick Leave
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-800">
                      {sickLeaveAvailable}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        days
                      </span>
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <p className="text-xs text-slate-500">
                      Comp-Off
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-800">
                      {compOffBalance}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        days
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Leave type */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Leave Type *
            </label>

            <select
              value={leaveTypeId}
              onChange={(e) => setLeaveTypeId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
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
                      : ''}
                    .
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Date selection */}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Start Date *
              </label>

              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)
                  setIsHalfDay(false)
                }}
                min={today}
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
                onChange={(e) => {
                  setEndDate(e.target.value)
                  setIsHalfDay(false)
                }}
                min={startDate || today}
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Half-day leave */}

          {(isCasualLeave || isSickLeave) && (
            <div className="rounded-lg border border-slate-200 p-4">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isHalfDay}
                  onChange={(e) => setIsHalfDay(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />

                <span className="text-sm font-medium text-slate-700">
                  Apply for half-day leave
                </span>
              </label>

              {isHalfDay && (
                <div className="mt-4">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Half-Day Period
                  </label>

                  <select
                    value={halfDayPeriod}
                    onChange={(e) => setHalfDayPeriod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
                  >
                    <option value="first_half">
                      First Half
                    </option>

                    <option value="second_half">
                      Second Half
                    </option>
                  </select>

                  <p className="mt-2 text-xs text-slate-500">
                    Half-day leave must be for a single working day.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Leave calculation */}

          {employeeId && leaveTypeId && startDate && endDate && (
            <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Clock size={17} className="text-blue-700" />

                <h3 className="text-sm font-semibold text-slate-800">
                  Leave Calculation
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Working Days
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-800">
                    {requestedDays}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Paid Days
                  </p>
                  <p className="mt-1 text-lg font-bold text-green-700">
                    {paidDays}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Comp-Off Used
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-800">
                    {compOffUsed}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    LOP Days
                  </p>
                  <p className="mt-1 text-lg font-bold text-red-600">
                    {lopDays}
                  </p>
                </div>
              </div>

              {isCasualLeave && (
                <p className="mt-3 text-xs text-slate-600">
                  Comp-Off is used first, followed by Casual Leave.
                </p>
              )}

              {isSickLeave && (
                <p className="mt-3 text-xs text-slate-600">
                  Sick Leave balance is used for this request.
                </p>
              )}

              {!isCasualLeave && !isSickLeave && (
                <p className="mt-3 text-xs text-slate-600">
                  The final leave balance calculation is subject to the selected leave type's company policy.
                </p>
              )}
            </div>
          )}

          {/* Reason */}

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

          {/* Actions */}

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
                employees.length === 0 ||
                leaveTypes.length === 0 ||
                balanceLoading
              }
              className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={16} />

              {submitting
                ? 'Submitting...'
                : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default HRApplyLeaveOnBehalf