
import { useState } from 'react'
import { createEmployee } from '../../services/employeeService'

interface AddEmployeeModalProps {
  isOpen: boolean
  onClose: () => void
  onEmployeeAdded: () => void
}

function AddEmployeeModal({
  isOpen,
  onClose,
  onEmployeeAdded,
}: AddEmployeeModalProps) {
  const [formData, setFormData] = useState({
    employee_code: '',
    full_name: '',
    email: '',
    designation: '',
    joining_date: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await createEmployee({
        ...formData,
        role: 'employee',
        joining_date: formData.joining_date || null,
      })

      setFormData({
        employee_code: '',
        full_name: '',
        email: '',
        designation: '',
        joining_date: '',
      })

      onEmployeeAdded()
      onClose()
    } catch (err: unknown) {
      const responseError = err as {
        response?: { data?: { detail?: string } }
      }

      setError(
        responseError.response?.data?.detail ||
          'Unable to add employee. Please check the details.'
      )
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100'

  return (
    <div className="fixed inset-0 z-50 h-screen w-screen overflow-y-auto bg-[#f4f6fb]">

      {/* Full Screen Header */}
      <header className="flex h-[75px] items-center justify-between border-b border-slate-200 bg-white px-6 lg:px-12">
        <div>
          <h1 className="text-xl font-bold text-[#173b70]">
            iWorkforce
          </h1>
          <p className="text-xs text-slate-500">
            Manager Workspace
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
        >
          &larr; Back to Team Members
        </button>
      </header>

      {/* Page Content */}
      <main className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-10 lg:py-12">

        <div className="mb-8">
          <p className="text-sm font-medium text-blue-700">
            TEAM MANAGEMENT
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-800">
            Add New Employee
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Enter employee information to add a new member to your team.
          </p>
        </div>

        {/* Form Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">

          <div className="mb-8 border-b border-slate-100 pb-5">
            <h3 className="text-lg font-semibold text-slate-800">
              Employee Information
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Fields marked with * are required.
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

              {/* Employee Code */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Employee Code *
                </label>

                <input
                  name="employee_code"
                  value={formData.employee_code}
                  onChange={handleChange}
                  placeholder="Enter employee code"
                  className={inputClass}
                  required
                />
              </div>

              {/* Full Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Full Name *
                </label>

                <input
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  className={inputClass}
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Email Address *
                </label>

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                  className={inputClass}
                  required
                />
              </div>

              {/* Designation */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Designation *
                </label>

                <input
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  placeholder="e.g. Software Developer"
                  className={inputClass}
                  required
                />
              </div>

              {/* Joining Date */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Joining Date
                </label>

                <input
                  type="date"
                  name="joining_date"
                  value={formData.joining_date}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

            </div>

            {error && (
              <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* Buttons */}
            <div className="mt-10 flex flex-col justify-end gap-3 border-t border-slate-100 pt-6 sm:flex-row">

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-[#173d73] px-8 py-3 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                {loading ? 'Adding Employee...' : 'Add Employee'}
              </button>

            </div>

          </form>
        </div>
      </main>
    </div>
  )
}

export default AddEmployeeModal;