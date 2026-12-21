import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom'

import Login from '../pages/auth/Login'
import AcceptInvitation from '../pages/auth/AcceptInvitation'
import ProtectedRoute from '../components/common/ProtectedRoute'
import { useAuth } from '../hooks/useAuth'
import AppLayout from '../components/layout/ManagerLayout'
import ManagerDashboard from '../pages/manager/ManagerDashboard'
import LeaveApprovals from '../pages/manager/LeaveApprovals'
import TeamMembers from '../pages/manager/TeamMembers'
import TeamAttendance from '../pages/manager/TeamAttendance'
import WFHApprovals from '../pages/manager/WFHApprovals'
import CompOff from '../pages/manager/CompOff'
import ApplyLeaveOnBehalf from '../pages/manager/ApplyLeaveOnBehalf'
import TeamCalendar from '../pages/manager/TeamCalendar'
import HRLayout from '../components/layout/HRLayout'
import HRDashboard from '../pages/hr/HRDashboard'
import HREmployees from '../pages/hr/HREmployees'
import HRAttendance from '../pages/hr/HRAttendance'
import HRLeaves from '../pages/hr/HRLeaves'
import HRWFH from '../pages/hr/HRWFH'
import HRCompOff from '../pages/hr/HRCompOff'
import HRApplyLeaveOnBehalf from '../pages/hr/HRApplyLeaveOnBehalf'
import HRCalendar from '../pages/hr/HRCalendar'
import EmployeeLayout from '../components/layout/EmployeeLayout'
import EmployeeDashboard from '../pages/employee/EmployeeDashboard'
import EmployeeAttendance from '../pages/employee/EmployeeAttendance'
import EmployeeApplyLeave from '../pages/employee/EmployeeApplyLeave'
import EmployeeLeaveRequests from '../pages/employee/EmployeeLeaveRequests'
import EmployeeWFH from '../pages/employee/EmployeeWFH'
import EmployeeCompOff from '../pages/employee/EmployeeCompOff'
import EmployeeCalendar from '../pages/employee/EmployeeCalendar'
import EmployeeProfile from '../pages/employee/EmployeeProfile'
import HRTeamManagement from '../pages/hr/HRTeamManagement'
import HRCompanySettings from '../pages/hr/HRCompanySettings'
import ManagerApplyLeave from '../pages/manager/ManagerApplyLeave'
import ManagerWFHRequest from '../pages/manager/ManagerWFH'
import ManagerCompOff from '../pages/manager/ManagerCompOff'
import ManagerLeaveHistory from '../pages/manager/ManagerLeaveHistory'
import ManagerAttendanceHistory from '../pages/manager/ManagerAttendanceHistory'
import MyAttendanceHistory from '../pages/hr/MyAttendanceHistory'
import HRAddEmployee from '../pages/hr/HRAddEmployee'

function HomeRedirect() {
    const { user, isAuthenticated, isLoading } = useAuth()

    if (isLoading) {
        return <p className="p-6 text-center">Loading...</p>
    }

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />
    }

    return <Navigate to={`/${user.role.toLowerCase()}`} replace />
}

function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/accept-invitation" element={<AcceptInvitation/>} />

                <Route
                    path="/employee"
                    element={
                        <ProtectedRoute allowedRoles={['employee']}>
                            <EmployeeLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<EmployeeDashboard />} />
                    <Route path="attendance" element={<EmployeeAttendance/>} />
                    <Route path="apply-leave" element={<EmployeeApplyLeave/>}/>
                    <Route path="leaves" element={<EmployeeLeaveRequests/>} />
                    <Route path="wfh" element={<EmployeeWFH/>} />
                    <Route path="comp-off" element={<EmployeeCompOff/>} />
                    <Route path="calendar" element={<EmployeeCalendar/>} />
                    <Route path="profile" element={<EmployeeProfile/>} />
                </Route>

                <Route
                    path="/manager"
                    element={
                        <ProtectedRoute allowedRoles={['manager']}>
                            <AppLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<ManagerDashboard />} />
                    <Route path="team-members" element={<TeamMembers />} />
                    <Route path="attendance" element={<TeamAttendance />} />
                    <Route path="wfh-approvals" element={<WFHApprovals />} />
                    <Route path="comp-off" element={<CompOff />} />
                    <Route path="apply-leave" element={<ApplyLeaveOnBehalf />} />
                    <Route path="team-calendar" element={<TeamCalendar />} />
                    <Route path="my-leave" element={<ManagerApplyLeave/>} />
                    <Route path="my-wfh" element={<ManagerWFHRequest/>} />
                    <Route path="my-comp-off" element={<ManagerCompOff/>} />
                    <Route path="leave-history" element={<ManagerLeaveHistory/>} />
                    <Route path="attendance-history" element={<ManagerAttendanceHistory/>} />

                    <Route
                        path="leave-approvals"
                        element={<LeaveApprovals />}
                    />
                </Route>

                <Route
                    path="/hr"
                    element={
                        <ProtectedRoute allowedRoles={['hr']}>
                            <HRLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<HRDashboard />} />
                    <Route path="employees" element={<HREmployees />} />
                    <Route path="attendance" element={<HRAttendance />} />
                    <Route path="add-employees" element={<HRAddEmployee/>}/>
                    <Route path="teams" element={<HRTeamManagement/>} />
                    <Route path="my-attendance" element={<MyAttendanceHistory/>} />
                    <Route path="leaves" element={<HRLeaves />} />
                    <Route path="wfh" element={<HRWFH />} />
                    <Route path="comp-off" element={<HRCompOff />} />
                    <Route path="apply-leave" element={<HRApplyLeaveOnBehalf />} />
                    <Route path="calendar" element={<HRCalendar />} />
                    <Route path="settings" element={<HRCompanySettings/>} />
                </Route>

                <Route path="/" element={<HomeRedirect />} />
                <Route path="*" element={<HomeRedirect />} />
            </Routes>
        </BrowserRouter>
    )
}

export default AppRoutes
