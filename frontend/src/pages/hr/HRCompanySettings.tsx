
import { useEffect, useState, type ChangeEvent } from 'react'
import * as XLSX from 'xlsx'
import {
  Clock,
  CalendarDays,
  Coffee,
  Save,
  Settings,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  ShieldCheck,
  ClipboardCheck,
  Upload,
  FileSpreadsheet,
} from 'lucide-react'

import {
  getCompanySettings,
  updateCompanySettings,
  type CompanySettings,
} from '../../services/companySettingsService'

import {
  getAllLeaveTypes,
  createLeaveType,
  updateLeaveType,
  updateLeaveTypeStatus,
  type LeaveType,
} from '../../services/leaveService'

import {
  getCompanyHolidays,
  type CompanyHoliday,
} from '../../services/calendarService'

import api from '../../services/api'

// ==================================================
// Excel holiday row type
// ==================================================
type HolidayExcelRow = {
  holiday_name: string
  holiday_date: string
  holiday_type: 'public' | 'company' | 'optional'
  description: string | null
  rowNumber: number
  error: string
}

// Convert Excel date values into YYYY-MM-DD.
const getExcelDate = (value: unknown): string | null => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear()
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const day = String(value.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value)
    if (!parsed) return null
    const year = parsed.y
    const month = String(parsed.m).padStart(2, '0')
    const day = String(parsed.d).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null

    const [year, month, day] = trimmed.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null
    }
    return trimmed
  }

  return null
}

// ==================================================
// Component
// ==================================================

