
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ChartNoAxesColumn,
  LayoutDashboard,
  Users,
  Clock3,
  CalendarDays,
  House,
  Coffee,
  BriefcaseBusiness,
  LogOut,
  UserCircle,
  Settings,
  UserPlus,
  ClipboardList,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

function HRLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const workspaceLinks = [
    { label: 'Dashboard', path: '/hr', icon: LayoutDashboard },
    { label: 'Employee Directory', path: '/hr/employees', icon: Users },
    { label: 'Add Employee', path: '/hr/add-employees', icon: UserPlus },
    { label: 'Team Management', path: '/hr/teams', icon: Users },
    { label: 'Attendance Management', path: '/hr/attendance', icon: Clock3 },
    { label: 'My Attendance History', path: '/hr/my-attendance', icon: ClipboardList },
  ]

  const requestLinks = [
    { label: 'Leave Management', path: '/hr/leaves', icon: CalendarDays },
    { label: 'WFH Management', path: '/hr/wfh', icon: House },
    { label: 'Comp Off Management', path: '/hr/comp-off', icon: Coffee },
    { label: 'Apply Leave on Behalf', path: '/hr/apply-leave', icon: BriefcaseBusiness },
  ]

  const overviewLinks = [
    { label: 'Workforce Calendar', path: '/hr/calendar', icon: CalendarDays },
    { label: 'Company Settings', path: '/hr/settings', icon: Settings },
  ]

  const renderLinks = (links: typeof workspaceLinks) => (
    <nav className="space-y-2">
      {links.map((item) => {
        const Icon = item.icon

        return (
          <NavLink
            key={item.label}
            to={item.path}
            end={item.path === '/hr'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-3 text-[13px] font-medium transition ${
                isActive
                  ? 'bg-[#173d73] text-white shadow-sm'
                  : 'text-[#64748b] hover:bg-slate-50 hover:text-[#173d73]'
              }`
            }
          >
            <Icon size={18} />
            {item.label}
          </NavLink>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-[#172b4d]">

      {/* Fixed HR Sidebar */}
      <aside className="fixed left-0 top-0 z-50 flex h-screen w-[255px] flex-col border-r border-[#e5e9f0] bg-white">

        <div className="flex h-[70px] shrink-0 items-center gap-3 px-6">
          <ChartNoAxesColumn
            size={30}
            strokeWidth={3}
            className="text-[#1554c0]"
          />
          <span className="text-[22px] font-bold tracking-tight text-[#173b70]">
            iWorkforce<span className="text-blue-600">.</span>
          </span>
        </div>

        <div className="mx-[18px] mt-4 shrink-0 rounded-lg border border-[#e0e6ef] bg-[#f8faff] p-3">
          <p className="text-[13px] font-semibold text-[#26364d]">
            HR Workspace
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Human Resources Management
          </p>
        </div>

        <div className="mt-7 min-h-0 flex-1 overflow-y-auto px-[15px]">
          <p className="mb-3 px-3 text-[10px] font-semibold tracking-wide text-slate-500">
            WORKSPACE
          </p>

          {renderLinks(workspaceLinks)}

          <p className="mb-3 mt-8 px-3 text-[10px] font-semibold tracking-wide text-slate-500">
            REQUEST MANAGEMENT
          </p>

          {renderLinks(requestLinks)}

          <p className="mb-3 mt-8 px-3 text-[10px] font-semibold tracking-wide text-slate-500">
            OVERVIEW
          </p>

          {renderLinks(overviewLinks)}
        </div>

        {/* Profile and Logout */}
        <div className="mx-6 shrink-0 border-t border-slate-200 py-4">
          <div className="flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eaf1ff] text-xs font-semibold text-[#1554c0]">
                {user?.full_name
                  ?.split(' ')
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-[#26364d]">
                  {user?.full_name}
                </p>
                <p className="mt-1 text-[10px] capitalize text-slate-500">
                  {user?.role}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="shrink-0 text-slate-600 hover:text-red-600"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="ml-[255px] min-w-0">

        <header className="sticky top-0 z-40 flex h-[70px] items-center justify-between border-b border-[#e5e9f0] bg-white px-8">
          <div className="flex items-center gap-3 text-[13px]">
            <span className="text-slate-500">iWorkforce</span>
            <span className="text-slate-300">&gt;</span>
            <span className="font-medium text-[#172b4d]">
              HR Workspace
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[10px] text-slate-500">
              WORKSPACE ROLE
            </span>

            <div className="rounded-md border border-[#dce5f3] bg-[#f8faff] px-4 py-2 text-[13px] text-[#173d73]">
              HR
            </div>

            <UserCircle size={21} className="text-slate-500" />
          </div>
        </header>

        <main className="p-6 lg:p-9">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default HRLayout