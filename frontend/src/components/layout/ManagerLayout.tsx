
import { useEffect, useState } from 'react'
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
  UserCircle,
  LogOut,
  PanelLeftClose,
  Bell,
  History,
  ClipboardList
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'
import api from '../../services/api'

interface Employee {
  employee_id: number
  is_active?: boolean
}

function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [teamMembersCount, setTeamMembersCount] = useState(0)
  const [loadingMembers, setLoadingMembers] = useState(true)

  // Notification count (backend integration pending)
  const [notificationCount] = useState(0)

  // Fetch active employee count
  useEffect(() => {
    const fetchTeamMembers = async () => {
      try {
        const response = await api.get<Employee[]>('/employees/')

        const activeEmployees = response.data.filter(
          (employee) => employee.is_active !== false
        )

        setTeamMembersCount(activeEmployees.length)
      } catch (error) {
        console.error('Failed to fetch team members:', error)
      } finally {
        setLoadingMembers(false)
      }
    }

    void fetchTeamMembers()
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const workspaceLinks = [
    {
      label: 'Dashboard',
      path: '/manager',
      icon: LayoutDashboard,
    },
    {
      label: 'Team Members',
      path: '/manager/team-members',
      icon: Users,
    },
    {
      label: 'Team attendance',
      path: '/manager/attendance',
      icon: Clock3,
    },
    {
      label: 'attendance History',
      path: '/manager/attendance-history',
      icon: History,
    },
  ]

  const requestLinks = [
    {
      label: 'Leave Approvals',
      path: '/manager/leave-approvals',
      icon: CalendarDays,
    },
    {
      label: 'WFH Approvals',
      path: '/manager/wfh-approvals',
      icon: House,
    },
    {
      label: 'Comp Off',
      path: '/manager/comp-off',
      icon: Coffee,
    },
    {
      label: 'Apply Leave on Behalf',
      path: '/manager/apply-leave',
      icon: BriefcaseBusiness,
    },
  ]

  const myRequestLinks = [
    {
      label: 'Apply Leave Request',
      path: '/manager/my-leave',
      icon: CalendarDays,
    },
    {
      label: 'WFH Request',
      path: '/manager/my-wfh',
      icon: House,
    },
    {
      label: 'Comp Off Request',
      path: '/manager/my-comp-off',
      icon: Coffee,
    },
    {
      label: 'Leave History',
      path: '/manager/leave-history',
      icon:  ClipboardList,
    },
  ]

  const overview = [
    {
      label: 'Team Calendar',
      path: '/manager/team-calendar',
      icon: CalendarDays,
    },
  ]

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-[#172b4d]">

      {/* Fixed Left Sidebar */}
      <aside className="fixed left-0 top-0 z-50 flex h-screen w-[255px] flex-col border-r border-[#e5e9f0] bg-white">

        {/* Logo */}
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

        {/* Team Card */}
        <div className="mx-[18px] mt-4 flex shrink-0 items-center gap-3 rounded-lg border border-[#e0e6ef] bg-[#f8faff] p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#dce5f3] bg-white">
            <BriefcaseBusiness size={19} className="text-[#173b70]" />
          </div>

          <div>
            <p className="text-[13px] font-semibold text-[#26364d]">
              Product &amp; Design
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              {loadingMembers
                ? 'Loading members...'
                : `${teamMembersCount} team members`}
            </p>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <div className="mt-7 min-h-0 flex-1 overflow-y-auto px-[15px]">

          {/* Workspace */}
          <p className="mb-3 px-3 text-[10px] font-semibold tracking-wide text-slate-500">
            WORKSPACE
          </p>

          <nav className="space-y-2">
            {workspaceLinks.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/manager'}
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

          {/* Request Management */}
          <p className="mb-3 mt-8 px-3 text-[10px] font-semibold tracking-wide text-slate-500">
            REQUEST MANAGEMENT
          </p>

          <nav className="space-y-2">
            {requestLinks.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-md px-3 py-3 text-[13px] font-medium transition ${
                      isActive
                        ? 'bg-[#173d73] text-white'
                        : 'text-[#64748b] hover:bg-slate-50 hover:text-[#173d73]'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} />
                    {item.label}
                  </span>
                </NavLink>
              )
            })}
          </nav>

          {/* My Requests */}
          <p className="mb-3 mt-8 px-3 text-[10px] font-semibold tracking-wide text-slate-500">
            MY REQUESTS
          </p>

          <nav className="space-y-2">
            {myRequestLinks.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-md px-3 py-3 text-[13px] font-medium transition ${
                      isActive
                        ? 'bg-[#173d73] text-white'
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

          {/* Overview */}
          <p className="mb-3 mt-8 px-3 text-[10px] font-semibold tracking-wide text-slate-500">
            OVERVIEW
          </p>

          <nav className="space-y-2">
            {overview.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-md px-3 py-3 text-[13px] font-medium transition ${
                      isActive
                        ? 'bg-[#173d73] text-white'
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
        </div>

        {/* Profile */}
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

      {/* Right Content */}
      <div className="ml-[255px] min-w-0">

        {/* Top Header */}
        <header className="sticky top-0 z-40 flex h-[70px] items-center justify-between border-b border-[#e5e9f0] bg-white px-8">

          <div className="flex items-center gap-4 text-[13px]">
            <PanelLeftClose size={18} className="text-slate-600" />
            <span className="text-slate-500">Manager Workspace</span>
            <span className="text-slate-300">&gt;</span>
            <span className="font-medium text-[#172b4d]">
              Dashboard
            </span>
          </div>

          <div className="flex items-center gap-4">

            {/* Notification Bell */}
            <button
              type="button"
              title="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-[#f1f5fb] hover:text-[#173d73]"
            >
              <Bell size={21} />

              {notificationCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                  {notificationCount > 99 ? '99+' : notificationCount}
                </span>
              )}
            </button>

            <div className="rounded-md border border-[#dce5f3] bg-[#f8faff] px-4 py-2 text-[13px] text-[#173d73]">
              Manager
            </div>

            <div className="h-7 border-l border-slate-200" />

            <button className="text-slate-500">
              <UserCircle size={21} />
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eaf1ff] text-[11px] font-semibold text-blue-700">
              {user?.full_name
                ?.split(' ')
                .map((part) => part[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="min-h-[calc(100vh-70px)] p-6 lg:p-9">
          <Outlet />
        </main>

      </div>
    </div>
  )
}

export default AppLayout