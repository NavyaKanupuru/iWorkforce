
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  UserPlus,
  UserRound,
  Mail,
  BriefcaseBusiness,
  CalendarDays,
  BadgeCheck,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
} from 'lucide-react'

import {
  createEmployee,
  regenerateEmployeeInvitation,
} from '../../services/employeeService'

function HRAddEmployee() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    employee_code: '',
    full_name: '',
    email: '',
    designation: '',
    joining_date: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [invitationLink, setInvitationLink] = useState('')
  const [copied, setCopied] = useState(false)

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))

    setError('')
    setSuccess('')
  }

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    if (
      !formData.employee_code.trim() ||
      !formData.full_name.trim() ||
      !formData.email.trim() ||
      !formData.designation.trim()
    ) {
      setError('Please fill in all required fields.')
      return
    }

    try {
      setLoading(true)
      setError('')
      setSuccess('')
      setInvitationLink('')
      setCopied(false)

      // Step 1: Create employee
      const employee = await createEmployee({
        employee_code: formData.employee_code.trim(),
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        designation: formData.designation.trim(),
        joining_date: formData.joining_date || null,
        role: 'employee',
      })

      // Step 2: Generate invitation token
      const token = await regenerateEmployeeInvitation(
        employee.employee_id
      )

      // Step 3: Build invitation link
      const link =
        `${window.location.origin}/accept-invitation?token=${encodeURIComponent(token)}`

      setInvitationLink(link)

      setSuccess(
        'Employee added successfully. Development invitation link generated.'
      )

      setFormData({
        employee_code: '',
        full_name: '',
        email: '',
        designation: '',
        joining_date: '',
      })
    } catch (err: unknown) {
      const errorMessage =
        typeof err === 'object' &&
        err !== null &&
        'response' in err &&
        typeof err.response === 'object' &&
        err.response !== null &&
        'data' in err.response &&
        typeof err.response.data === 'object' &&
        err.response.data !== null &&
        'detail' in err.response.data &&
        typeof err.response.data.detail === 'string'
          ? err.response.data.detail
          : err instanceof Error
            ? err.message
            : 'Unable to add employee. Please try again.'

      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(invitationLink)
      setCopied(true)
    } catch {
      setError('Unable to copy invitation link. Please copy it manually.')
    }
  }

  const inputClass =
    'w-full rounded-lg border border-[#dce3ed] bg-white px-4 py-3 text-sm text-[#26364d] outline-none transition placeholder:text-slate-400 focus:border-[#2457a6] focus:ring-2 focus:ring-blue-100'

  const labelClass =
    'mb-2 block text-[13px] font-semibold text-[#34445c]'

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate('/hr/employees')}
            className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#173d73]"
          >
            <ArrowLeft size={17} />
            Back to Employee Directory
          </button>

          <h1 className="text-2xl font-bold text-[#173b70]">
            Add New Employee
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Add an employee to your organization and send an account invitation.
          </p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf1ff] text-[#1554c0]">
          <UserPlus size={25} />
        </div>
      </div>

      {/* Success Message */}
      {success && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Development Invitation Link */}
      {invitationLink && (
        <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <div className="flex items-center gap-2">
            <Mail size={20} className="text-blue-700" />
            <h2 className="font-bold text-blue-900">
              Employee Invitation Link
            </h2>
          </div>

          <p className="mt-2 text-sm text-blue-800">
            Use this development link to test employee registration.
            No email is sent while email delivery is disabled.
          </p>

          <div className="mt-4 break-all rounded-lg border border-blue-200 bg-white p-3 text-sm text-blue-700">
            {invitationLink}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-2 rounded-lg bg-[#173d73] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#214f91]"
            >
              <Copy size={16} />
              {copied ? 'Copied!' : 'Copy Link'}
            </button>

            <button
              type="button"
              onClick={() => window.open(invitationLink, '_blank')}
              className="flex items-center gap-2 rounded-lg border border-blue-300 bg-white px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100"
            >
              <ExternalLink size={16} />
              Open Invitation
            </button>
          </div>
        </section>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Personal Information */}
        <section className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-[#e9edf3] px-6 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#edf3ff] text-[#2457a6]">
              <UserRound size={20} />
            </div>

            <div>
              <h2 className="text-[15px] font-bold text-[#173b70]">
                Personal Information
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter the employee's basic details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
            <div>
              <label className={labelClass}>
                Employee Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="employee_code"
                value={formData.employee_code}
                onChange={handleChange}
                placeholder="e.g. EMP001"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Enter full name"
                className={inputClass}
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="employee@company.com"
                  className={`${inputClass} pl-11`}
                  required
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                The invitation will be sent to this email address when company email is configured.
              </p>
            </div>
          </div>
        </section>

        {/* Employment Information */}
        <section className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-[#e9edf3] px-6 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#edf3ff] text-[#2457a6]">
              <BriefcaseBusiness size={20} />
            </div>

            <div>
              <h2 className="text-[15px] font-bold text-[#173b70]">
                Employment Information
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter the employee's job details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
            <div>
              <label className={labelClass}>
                Designation <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <BriefcaseBusiness
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  placeholder="e.g. Software Developer"
                  className={`${inputClass} pl-11`}
                  required
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Joining Date
              </label>
              <div className="relative">
                <CalendarDays
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="date"
                  name="joining_date"
                  value={formData.joining_date}
                  onChange={handleChange}
                  className={`${inputClass} pl-11`}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Optional
              </p>
            </div>
          </div>
        </section>

        {/* Form Actions */}
        <div className="flex flex-col-reverse justify-end gap-3 pb-4 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate('/hr/employees')}
            disabled={loading}
            className="rounded-lg border border-[#dce3ed] bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#173d73] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#214f91] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Adding Employee...
              </>
            ) : (
              <>
                <UserPlus size={17} />
                Add Employee
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

export default HRAddEmployee