
import { useEffect, useState, useRef } from 'react'
import type { FormEvent } from 'react'
import {
  CalendarDays,
  FileText,
  Send,
  ShieldCheck,
  Paperclip,
  Info,
  CheckCircle2,
} from 'lucide-react'

import {
  applyLeave,
  getAllLeaveTypes,
  getMyLeaveBalance,
  uploadMedicalCertificate,
} from '../../services/leaveService'

import type {
  LeaveType,
  EmployeeLeaveBalance,
} from '../../services/leaveService'

import { getEmployeeCompOffBalance } from '../../services/compOffService'

import type {
  CompOffBalance,
} from '../../services/compOffService'

import { useAuth } from '../../hooks/useAuth'

const EmployeeApplyLeave = () => {
  const { user } = useAuth()

  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [leaveBalances, setLeaveBalances] = useState<EmployeeLeaveBalance[]>([])
  const [compOffBalance, setCompOffBalance] = useState<CompOffBalance | null>(null)

  const [leaveTypeId, setLeaveTypeId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')
  const [certificate, setCertificate] = useState<File | null>(null)

  const [isHalfDay, setIsHalfDay] = useState(false)
  const [halfDayPeriod, setHalfDayPeriod] = useState<
    'first_half' | 'second_half' | ''
  >('')

  const [loading, setLoading] = useState(true)
  const [balanceLoading, setBalanceLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const alertRef = useRef<HTMLDivElement>(null)

  // Load data when the logged-in employee is available
  useEffect(() => {
    if (user?.employee_id) {
      console.log('Logged-in Employee ID:', user.employee_id)

      loadLeaveTypes()
      loadLeaveBalances()
    }
  }, [user?.employee_id])

  useEffect(() => {
    if (success && alertRef.current) {
      alertRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }, [success])

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess('')
      }, 5000)

      return () => clearTimeout(timer)
    }
  }, [success])

  // Load active leave types
  const loadLeaveTypes = async () => {
    try {
      setLoading(true)

      const data = await getAllLeaveTypes()

      const supportedLeaveTypes = data.filter((item) => {
        const name = item.leave_name.toLowerCase().replace(/-/g, ' ').trim()

        return (
          item.is_active &&
          (name === 'casual leave' || name === 'sick leave')
        )
      })

      setLeaveTypes(supportedLeaveTypes)
    } catch (err: any) {
      console.error('Unable to load leave types:', err)

      setError(
        err.response?.data?.detail || 'Unable to load leave types.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Load regular leave balance and Comp-Off balance separately
  const loadLeaveBalances = async () => {
    setBalanceLoading(true)

    try {
      console.log('Logged-in Employee:', user)

      const data = await getMyLeaveBalance()

      console.log('Employee Leave Balance API Response:', data)

      if (Array.isArray(data)) {
        setLeaveBalances(data)
      } else {
        console.error('Invalid leave balance response:', data)
        setLeaveBalances([])
      }
    } catch (err: any) {
      console.error(
        'Unable to load regular leave balances:',
        err.response?.data || err
      )

      setLeaveBalances([])
    }

    try {
      if (user?.employee_id) {
        const compOffData = await getEmployeeCompOffBalance(
          user.employee_id
        )

        console.log('Employee Comp-Off Balance:', compOffData)

        setCompOffBalance(compOffData)
      }
    } catch (err: any) {
      console.error(
        'Unable to load Comp-Off balance:',
        err.response?.data || err
      )

      setCompOffBalance(null)
    } finally {
      setBalanceLoading(false)
    }
  }

  // Find Casual Leave balance
  const casualLeave = leaveBalances.find(
    (item) =>
      item.leave_name.toLowerCase().replace(/-/g, ' ').trim() ===
      'casual leave'
  )

  // Find Sick Leave balance
  const sickLeave = leaveBalances.find(
    (item) =>
      item.leave_name.toLowerCase().replace(/-/g, ' ').trim() ===
      'sick leave'
  )

  // Find selected leave type
  const selectedLeaveType = leaveTypes.find(
    (item) => String(item.leave_type_id) === leaveTypeId
  )

  const selectedLeaveName = selectedLeaveType?.leave_name
    .toLowerCase()
    .replace(/-/g, ' ')
    .trim()

  const isCasualLeave = selectedLeaveName === 'casual leave'
  const isSickLeave = selectedLeaveName === 'sick leave'

  const supportsHalfDay = isCasualLeave || isSickLeave

  // Available regular leave balances
  const casualLeaveAvailable = Math.max(
    0,
    Number(casualLeave?.available_days ?? 0)
  )

  const sickLeaveAvailable = Math.max(
    0,
    Number(sickLeave?.available_days ?? 0)
  )

  // Calculate Monday-Friday working days
  const calculateWorkingDays = (start: string, end: string) => {
    if (!start || !end || end < start) return 0

    const current = new Date(`${start}T00:00:00`)
    const last = new Date(`${end}T00:00:00`)

    let count = 0

    while (current <= last) {
      const day = current.getDay()

      if (day !== 0 && day !== 6) {
        count++
      }

      current.setDate(current.getDate() + 1)
    }

    return count
  }

  // Calculate requested leave days
  const totalDays = isHalfDay
    ? startDate && endDate === startDate
      ? 0.5
      : 0
    : calculateWorkingDays(startDate, endDate)

  // Comp-Off available balance
  const compOffAvailable = Math.max(
    0,
    Number(compOffBalance?.granted_days || 0) -
      Number(compOffBalance?.used_days || 0)
  )

  // Casual Leave uses Comp-Off first
  const casualCompOffDaysUsed = isCasualLeave
    ? Math.min(totalDays, compOffAvailable)
    : 0

  const casualLeaveDaysUsed = isCasualLeave
    ? Math.min(
        Math.max(0, totalDays - casualCompOffDaysUsed),
        casualLeaveAvailable
      )
    : 0

  // Sick Leave uses Sick Leave balance only
  const sickLeaveDaysUsed = isSickLeave
    ? Math.min(totalDays, sickLeaveAvailable)
    : 0

  const estimatedPaidDays = isCasualLeave
    ? casualCompOffDaysUsed + casualLeaveDaysUsed
    : isSickLeave
      ? sickLeaveDaysUsed
      : 0

  const estimatedLopDays = Math.max(0, totalDays - estimatedPaidDays)

  // Medical certificate requirement
  const certificateRequired =
    !!selectedLeaveType?.requires_certificate &&
    selectedLeaveType.certificate_after_days !== null &&
    totalDays > selectedLeaveType.certificate_after_days

  // Today's date in YYYY-MM-DD format
  const today = () => {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
  }

  // Reset form
  const resetForm = () => {
    setLeaveTypeId('')
    setStartDate('')
    setEndDate('')
    setReason('')
    setCertificate(null)
    setIsHalfDay(false)
    setHalfDayPeriod('')

    const fileInput = document.getElementById(
      'medical-certificate'
    ) as HTMLInputElement | null

    if (fileInput) {
      fileInput.value = ''
    }
  }

  // Submit leave request
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!leaveTypeId || !startDate || !endDate) {
      setError('Please fill in all required fields.')
      return
    }

    if (startDate <= today()) {
      setError('Leave must start from tomorrow or a future date.')
      return
    }

    if (endDate < startDate) {
      setError('End date cannot be before the start date.')
      return
    }

    if (startDate.substring(0, 4) !== endDate.substring(0, 4)) {
      setError('Leave requests must be within the same calendar year.')
      return
    }

    if (isHalfDay) {
      if (!supportsHalfDay) {
        setError(
          'Half-day leave is available only for Casual Leave and Sick Leave.'
        )
        return
      }

      if (startDate !== endDate) {
        setError('Half-day leave must be requested for a single date.')
        return
      }

      if (!halfDayPeriod) {
        setError('Please select First Half or Second Half.')
        return
      }

      const selectedDate = new Date(`${startDate}T00:00:00`)
      const day = selectedDate.getDay()

      if (day === 0 || day === 6) {
        setError('Half-day leave can only be requested on working days.')
        return
      }
    }

    if (totalDays === 0) {
      setError('Please select at least one working day.')
      return
    }

    if (certificateRequired && !certificate) {
      setError('Please upload your medical certificate.')
      return
    }

    if (certificate) {
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
      ]

      if (!allowedTypes.includes(certificate.type)) {
        setError('Only PDF, JPG, JPEG and PNG files are allowed.')
        return
      }

      if (certificate.size > 5 * 1024 * 1024) {
        setError('Certificate size cannot exceed 5 MB.')
        return
      }
    }

    try {
      setSubmitting(true)

      const createdRequest = await applyLeave({
        leave_type_id: Number(leaveTypeId),
        start_date: startDate,
        end_date: endDate,
        total_days: totalDays,
        reason: reason.trim(),
        is_half_day: isHalfDay,
        half_day_period:
          isHalfDay &&
          (halfDayPeriod === 'first_half' || halfDayPeriod === 'second_half')
            ? halfDayPeriod
            : null,
      })

      if (certificate) {
        try {
          await uploadMedicalCertificate(
            createdRequest.leave_request_id,
            certificate
          )
        } catch (uploadError: any) {
          setSuccess(
            'Leave request submitted, but certificate upload failed. Please upload it from your leave requests.'
          )

          setError(
            uploadError.response?.data?.detail ||
              'Certificate upload failed.'
          )

          return
        }
      }

      setSuccess('Your leave request has been submitted successfully.')

      resetForm()

      await loadLeaveBalances()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Unable to submit your leave request.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Clear form
  const clearForm = () => {
    resetForm()
    setError('')
    setSuccess('')
  }

  // Regular leave balance card
  const LeaveBalanceCard = ({
    title,
    balance,
    color,
  }: {
    title: string
    balance: EmployeeLeaveBalance | undefined
    color: string
  }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className={`mt-2 text-3xl font-bold ${color}`}>
            {balanceLoading
              ? '...'
              : balance
                ? Number(balance.available_days)
                    .toFixed(2)
                    .replace(/\.?0+$/, '')
                : '—'}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Available days
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-[#15396B]">
          <CalendarDays size={23} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
        <div>
          <p className="text-xs text-slate-500">Allocated</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {balance ? balance.allocated_days : '—'}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Used</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {balance ? balance.used_days : '—'}
          </p>
        </div>
      </div>
    </div>
  )

  // Comp-Off balance card
  const CompOffBalanceCard = () => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Comp-Off
          </p>

          <p className="mt-2 text-3xl font-bold text-violet-700">
            {balanceLoading
              ? '...'
              : compOffBalance
                ? compOffAvailable.toFixed(2).replace(/\.?0+$/, '')
                : '0'}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Available days
          </p>
        </div>

        <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
          <CalendarDays size={23} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
        <div>
          <p className="text-xs text-slate-500">Granted</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {compOffBalance
              ? Number(compOffBalance.granted_days).toFixed(2)
              : '—'}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Used</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {compOffBalance
              ? Number(compOffBalance.used_days).toFixed(2)
              : '—'}
          </p>
        </div>
      </div>
    </div>
  )

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Apply Leave
        </h1>

        <p className="mt-2 text-sm text-slate-500 sm:text-base">
          Take the time you need. Submit a leave request for approval.
        </p>
      </div>

      {/* Leave Balance Cards */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-slate-800">
          Your Leave Balance
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <LeaveBalanceCard
            title="Casual Leave"
            balance={casualLeave}
            color="text-blue-700"
          />

          <LeaveBalanceCard
            title="Sick Leave"
            balance={sickLeave}
            color="text-emerald-700"
          />

          <CompOffBalanceCard />
        </div>

        {!balanceLoading && !casualLeave && !sickLeave && (
          <p className="mt-2 text-xs text-amber-600">
            No regular leave balance records are available for this year.
            Please contact HR to verify your leave allocation.
          </p>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <Info size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div
          ref={alertRef}
          className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.55fr_1fr]">

        {/* Leave Application Form */}
        <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-200 px-6 py-5 sm:px-7">
            <h2 className="text-lg font-semibold text-slate-900">
              Leave request
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your manager will review this request.
            </p>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading leave types...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-7">

              {/* Leave Type */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Leave type <span className="text-red-500">*</span>
                </label>

                <select
                  value={leaveTypeId}
                  onChange={(e) => {
                    setLeaveTypeId(e.target.value)
                    setCertificate(null)
                    setIsHalfDay(false)
                    setHalfDayPeriod('')
                  }}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/10"
                >
                  <option value="">Select leave type</option>

                  {leaveTypes.map((type) => (
                    <option
                      key={type.leave_type_id}
                      value={type.leave_type_id}
                    >
                      {type.leave_name}
                    </option>
                  ))}
                </select>

                {selectedLeaveType && (
                  <p className="mt-2 text-xs text-slate-500">
                    {selectedLeaveType.description ||
                      `Default allowance: ${selectedLeaveType.default_days} days`}
                  </p>
                )}
              </div>

              {/* Leave Duration */}
              {supportsHalfDay && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Leave duration
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsHalfDay(false)
                        setHalfDayPeriod('')
                      }}
                      className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
                        !isHalfDay
                          ? 'border-[#15396B] bg-blue-50 text-[#15396B]'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Full Day
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsHalfDay(true)
                        setHalfDayPeriod('')
                        if (startDate) setEndDate(startDate)
                      }}
                      className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
                        isHalfDay
                          ? 'border-[#15396B] bg-blue-50 text-[#15396B]'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Half Day
                    </button>
                  </div>

                  {isHalfDay && (
                    <div className="mt-4">
                      <label className="mb-2 block text-sm font-medium text-slate-700">
                        Select half-day period
                      </label>

                      <select
                        value={halfDayPeriod}
                        onChange={(e) =>
                          setHalfDayPeriod(
                            e.target.value as 'first_half' | 'second_half' | ''
                          )
                        }
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/10"
                      >
                        <option value="">Select period</option>
                        <option value="first_half">First Half</option>
                        <option value="second_half">Second Half</option>
                      </select>
                    </div>
                  )}

                  <p className="mt-2 text-xs text-slate-500">
                    Half-day leave is available for Casual Leave and Sick Leave.
                  </p>
                </div>
              )}

              {/* Date Selection */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Start date <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="date"
                    value={startDate}
                    min={today()}
                    onChange={(e) => {
                      setStartDate(e.target.value)

                      if (isHalfDay) {
                        setEndDate(e.target.value)
                      }
                    }}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/10"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    End date <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="date"
                    value={endDate}
                    min={startDate || today()}
                    onChange={(e) => setEndDate(e.target.value)}
                    disabled={isHalfDay}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/10 disabled:cursor-not-allowed disabled:bg-slate-100"
                  />
                </div>
              </div>

              {/* Working Days */}
              {(startDate || endDate) && (
                <div className="flex items-center justify-between gap-4 rounded-lg border border-blue-100 bg-blue-50/70 p-4">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Total Applying Leave days
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {isHalfDay
                        ? 'Half-day request'
                        : 'Saturdays and Sundays excluded'}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-2xl font-bold text-[#15396B]">
                      {totalDays.toFixed(2).replace(/\.?0+$/, '')}
                    </p>

                    <p className="text-xs text-slate-500">
                      {totalDays === 0.5
                        ? 'Half Day'
                        : totalDays === 1
                          ? 'Day'
                          : 'Days'}
                    </p>
                  </div>
                </div>
              )}

              {/* Leave Balance Calculation */}
              {(isCasualLeave || isSickLeave) &&
                startDate &&
                endDate &&
                totalDays > 0 && (
                  <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        Leave Balance Calculation
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Estimated calculation for {selectedLeaveType?.leave_name}.
                        Actual balances change only after approval.
                      </p>
                    </div>

                    {balanceLoading ? (
                      <p className="text-sm text-slate-500">
                        Calculating your leave balance...
                      </p>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-lg bg-blue-50 p-3">
                            <p className="text-xs text-slate-500">
                              Requested days
                            </p>
                            <p className="mt-1 text-xl font-bold text-[#15396B]">
                              {totalDays.toFixed(2)}
                            </p>
                          </div>

                          {isCasualLeave ? (
                            <>
                              <div className="rounded-lg bg-violet-50 p-3">
                                <p className="text-xs text-slate-500">
                                  Comp-Off to be used first
                                </p>
                                <p className="mt-1 text-xl font-bold text-violet-700">
                                  {casualCompOffDaysUsed.toFixed(2)}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Available: {compOffAvailable.toFixed(2)} days
                                </p>
                              </div>

                              <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-xs text-slate-500">
                                  Casual Leave to be used
                                </p>
                                <p className="mt-1 text-xl font-bold text-slate-800">
                                  {casualLeaveDaysUsed.toFixed(2)}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Available: {casualLeaveAvailable.toFixed(2)} days
                                </p>
                              </div>
                            </>
                          ) : (
                            <div className="rounded-lg bg-slate-50 p-3">
                              <p className="text-xs text-slate-500">
                                Sick Leave to be used
                              </p>
                              <p className="mt-1 text-xl font-bold text-slate-800">
                                {sickLeaveDaysUsed.toFixed(2)}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                Available: {sickLeaveAvailable.toFixed(2)} days
                              </p>
                            </div>
                          )}

                          <div className="rounded-lg bg-emerald-50 p-3">
                            <p className="text-xs text-slate-500">
                              Estimated paid days
                            </p>
                            <p className="mt-1 text-xl font-bold text-emerald-700">
                              {estimatedPaidDays.toFixed(2)}
                            </p>
                          </div>

                          <div className="rounded-lg bg-red-50 p-3">
                            <p className="text-xs text-slate-500">
                              Estimated LOP days
                            </p>
                            <p className="mt-1 text-xl font-bold text-red-600">
                              {estimatedLopDays.toFixed(2)}
                            </p>
                          </div>
                        </div>

                        {isCasualLeave && !casualLeave && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                            <p className="text-sm font-semibold text-amber-800">
                              Casual Leave balance record not found
                            </p>
                            <p className="mt-1 text-xs leading-5 text-amber-700">
                              Your Casual Leave balance is treated as 0 for this estimate.
                              Please contact HR to verify your allocation.
                            </p>
                          </div>
                        )}

                        {isSickLeave && !sickLeave && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                            <p className="text-sm font-semibold text-amber-800">
                              Sick Leave balance record not found
                            </p>
                            <p className="mt-1 text-xs leading-5 text-amber-700">
                              Your Sick Leave balance is treated as 0 for this estimate.
                              Please contact HR to verify your allocation.
                            </p>
                          </div>
                        )}

                        {estimatedLopDays > 0 && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                            <p className="text-sm font-semibold text-amber-800">
                              Possible Loss of Pay (LOP)
                            </p>
                            <p className="mt-1 text-xs leading-5 text-amber-700">
                              {estimatedLopDays.toFixed(2)} day(s) may be treated as LOP
                              if this request is approved.
                            </p>
                          </div>
                        )}

                        {estimatedLopDays === 0 && (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                            <p className="text-sm text-emerald-700">
                              Your available balances are sufficient for this request.
                            </p>
                          </div>
                        )}

                        <p className="text-xs leading-5 text-slate-500">
                          This is only an estimate. No balance is deducted when you submit
                          the request. On approval, Casual Leave uses Comp-Off first and
                          then Casual Leave balance. Sick Leave uses Sick Leave balance
                          only. Any uncovered days are treated as LOP.
                        </p>
                      </>
                    )}
                  </div>
                )}

              {/* Reason */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Reason <span className="text-red-500">*</span>
                </label>

                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={5}
                  required
                  placeholder="Briefly explain the reason for your request..."
                  className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/10"
                />
              </div>

              {/* Medical Certificate */}
              {certificateRequired && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Medical certificate <span className="text-red-500">*</span>
                  </label>

                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-blue-100 p-2.5 text-[#15396B]">
                        <FileText size={21} />
                      </div>

                      <div>
                        <p className="text-sm font-medium text-slate-700">
                          Upload medical certificate
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          PDF, JPG or PNG · Maximum 5 MB
                        </p>
                      </div>
                    </div>

                    <input
                      id="medical-certificate"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) =>
                        setCertificate(e.target.files?.[0] || null)
                      }
                      className="mt-4 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-100 file:px-4 file:py-2 file:font-medium file:text-[#15396B] hover:file:bg-blue-200"
                    />

                    {certificate && (
                      <p className="mt-3 flex items-center gap-2 text-xs text-green-700">
                        <Paperclip size={14} />
                        {certificate.name}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
                <p className="text-xs text-slate-400">
                  * Required fields
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={clearForm}
                    className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Clear
                  </button>

                  <button
                    type="submit"
                    disabled={submitting || loading}
                    className="flex items-center gap-2 rounded-lg bg-[#15396B] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#102e57] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send size={16} />
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </div>

            </form>
          )}
        </section>

        {/* Right Information Panels */}
        <div className="space-y-5">

          {/* Leave Policy */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-5">
              <h2 className="font-semibold text-slate-900">
                Leave policy
              </h2>

              <ShieldCheck size={20} className="text-blue-600" />
            </div>

            <div className="space-y-5 p-5">
              <div>
                <p className="text-sm text-slate-500">
                  Selected leave type
                </p>

                <p className="mt-1 font-semibold text-[#15396B]">
                  {selectedLeaveType?.leave_name || 'Not selected'}
                </p>

                {selectedLeaveType && (
                  <p className="mt-1 text-xs text-slate-500">
                    Default allowance: {selectedLeaveType.default_days} days
                  </p>
                )}
              </div>

              <div className="border-t border-slate-100" />

              <div className="flex items-start gap-3">
                <CalendarDays
                  size={19}
                  className="mt-0.5 shrink-0 text-blue-600"
                />

                <p className="text-sm leading-6 text-slate-600">
                  Employees may apply only for future dates. Same-day and past-date requests are not allowed.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <Paperclip
                  size={19}
                  className="mt-0.5 shrink-0 text-blue-600"
                />

                <p className="text-sm leading-6 text-slate-600">
                  {selectedLeaveType?.requires_certificate
                    ? `A medical certificate is required when this leave exceeds ${selectedLeaveType.certificate_after_days} days.`
                    : 'Check the selected leave type for any applicable document requirements.'}
                </p>
              </div>

              {supportsHalfDay && (
                <div className="flex items-start gap-3">
                  <CalendarDays
                    size={19}
                    className="mt-0.5 shrink-0 text-blue-600"
                  />

                  <p className="text-sm leading-6 text-slate-600">
                    Half-day requests count as 0.5 days. Select First Half or Second Half.
                  </p>
                </div>
              )}

              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={19}
                  className="mt-0.5 shrink-0 text-blue-600"
                />

                <p className="text-sm leading-6 text-slate-600">
                  For approved Casual Leave, available Comp-Off is used first,
                  followed by Casual Leave balance. Sick Leave uses Sick Leave
                  balance only. Comp-Off is not a selectable leave type.
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs leading-5 text-slate-500">
                  Working days are calculated from Monday to Friday. Company holidays are not currently excluded from this estimate.
                </p>
              </div>
            </div>
          </section>

          {/* Before You Submit */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-5">
              <h2 className="font-semibold text-slate-900">
                Before you submit
              </h2>
            </div>

            <div className="space-y-5 p-5">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-2 text-[#15396B]">
                  <CheckCircle2 size={18} />
                </div>

                <p className="text-sm leading-6 text-slate-600">
                  Check your selected leave type and dates before submitting.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-2 text-[#15396B]">
                  <CalendarDays size={18} />
                </div>

                <p className="text-sm leading-6 text-slate-600">
                  Coordinate upcoming leave with your team and plan any handovers in advance.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-2 text-[#15396B]">
                  <FileText size={18} />
                </div>

                <p className="text-sm leading-6 text-slate-600">
                  Provide the required supporting documents, if applicable.
                </p>
              </div>

              <div className="rounded-lg bg-blue-50 p-4">
                <p className="text-sm font-medium text-[#15396B]">
                  Important reminder
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Your leave request is not approved immediately after submission. Check My Leave Requests to track its status.
                </p>
              </div>
            </div>
          </section>

        </div>
      </div>
    </div>
  )
}

export default EmployeeApplyLeave