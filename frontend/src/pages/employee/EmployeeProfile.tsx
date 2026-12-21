import { useEffect, useState } from 'react'
import {
  Briefcase,
  Building2,
  CalendarDays,
  Eye,
  Mail,
  ShieldCheck,
  User,
  Pencil,
  X,
  Save,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'
import {
  getEmployeeById,
  updateEmployee,
  type Employee,
} from '../../services/employeeService'

const EmployeeProfile = () => {
  const { user } = useAuth()

  const [employee, setEmployee] = useState<Employee | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    designation: '',
    joining_date: '',
  })

  const loadProfile = async () => {
    if (!user?.employee_id) return

    try {
      setLoading(true)
      setError('')

      const data = await getEmployeeById(user.employee_id)

      setEmployee(data)
      setFormData({
        full_name: data.full_name || '',
        email: data.email || '',
        designation: data.designation || '',
        joining_date: data.joining_date || '',
      })
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to load your profile.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProfile()
  }, [user?.employee_id])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!employee) return

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const updatedEmployee = await updateEmployee(
        employee.employee_id,
        {
          full_name: formData.full_name,
          email: formData.email,
          designation: formData.designation || null,
        }
      )

      setEmployee(updatedEmployee)

      setFormData({
        full_name: updatedEmployee.full_name || '',
        email: updatedEmployee.email || '',
        designation: updatedEmployee.designation || '',
        joining_date: updatedEmployee.joining_date || '',
      })

      setEditing(false)
      setSuccess('Profile updated successfully.')
    } catch (err: any) {
      setError(
        err.response?.data?.detail || 'Unable to update your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (!employee) return

    setEditing(false)
    setFormData({
      full_name: employee.full_name || '',
      email: employee.email || '',
      designation: employee.designation || '',
      joining_date: employee.joining_date || '',
    })
    setError('')
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-slate-500">Loading your profile...</p>
      </div>
    )
  }

  if (!employee) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        {error || 'Employee profile not found.'}
      </div>
    )
  }

  const initials = employee.full_name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  const joiningDateLabel = employee.joining_date
    ? new Date(
        `${employee.joining_date.slice(0, 10)}T00:00:00`
      ).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  const inputClass =
    'mt-2 w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#15396B] focus:ring-2 focus:ring-[#15396B]/10'

  const detailItems = [
    {
      label: 'Team ID',
      value: employee.team_id ?? 'Not assigned',
      icon: Building2,
    },
    {
      label: 'Role',
      value: employee.role,
      icon: ShieldCheck,
      capitalize: true,
    },
    {
      label: 'Joining Date',
      value: joiningDateLabel,
      icon: CalendarDays,
    },
    {
      label: 'Employee Code',
      value: employee.employee_code,
      icon: Eye,
    },
  ]

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
            My Profile
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View and manage your personal employee information.
          </p>
        </div>

        {!editing && (
          <button
            onClick={() => {
              setEditing(true)
              setSuccess('')
              setError('')
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#15396B] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#102e57]"
          >
            <Pencil size={16} />
            Edit Profile
          </button>
        )}
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Profile overview */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="h-2 bg-[#15396B]" />

        <div className="flex flex-wrap items-center gap-5 px-6 py-8 md:px-8">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-semibold text-[#15396B]">
            {initials || <User size={30} />}
          </div>

          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="max-w-md">
                <label className="text-sm font-medium text-slate-600">
                  Full Name
                </label>
                <input
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>
            ) : (
              <h2 className="break-words text-2xl font-semibold text-slate-900">
                {employee.full_name}
              </h2>
            )}

            <p className="mt-2 text-sm text-slate-500">
              {employee.designation || 'Employee'}
            </p>

            <p className="mt-1 text-sm font-medium text-[#15396B]">
              {employee.employee_code}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
              employee.is_active
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                employee.is_active ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            {employee.is_active ? 'Active Employee' : 'Inactive'}
          </span>
        </div>

        {/* Information section */}
        <div className="border-t border-slate-100 px-6 py-6 md:px-8">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-slate-900">
              Personal Information
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Your registered contact details.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

            {/* Email */}
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
              <div className="rounded-lg bg-white p-2 text-[#15396B] shadow-sm">
                <Mail size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <label className="text-xs font-medium text-slate-500">
                  Email Address
                </label>

                {editing ? (
                  <input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className={inputClass}
                  />
                ) : (
                  <p className="mt-1 break-all text-sm font-medium text-slate-900">
                    {employee.email}
                  </p>
                )}
              </div>
            </div>

            {/* Designation */}
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
              <div className="rounded-lg bg-white p-2 text-[#15396B] shadow-sm">
                <Briefcase size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <label className="text-xs font-medium text-slate-500">
                  Designation
                </label>

                {editing ? (
                  <input
                    name="designation"
                    value={formData.designation}
                    onChange={handleChange}
                    className={inputClass}
                  />
                ) : (
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {employee.designation || '—'}
                  </p>
                )}
              </div>
            </div>

            {/* Other employee details */}
            {detailItems.map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.label}
                  className="flex items-start gap-3 rounded-xl bg-slate-50 p-4"
                >
                  <div className="rounded-lg bg-white p-2 text-[#15396B] shadow-sm">
                    <Icon size={18} />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-500">
                      {item.label}
                    </label>

                    <p
                      className={`mt-1 text-sm font-medium text-slate-900 ${
                        item.capitalize ? 'capitalize' : ''
                      }`}
                    >
                      {item.value}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Edit actions */}
        {editing && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 px-6 py-5 md:px-8">
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <X size={16} />
              Cancel
            </button>

            <button
              type="button"
              onClick={(e) => {
                const form = e.currentTarget.closest('section')?.querySelector('form')
                form?.requestSubmit()
              }}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15396B] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#102e57] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}

        {/* Hidden form wrapper for saving */}
        <form onSubmit={handleSave} className="hidden" />
      </section>
    </div>
  )
}

export default EmployeeProfile