const HRCompanySettings = () => {
  // --------------------------------------------------
  // Active section
  // --------------------------------------------------

  const [activeSection, setActiveSection] = useState<
    'office' | 'leave' | 'holidays'
  >('office')

  // --------------------------------------------------
  // Office settings
  // --------------------------------------------------

  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('18:00')
  const [fullDayHours, setFullDayHours] = useState('8')
  const [halfDayHours, setHalfDayHours] = useState('4')
  const [breakStart, setBreakStart] = useState('13:00')
  const [breakEnd, setBreakEnd] = useState('14:00')

  const [requireCheckOut, setRequireCheckOut] = useState(true)
  const [automaticStatus, setAutomaticStatus] = useState(true)

  const [workingDays, setWorkingDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ])

  // --------------------------------------------------
  // Leave settings
  // --------------------------------------------------

  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [leaveLoading, setLeaveLoading] = useState(false)

  const [showLeaveForm, setShowLeaveForm] = useState(false)
  const [editingLeaveId, setEditingLeaveId] = useState<number | null>(null)

  const [leaveName, setLeaveName] = useState('')
  const [leaveDescription, setLeaveDescription] = useState('')
  const [leaveDays, setLeaveDays] = useState('0')
  const [requiresCertificate, setRequiresCertificate] = useState(false)
  const [certificateAfterDays, setCertificateAfterDays] = useState('')

  // --------------------------------------------------
  // Company holidays
  // --------------------------------------------------

  const [holidays, setHolidays] = useState<CompanyHoliday[]>([])
  const [holidayLoading, setHolidayLoading] = useState(false)

  const [showHolidayForm, setShowHolidayForm] = useState(false)
  const [editingHolidayId, setEditingHolidayId] = useState<number | null>(null)

  const [holidayName, setHolidayName] = useState('')
  const [holidayDate, setHolidayDate] = useState('')
  const [holidayDescription, setHolidayDescription] = useState('')
  const [holidayType, setHolidayType] = useState('public')

  const [holidayYear, setHolidayYear] = useState(
    new Date().getFullYear()
  )

  // Excel holiday upload preview
  const [excelHolidayRows, setExcelHolidayRows] = useState<HolidayExcelRow[]>([])
  const [excelFileName, setExcelFileName] = useState('')

  // --------------------------------------------------
  // General states
  // --------------------------------------------------

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>(
    'success'
  )

  const [submittingLeave, setSubmittingLeave] = useState(false)
  const [submittingHoliday, setSubmittingHoliday] = useState(false)

  // --------------------------------------------------
  // Message helper
  // --------------------------------------------------

  const showMessage = (
    text: string,
    type: 'success' | 'error' = 'success'
  ) => {
    setMessage(text)
    setMessageType(type)
  }

  // --------------------------------------------------
  // Load company settings
  // --------------------------------------------------

  const loadSettings = async () => {
    try {
      setLoading(true)

      const settings = await getCompanySettings()

      setStartTime(settings.office_start_time)
      setEndTime(settings.office_end_time)

      setFullDayHours(String(settings.full_day_hours))
      setHalfDayHours(String(settings.half_day_hours))

      setBreakStart(settings.break_start_time)
      setBreakEnd(settings.break_end_time)

      setWorkingDays(settings.working_days || [])

      setRequireCheckOut(settings.require_check_out)
      setAutomaticStatus(settings.automatic_status)
    } catch (error) {
      console.error('Failed to load company settings:', error)
      showMessage('Unable to load company settings.', 'error')
    } finally {
      setLoading(false)
    }
  }

  // --------------------------------------------------
  // Load leave types
  // --------------------------------------------------

  const loadLeaveTypes = async () => {
    try {
      setLeaveLoading(true)

      const data = await getAllLeaveTypes()
      setLeaveTypes(data)
    } catch (error) {
      console.error('Failed to load leave types:', error)
      showMessage('Unable to load leave types.', 'error')
    } finally {
      setLeaveLoading(false)
    }
  }

  // --------------------------------------------------
  // Load company holidays
  // --------------------------------------------------

  const loadHolidays = async () => {
    try {
      setHolidayLoading(true)

      const data = await getCompanyHolidays(holidayYear)
      setHolidays(data)
    } catch (error) {
      console.error('Failed to load holidays:', error)
      showMessage('Unable to load company holidays.', 'error')
    } finally {
      setHolidayLoading(false)
    }
  }

  // --------------------------------------------------
  // Initial loading
  // --------------------------------------------------

  useEffect(() => {
    loadSettings()
    loadLeaveTypes()
  }, [])

  useEffect(() => {
    loadHolidays()
  }, [holidayYear])

  // --------------------------------------------------
  // Working days
  // --------------------------------------------------

  const allDays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ]

  const toggleWorkingDay = (day: string) => {
    setWorkingDays((previous) =>
      previous.includes(day)
        ? previous.filter((item) => item !== day)
        : [...previous, day]
    )
  }

  // --------------------------------------------------
  // Save company settings
  // --------------------------------------------------

  const handleSaveSettings = async () => {
    setMessage('')

    const fullHours = Number(fullDayHours)
    const halfHours = Number(halfDayHours)

    if (!startTime || !endTime) {
      showMessage('Please select office start and end times.', 'error')
      return
    }

    if (endTime <= startTime) {
      showMessage('Office end time must be after start time.', 'error')
      return
    }

    if (workingDays.length === 0) {
      showMessage('Please select at least one working day.', 'error')
      return
    }

    if (
      breakStart &&
      breakEnd &&
      (breakStart <= startTime ||
        breakEnd >= endTime ||
        breakEnd <= breakStart)
    ) {
      showMessage(
        'Please enter valid break timings within office hours.',
        'error'
      )
      return
    }

    if (
      !Number.isFinite(fullHours) ||
      !Number.isFinite(halfHours) ||
      fullHours <= 0 ||
      halfHours <= 0 ||
      halfHours >= fullHours
    ) {
      showMessage(
        'Half-day hours must be positive and less than full-day hours.',
        'error'
      )
      return
    }

    if (fullHours > 24 || halfHours > 24) {
      showMessage('Working hours cannot exceed 24 hours.', 'error')
      return
    }

    try {
      setSaving(true)

      const settingsData: Omit<
        CompanySettings,
        'setting_id' | 'updated_at'
      > = {
        office_start_time: startTime,
        office_end_time: endTime,
        full_day_hours: fullHours,
        half_day_hours: halfHours,
        break_start_time: breakStart,
        break_end_time: breakEnd,
        working_days: workingDays,
        require_check_out: requireCheckOut,
        automatic_status: automaticStatus,
      }

      await updateCompanySettings(settingsData)

      showMessage('Company settings updated successfully.')
    } catch (error) {
      console.error('Failed to save company settings:', error)
      showMessage('Failed to update company settings.', 'error')
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // Reset leave form
  // --------------------------------------------------

  const resetLeaveForm = () => {
    setShowLeaveForm(false)
    setEditingLeaveId(null)

    setLeaveName('')
    setLeaveDescription('')
    setLeaveDays('0')
    setRequiresCertificate(false)
    setCertificateAfterDays('')
  }

  // --------------------------------------------------
  // Open leave edit form
  // --------------------------------------------------

  const handleEditLeave = (leave: LeaveType) => {
    setEditingLeaveId(leave.leave_type_id)

    setLeaveName(leave.leave_name)
    setLeaveDescription(leave.description || '')
    setLeaveDays(String(leave.default_days))

    setRequiresCertificate(leave.requires_certificate)

    setCertificateAfterDays(
      leave.certificate_after_days !== null
        ? String(leave.certificate_after_days)
        : ''
    )

    setShowLeaveForm(true)
  }

  // --------------------------------------------------
  // Save leave type
  // --------------------------------------------------

  const handleSaveLeaveType = async () => {
    setMessage('')

    const days = Number(leaveDays)

    if (!leaveName.trim()) {
      showMessage('Please enter a leave type name.', 'error')
      return
    }

    if (!Number.isInteger(days) || days < 0) {
      showMessage('Please enter a valid number of leave days.', 'error')
      return
    }

    let certificateDays: number | null = null

    if (requiresCertificate) {
      certificateDays = Number(certificateAfterDays)

      if (
        !Number.isInteger(certificateDays) ||
        certificateDays <= 0
      ) {
        showMessage(
          'Please enter a valid certificate threshold.',
          'error'
        )
        return
      }
    }

    const leaveData = {
      leave_name: leaveName.trim(),
      description: leaveDescription.trim() || null,
      default_days: days,
      requires_certificate: requiresCertificate,
      certificate_after_days: certificateDays,
    }

    try {
      setSubmittingLeave(true)

      if (editingLeaveId !== null) {
        await updateLeaveType(editingLeaveId, leaveData)
        showMessage('Leave type updated successfully.')
      } else {
        await createLeaveType(leaveData)
        showMessage('Leave type added successfully.')
      }

      resetLeaveForm()
      await loadLeaveTypes()
    } catch (error) {
      console.error('Failed to save leave type:', error)
      showMessage('Unable to save leave type. Please check the details.', 'error')
    } finally {
      setSubmittingLeave(false)
    }
  }

  // --------------------------------------------------
  // Activate / deactivate leave type
  // --------------------------------------------------

  const handleToggleLeaveStatus = async (leave: LeaveType) => {
    try {
      await updateLeaveTypeStatus(
        leave.leave_type_id,
        !leave.is_active
      )

      showMessage(
        leave.is_active
          ? 'Leave type deactivated.'
          : 'Leave type activated.'
      )

      await loadLeaveTypes()
    } catch (error) {
      console.error('Failed to update leave status:', error)
      showMessage('Unable to update leave type status.', 'error')
    }
  }

  // --------------------------------------------------
  // Reset holiday form
  // --------------------------------------------------

  const resetHolidayForm = () => {
    setShowHolidayForm(false)
    setEditingHolidayId(null)

    setHolidayName('')
    setHolidayDate('')
    setHolidayDescription('')
    setHolidayType('public')
  }

  // --------------------------------------------------
  // Edit holiday
  // --------------------------------------------------

  const handleEditHoliday = (holiday: CompanyHoliday) => {
    setEditingHolidayId(holiday.holiday_id)

    setHolidayName(holiday.holiday_name)
    setHolidayDate(holiday.holiday_date)
    setHolidayDescription(holiday.description || '')
    setHolidayType(holiday.holiday_type || 'public')

    setShowHolidayForm(true)
  }

  // --------------------------------------------------
  // Save holiday
  // --------------------------------------------------

  const handleSaveHoliday = async () => {
    setMessage('')

    if (!holidayName.trim()) {
      showMessage('Please enter a holiday name.', 'error')
      return
    }

    if (!holidayDate) {
      showMessage('Please select a holiday date.', 'error')
      return
    }

    const holidayData = {
      holiday_name: holidayName.trim(),
      holiday_date: holidayDate,
      description: holidayDescription.trim() || null,
      holiday_type: holidayType,
    }

    try {
      setSubmittingHoliday(true)

      if (editingHolidayId !== null) {
        await api.put(
          `/calendar/holidays/${editingHolidayId}`,
          holidayData
        )

        showMessage('Company holiday updated successfully.')
      } else {
        await api.post('/calendar/holidays', holidayData)

        showMessage('Company holiday added successfully.')
      }

      resetHolidayForm()
      await loadHolidays()
    } catch (error) {
      console.error('Failed to save holiday:', error)
      showMessage('Unable to save company holiday.', 'error')
    } finally {
      setSubmittingHoliday(false)
    }
  }

  // --------------------------------------------------
  // Deactivate holiday
  // --------------------------------------------------

  const handleDeleteHoliday = async (holidayId: number) => {
    const confirmed = window.confirm(
      'Are you sure you want to deactivate this holiday?'
    )

    if (!confirmed) return

    try {
      await api.delete(`/calendar/holidays/${holidayId}`)

      showMessage('Company holiday deactivated successfully.')
      await loadHolidays()
    } catch (error) {
      console.error('Failed to deactivate holiday:', error)
      showMessage('Unable to deactivate company holiday.', 'error')
    }
  }

  // --------------------------------------------------
  // Read and validate uploaded Excel file
  // --------------------------------------------------

  const handleHolidayExcelUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]
    if (!file) return

    setMessage('')
    setExcelHolidayRows([])
    setExcelFileName('')

    try {
      const buffer = await file.arrayBuffer()
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
      const sheetName = workbook.SheetNames[0]

      if (!sheetName) {
        showMessage('The Excel file is empty.', 'error')
        return
      }

      const worksheet = workbook.Sheets[sheetName]
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        worksheet,
        { defval: '' }
      )

      if (rawRows.length === 0) {
        showMessage('No holiday records found in the Excel file.', 'error')
        return
      }

      const requiredColumns = [
        'holiday_name',
        'holiday_date',
        'holiday_type',
        'description',
      ]

      const actualColumns = Object.keys(rawRows[0]).map((key) =>
        key.trim().toLowerCase()
      )
      const missingColumns = requiredColumns.filter(
        (column) => !actualColumns.includes(column)
      )

      if (missingColumns.length > 0) {
        showMessage(
          `Missing Excel columns: ${missingColumns.join(', ')}`,
          'error'
        )
        return
      }

      const parsedRows: HolidayExcelRow[] = []

      rawRows.forEach((row, index) => {
        const normalizedRow: Record<string, unknown> = {}
        Object.entries(row).forEach(([key, value]) => {
          normalizedRow[key.trim().toLowerCase()] = value
        })

        const rawName = normalizedRow.holiday_name
        const rawDate = normalizedRow.holiday_date
        const rawType = normalizedRow.holiday_type
        const rawDescription = normalizedRow.description

        // Ignore completely blank spreadsheet rows.
        const isBlankRow = [rawName, rawDate, rawType, rawDescription].every(
          (value) => String(value ?? '').trim() === ''
        )
        if (isBlankRow) return

        const name = String(rawName ?? '').trim()
        const date = getExcelDate(rawDate)
        const type = String(rawType ?? '').trim().toLowerCase()
        const description = String(rawDescription ?? '').trim()

        const errors: string[] = []
        if (!name) errors.push('Holiday name is required.')
        if (!date) errors.push('Invalid date. Use an Excel date or YYYY-MM-DD.')
        if (!['public', 'company', 'optional'].includes(type)) {
          errors.push('Type must be public, company or optional.')
        }

        parsedRows.push({
          holiday_name: name,
          holiday_date: date || '',
          holiday_type: type as HolidayExcelRow['holiday_type'],
          description: description || null,
          rowNumber: index + 2,
          error: errors.join(' '),
        })
      })

      if (parsedRows.length === 0) {
        showMessage('No holiday records found in the Excel file.', 'error')
        return
      }

      setExcelHolidayRows(parsedRows)
      setExcelFileName(file.name)
      const invalidCount = parsedRows.filter((row) => row.error).length
      showMessage(
        `${parsedRows.length} rows loaded. ${invalidCount} row(s) need correction. Review the preview below.`
      )
    } catch (error) {
      console.error('Excel holiday upload error:', error)
      showMessage('Unable to read this Excel file. Please use .xlsx or .xls.', 'error')
    } finally {
      // Allow selecting the same file again after correcting it.
      event.target.value = ''
    }
  }

  const clearHolidayExcelPreview = () => {
    setExcelHolidayRows([])
    setExcelFileName('')
  }

  // --------------------------------------------------
  // Date formatting
  // --------------------------------------------------

  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  // --------------------------------------------------
  // Loading screen
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-gray-500">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Loading company settings...
        </div>
      </div>
    )
  }

  // ==================================================
  // Main UI
  // ==================================================

  return (
    <div className="space-y-6 p-4 md:p-6">

      {/* Page Heading */}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Company Settings
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage office hours, leave policies and company holidays.
        </p>
      </div>

      {/* Message */}

      {message && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            messageType === 'success'
              ? 'border-green-200 bg-green-50 text-green-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {message}
        </div>
      )}

      {/* Navigation */}

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">

        <button
          onClick={() => {
            setActiveSection('office')
            setMessage('')
          }}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
            activeSection === 'office'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <Settings size={17} />
          Office Settings
        </button>

        <button
          onClick={() => {
            setActiveSection('leave')
            setMessage('')
          }}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
            activeSection === 'leave'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <ClipboardCheck size={17} />
          Leave Settings
        </button>

        <button
          onClick={() => {
            setActiveSection('holidays')
            setMessage('')
          }}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
            activeSection === 'holidays'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <CalendarDays size={17} />
          Holiday Calendar
        </button>

      </div>

      {/* ==================================================
          OFFICE SETTINGS
      ================================================== */}

      {activeSection === 'office' && (
        <div className="space-y-6">

          {/* Office Working Hours */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                <Clock size={21} />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900">
                  Office Working Hours
                </h2>

                <p className="text-sm text-gray-500">
                  Set the company's daily office timings.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Office Start Time
                </label>

                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Office End Time
                </label>

                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

            </div>
          </section>

          {/* Working Days */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                <CalendarDays size={21} />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900">
                  Company Working Days
                </h2>

                <p className="text-sm text-gray-500">
                  Select the days on which the company operates.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">

              {allDays.map((day) => (
                <button
                  key={day}
                  onClick={() => toggleWorkingDay(day)}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                    workingDays.includes(day)
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {day}
                </button>
              ))}

            </div>

            <p className="mt-3 text-xs text-gray-500">
              Selected days will be treated as company working days.
            </p>
          </section>

          {/* Attendance Rules */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-purple-50 p-2.5 text-purple-600">
                <ClipboardCheck size={21} />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900">
                  Attendance Calculation Rules
                </h2>

                <p className="text-sm text-gray-500">
                  Configure full-day and half-day attendance requirements.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Full Day Hours
                </label>

                <input
                  type="number"
                  min="1"
                  max="24"
                  step="0.5"
                  value={fullDayHours}
                  onChange={(e) => setFullDayHours(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Half Day Hours
                </label>

                <input
                  type="number"
                  min="0.5"
                  max="24"
                  step="0.5"
                  value={halfDayHours}
                  onChange={(e) => setHalfDayHours(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

            </div>

            <div className="mt-6 space-y-4">

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={automaticStatus}
                  onChange={(e) => setAutomaticStatus(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-blue-600"
                />

                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Automatic Attendance Status
                  </p>

                  <p className="text-xs text-gray-500">
                    Automatically calculate attendance status using working hours.
                  </p>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={requireCheckOut}
                  onChange={(e) => setRequireCheckOut(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-blue-600"
                />

                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Require Check-out
                  </p>

                  <p className="text-xs text-gray-500">
                    Employees must check out before their attendance is completed.
                  </p>
                </div>
              </label>

            </div>

            <div className="mt-5 rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
              <p className="font-medium">Attendance calculation</p>

              <p className="mt-1 text-xs">
                Full day: {fullDayHours || '0'} hours or more.
              </p>

              <p className="mt-1 text-xs">
                Half day: {halfDayHours || '0'} hours or more, but less than a full day.
              </p>
            </div>

          </section>

          {/* Break Time */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-orange-50 p-2.5 text-orange-600">
                <Coffee size={21} />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900">
                  Office Break Time
                </h2>

                <p className="text-sm text-gray-500">
                  Set the company's regular break timings.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Break Start Time
                </label>

                <input
                  type="time"
                  value={breakStart}
                  onChange={(e) => setBreakStart(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Break End Time
                </label>

                <input
                  type="time"
                  value={breakEnd}
                  onChange={(e) => setBreakEnd(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

            </div>
          </section>

          {/* Save Settings */}

          <div className="flex justify-end">
            <button
              onClick={handleSaveSettings}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}

              {saving ? 'Saving...' : 'Save Office Settings'}
            </button>
          </div>

        </div>
      )}

      {/* ==================================================
          LEAVE SETTINGS
      ================================================== */}

      {activeSection === 'leave' && (
        <div className="space-y-5">

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="font-semibold text-gray-900">
                  Leave Types and Allocations
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Configure company-provided leave days and certificate requirements.
                </p>
              </div>

              <button
                onClick={() => {
                  resetLeaveForm()
                  setShowLeaveForm(true)
                }}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Add Leave Type
              </button>

            </div>

            {/* Leave form */}

            {showLeaveForm && (
              <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/40 p-5">

                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">
                    {editingLeaveId !== null
                      ? 'Edit Leave Type'
                      : 'Add Leave Type'}
                  </h3>

                  <button
                    onClick={resetLeaveForm}
                    className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
                  >
                    <X size={19} />
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Leave Name
                    </label>

                    <input
                      type="text"
                      value={leaveName}
                      onChange={(e) => setLeaveName(e.target.value)}
                      placeholder="Example: Casual Leave"
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Annual Allocated Days
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={leaveDays}
                      onChange={(e) => setLeaveDays(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Description
                    </label>

                    <textarea
                      rows={2}
                      value={leaveDescription}
                      onChange={(e) => setLeaveDescription(e.target.value)}
                      placeholder="Enter leave description"
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                    />
                  </div>

                </div>

                <div className="mt-5 rounded-lg border border-gray-200 bg-white p-4">

                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={requiresCertificate}
                      onChange={(e) => {
                        setRequiresCertificate(e.target.checked)
                        if (!e.target.checked) {
                          setCertificateAfterDays('')
                        }
                      }}
                      className="h-4 w-4 accent-blue-600"
                    />

                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        Medical Certificate Required
                      </p>

                      <p className="text-xs text-gray-500">
                        Require employees to submit a medical certificate for this leave type.
                      </p>
                    </div>
                  </label>

                  {requiresCertificate && (
                    <div className="mt-4 max-w-sm">

                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Certificate Required After (Days)
                      </label>

                      <input
                        type="number"
                        min="1"
                        value={certificateAfterDays}
                        onChange={(e) =>
                          setCertificateAfterDays(e.target.value)
                        }
                        placeholder="Example: 2"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                      />

                      <p className="mt-1 text-xs text-gray-500">
                        Enter the number of leave days after which a certificate is required.
                      </p>

                    </div>
                  )}

                </div>

                <div className="mt-5 flex justify-end gap-3">

                  <button
                    onClick={resetLeaveForm}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={handleSaveLeaveType}
                    disabled={submittingLeave}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submittingLeave && (
                      <RefreshCw size={15} className="animate-spin" />
                    )}

                    {editingLeaveId !== null ? 'Update Leave' : 'Save Leave'}
                  </button>

                </div>

              </div>
            )}

            {/* Leave types list */}

            <div className="mt-6">

              {leaveLoading ? (
                <div className="flex justify-center py-10 text-gray-500">
                  <RefreshCw className="mr-2 animate-spin" size={18} />
                  Loading leave types...
                </div>
              ) : leaveTypes.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">
                  <ClipboardCheck className="mx-auto mb-2 text-gray-400" size={30} />
                  <p className="text-sm text-gray-500">
                    No leave types found.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left">

                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                        <th className="px-4 py-3 font-semibold">
                          Leave Type
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Annual Days
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Certificate
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Status
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {leaveTypes.map((leave) => (
                        <tr
                          key={leave.leave_type_id}
                          className="border-b border-gray-100 hover:bg-gray-50"
                        >

                          <td className="px-4 py-4">
                            <p className="text-sm font-semibold text-gray-800">
                              {leave.leave_name}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {leave.description || 'No description'}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-sm text-gray-700">
                            {leave.default_days} days
                          </td>

                          <td className="px-4 py-4 text-sm text-gray-600">
                            {leave.requires_certificate
                              ? `After ${leave.certificate_after_days ?? '-'} days`
                              : 'Not required'}
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                leave.is_active
                                  ? 'bg-green-50 text-green-700'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {leave.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">

                              <button
                                onClick={() => handleEditLeave(leave)}
                                title="Edit leave type"
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                onClick={() => handleToggleLeaveStatus(leave)}
                                title={
                                  leave.is_active
                                    ? 'Deactivate'
                                    : 'Activate'
                                }
                                className={
                                  leave.is_active
                                    ? 'text-red-500 hover:text-red-700'
                                    : 'text-green-600 hover:text-green-800'
                                }
                              >
                                {leave.is_active ? (
                                  <X size={18} />
                                ) : (
                                  <ShieldCheck size={18} />
                                )}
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

          </section>

          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            <p className="font-semibold">Leave allocation information</p>

            <p className="mt-1 text-xs">
              The annual days configured here represent the default allocation
              for each leave type. Employee balances are managed separately.
              Earned Leave is not included.
            </p>
          </div>

        </div>
      )}

      {/* ==================================================
          COMPANY HOLIDAY CALENDAR
      ================================================== */}

      {activeSection === 'holidays' && (
        <div className="space-y-5">

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="font-semibold text-gray-900">
                  Company Holiday Calendar
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Manage holidays that appear in employee and manager calendars.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100">
                  <Upload size={17} />
                  Upload Excel
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleHolidayExcelUpload}
                    className="hidden"
                  />
                </label>

                <button
                  onClick={() => {
                    resetHolidayForm()
                    setShowHolidayForm(true)
                  }}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <Plus size={17} />
                  Add Holiday
                </button>
              </div>

            </div>

            {/* Year filter */}

            <div className="mt-5 flex items-center gap-3">

              <label className="text-sm font-medium text-gray-700">
                Select Year
              </label>

              <select
                value={holidayYear}
                onChange={(e) => setHolidayYear(Number(e.target.value))}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
              >
                {[holidayYear - 1, holidayYear, holidayYear + 1].map(
                  (year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  )
                )}
              </select>

              <button
                onClick={loadHolidays}
                title="Refresh holidays"
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
              >
                <RefreshCw size={16} />
              </button>

            </div>

            {/* Excel upload preview */}

            {excelHolidayRows.length > 0 && (
              <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700">
                      <FileSpreadsheet size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Excel Upload Preview</h3>
                      <p className="mt-1 text-xs text-gray-500">{excelFileName}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={clearHolidayExcelPreview}
                    className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
                    title="Clear preview"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-3 text-xs">
                  <span className="rounded-full bg-gray-100 px-3 py-1.5 font-medium text-gray-700">
                    Total: {excelHolidayRows.length}
                  </span>
                  <span className="rounded-full bg-green-100 px-3 py-1.5 font-medium text-green-700">
                    Valid: {excelHolidayRows.filter((row) => !row.error).length}
                  </span>
                  <span className="rounded-full bg-red-100 px-3 py-1.5 font-medium text-red-700">
                    Invalid: {excelHolidayRows.filter((row) => row.error).length}
                  </span>
                </div>

                <div className="mt-4 overflow-x-auto rounded-lg border border-gray-200 bg-white">
                  <table className="w-full min-w-[850px] text-left">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                        <th className="px-3 py-3 font-semibold">Excel Row</th>
                        <th className="px-3 py-3 font-semibold">Holiday</th>
                        <th className="px-3 py-3 font-semibold">Date</th>
                        <th className="px-3 py-3 font-semibold">Type</th>
                        <th className="px-3 py-3 font-semibold">Description</th>
                        <th className="px-3 py-3 font-semibold">Validation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {excelHolidayRows.map((row) => (
                        <tr key={row.rowNumber} className="border-b border-gray-100">
                          <td className="px-3 py-3 text-sm text-gray-600">{row.rowNumber}</td>
                          <td className="px-3 py-3 text-sm font-medium text-gray-800">{row.holiday_name || '-'}</td>
                          <td className="px-3 py-3 text-sm text-gray-600">{row.holiday_date || '-'}</td>
                          <td className="px-3 py-3 text-sm capitalize text-gray-600">{row.holiday_type || '-'}</td>
                          <td className="px-3 py-3 text-sm text-gray-600">{row.description || '-'}</td>
                          <td className="px-3 py-3">
                            {row.error ? (
                              <span className="text-xs font-medium text-red-600">{row.error}</span>
                            ) : (
                              <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">Valid</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="mt-3 text-xs text-gray-500">
                  This step only reads and validates the Excel file in your browser. It does not save holidays to the database yet. The bulk-save API will be connected after the preview is confirmed.
                </p>
              </div>
            )}

            {/* Holiday form */}

            {showHolidayForm && (
              <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/40 p-5">

                <div className="mb-4 flex items-center justify-between">

                  <h3 className="font-semibold text-gray-900">
                    {editingHolidayId !== null
                      ? 'Edit Company Holiday'
                      : 'Add Company Holiday'}
                  </h3>

                  <button
                    onClick={resetHolidayForm}
                    className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
                  >
                    <X size={19} />
                  </button>

                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Holiday Name
                    </label>

                    <input
                      type="text"
                      value={holidayName}
                      onChange={(e) => setHolidayName(e.target.value)}
                      placeholder="Example: New Year"
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Holiday Date
                    </label>

                    <input
                      type="date"
                      value={holidayDate}
                      onChange={(e) => setHolidayDate(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Holiday Type
                    </label>

                    <select
                      value={holidayType}
                      onChange={(e) => setHolidayType(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                    >
                      <option value="public">Public Holiday</option>
                      <option value="company">Company Holiday</option>
                      <option value="optional">Optional Holiday</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Description
                    </label>

                    <input
                      type="text"
                      value={holidayDescription}
                      onChange={(e) =>
                        setHolidayDescription(e.target.value)
                      }
                      placeholder="Optional description"
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
                    />
                  </div>

                </div>

                <div className="mt-5 flex justify-end gap-3">

                  <button
                    onClick={resetHolidayForm}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={handleSaveHoliday}
                    disabled={submittingHoliday}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submittingHoliday && (
                      <RefreshCw size={15} className="animate-spin" />
                    )}

                    {editingHolidayId !== null
                      ? 'Update Holiday'
                      : 'Save Holiday'}
                  </button>

                </div>

              </div>
            )}

            {/* Holiday list */}

            <div className="mt-6">

              {holidayLoading ? (
                <div className="flex justify-center py-10 text-gray-500">
                  <RefreshCw className="mr-2 animate-spin" size={18} />
                  Loading company holidays...
                </div>
              ) : holidays.filter((holiday) => holiday.is_active).length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">

                  <CalendarDays
                    className="mx-auto mb-2 text-gray-400"
                    size={30}
                  />

                  <p className="text-sm text-gray-500">
                    No company holidays found for {holidayYear}.
                  </p>

                </div>
              ) : (
                <div className="overflow-x-auto">

                  <table className="w-full min-w-[650px] text-left">

                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">

                        <th className="px-4 py-3 font-semibold">
                          Holiday
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Date
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Type
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Description
                        </th>

                        <th className="px-4 py-3 font-semibold">
                          Actions
                        </th>

                      </tr>
                    </thead>

                    <tbody>
                      {holidays
                        .filter((holiday) => holiday.is_active)
                        .sort((a, b) =>
                          a.holiday_date.localeCompare(b.holiday_date)
                        )
                        .map((holiday) => (

                          <tr
                            key={holiday.holiday_id}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >

                            <td className="px-4 py-4 text-sm font-semibold text-gray-800">
                              {holiday.holiday_name}
                            </td>

                            <td className="px-4 py-4 text-sm text-gray-700">
                              {formatDate(holiday.holiday_date)}
                            </td>

                            <td className="px-4 py-4">
                              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium capitalize text-blue-700">
                                {holiday.holiday_type || 'Company'}
                              </span>
                            </td>

                            <td className="px-4 py-4 text-sm text-gray-500">
                              {holiday.description || '-'}
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">

                                <button
                                  onClick={() => handleEditHoliday(holiday)}
                                  title="Edit holiday"
                                  className="text-blue-600 hover:text-blue-800"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  onClick={() =>
                                    handleDeleteHoliday(holiday.holiday_id)
                                  }
                                  title="Deactivate holiday"
                                  className="text-red-500 hover:text-red-700"
                                >
                                  <Trash2 size={17} />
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

          </section>
        </div>
      )}

    </div>
  )
}

export default HRCompanySettings