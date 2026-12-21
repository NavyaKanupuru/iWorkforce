import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  House,
  Coffee,
  CalendarRange,
  UserRound,
  Clock,
  LogOut,
  BriefcaseBusiness,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'
import {
  getEmployeeById,
  type Employee,
} from '../../services/employeeService'

const menuItems = [
  {
    title: 'Dashboard',
    path: '/employee',
    icon: LayoutDashboard,
    end: true,
  },
  {
    title: 'My attendance',
    path: '/employee/attendance',
    icon: Clock,
  },
  {
    title: 'Apply Leave',
    path: '/employee/apply-leave',
    icon: CalendarDays,
  },
  {
    title: 'My Leave Requests',
    path: '/employee/leaves',
    icon: ClipboardList,
  },
  {
    title: 'Work From Home',
    path: '/employee/wfh',
    icon: House,
  },
  {
    title: 'Comp Off',
    path: '/employee/comp-off',
    icon: Coffee,
  },
  {
    title: 'Personal Calendar',
    path: '/employee/calendar',
    icon: CalendarRange,
  },
  {
    title: 'My Profile',
    path: '/employee/profile',
    icon: UserRound,
  },
]

const EmployeeLayout = () => {
  const { user } = useAuth()

  const [employee, setEmployee] = useState<Employee | null>(null)

  // Fetch complete employee details, including designation.
  useEffect(() => {
    const loadEmployee = async () => {
      if (!user?.employee_id) return

      try {
        const data = await getEmployeeById(user.employee_id)
        setEmployee(data)
      } catch (error) {
        console.error('Unable to load employee details:', error)
      }
    }

    void loadEmployee()
  }, [user?.employee_id])

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    window.location.href = '/login'
  }

  const employeeName = employee?.full_name || user?.full_name || 'Employee'

  const employeeDesignation =
    employee?.designation || 'Designation not assigned'

  const initials = employeeName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white">

        {/* Logo */}
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-slate-200 px-6">
          <div className="rounded-lg bg-[#15396B] p-2.5 text-white">
            <BriefcaseBusiness size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold text-[#15396B]">
              iWorkforce
            </h1>
            <p className="text-xs text-slate-500">
              Employee Workspace
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Employee Menu
          </p>

          {menuItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#15396B] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#15396B]'
                  }`
                }
              >
                <Icon size={19} />
                {item.title}
              </NavLink>
            )
          })}
        </nav>

        {/* Employee Information and Logout */}
        <div className="shrink-0 border-t border-slate-200 p-4">

          <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3">

            {/* Employee Avatar */}
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#15396B] text-sm font-semibold text-white">
              {initials || 'E'}
            </div>

            {/* Employee Name and Designation */}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {employeeName}
              </p>

              <p className="mt-0.5 truncate text-xs text-slate-500">
                {employeeDesignation}
              </p>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={19} />
            </button>

          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        style={{
          marginLeft: '256px',
          width: 'calc(100% - 256px)',
        }}
        className="flex min-h-screen min-w-0 flex-col"
      >

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Employee Portal
            </p>
            <p className="text-xs text-slate-500">
              Manage your work activities
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-[#15396B]">
            <UserRound size={17} />
            Employee
          </div>
        </header>

        {/* Page Content */}
        <main className="min-w-0 flex-1 bg-[#F5F7FB] p-6 lg:p-8">
          <Outlet />
        </main>

      </div>
    </div>
  )
}

export default EmployeeLayout