
import api from './api'

// ==================================================
// Leave Request Interface
// ==================================================

export interface LeaveRequest {
  leave_request_id: number
  employee_id: number
  leave_type_id: number
  start_date: string
  end_date: string
  total_days: number
  paid_days: number
  lop_days: number
  reason: string | null
  status: string
  applied_by: number
  reviewed_by: number | null
  reviewed_at: string | null
  comments: string | null
  medical_certificate_path?: string | null

  // Half-day details
  is_half_day: boolean
  half_day_period: 'first_half' | 'second_half' | null
}

export type LeaveReviewStatus = 'approved' | 'rejected'

// ==================================================
// Leave Request APIs
// ==================================================

// Get all leave requests
export const getAllLeaveRequests = async (): Promise<LeaveRequest[]> => {
  const response = await api.get<LeaveRequest[]>('/leaves/requests')
  return response.data
}

// Review leave request
export const reviewLeaveRequest = async (
  leaveRequestId: number,
  status: LeaveReviewStatus,
  comments?: string
): Promise<LeaveRequest> => {
  const response = await api.put<LeaveRequest>(
    `/leaves/requests/${leaveRequestId}/review`,
    {
      status,
      comments: comments || null
    }
  )
  return response.data
}

// Apply leave on behalf of an employee
export const applyLeaveOnBehalf = async (leaveData: {
  employee_id: number
  leave_type_id: number
  start_date: string
  end_date: string
  reason?: string | null
  is_half_day?: boolean
  half_day_period?: 'first_half' | 'second_half' | null
}): Promise<LeaveRequest> => {
  const response = await api.post<LeaveRequest>(
    '/leaves/requests/on-behalf',
    leaveData
  )
  return response.data
}

// Employee submits their own leave request
export const applyLeave = async (leaveData: {
  leave_type_id: number
  start_date: string
  end_date: string
  total_days: number
  reason?: string | null
  is_half_day?: boolean
  half_day_period?: 'first_half' | 'second_half' | null
}): Promise<LeaveRequest> => {
  const response = await api.post<LeaveRequest>(
    '/leaves/requests',
    leaveData
  )
  return response.data
}

// Upload medical certificate for a leave request
export const uploadMedicalCertificate = async (
  leaveRequestId: number,
  file: File
): Promise<{ message: string; leave_request_id: number; filename: string }> => {
  const formData = new FormData()
  formData.append('file', file)

  const response = await api.post(
    `/leaves/requests/${leaveRequestId}/certificate`,
    formData
  )

  return response.data
}

// Get leave requests of the logged-in employee
export const getMyLeaveRequests = async (
  employeeId: number
): Promise<LeaveRequest[]> => {
  const response = await api.get<LeaveRequest[]>(
    `/leaves/employee/${employeeId}/requests`
  )
  return response.data
}

// Get employee leave requests
export const getEmployeeLeaveRequests = async (
  employeeId: number
): Promise<LeaveRequest[]> => {
  const response = await api.get<LeaveRequest[]>(
    `/leaves/employee/${employeeId}/requests`
  )
  return response.data
}

// Cancel an employee's leave request
export const cancelLeaveRequest = async (
  leaveRequestId: number
): Promise<LeaveRequest> => {
  const response = await api.put<LeaveRequest>(
    `/leaves/requests/${leaveRequestId}/cancel`
  )
  return response.data
}

// ==================================================
// Leave Type Interface
// ==================================================

export interface LeaveType {
  leave_type_id: number
  leave_name: string
  description: string | null
  default_days: number
  requires_certificate: boolean
  certificate_after_days: number | null
  is_active: boolean
}

// Data for creating a leave type
export interface LeaveTypeCreate {
  leave_name: string
  description?: string | null
  default_days: number
  requires_certificate: boolean
  certificate_after_days?: number | null
}

// Data for updating a leave type
export interface LeaveTypeUpdate {
  leave_name?: string
  description?: string | null
  default_days?: number
  requires_certificate?: boolean
  certificate_after_days?: number | null
}

// ==================================================
// Leave Type APIs
// ==================================================

// Get all leave types
export const getAllLeaveTypes = async (): Promise<LeaveType[]> => {
  const response = await api.get<LeaveType[]>('/leaves/types')
  return response.data
}

// Create a leave type
export const createLeaveType = async (
  leaveData: LeaveTypeCreate
): Promise<LeaveType> => {
  const response = await api.post<LeaveType>(
    '/leaves/types',
    leaveData
  )
  return response.data
}

// Update a leave type
export const updateLeaveType = async (
  leaveTypeId: number,
  leaveData: LeaveTypeUpdate
): Promise<LeaveType> => {
  const response = await api.put<LeaveType>(
    `/leaves/types/${leaveTypeId}`,
    leaveData
  )
  return response.data
}

// Activate or deactivate a leave type
export const updateLeaveTypeStatus = async (
  leaveTypeId: number,
  isActive: boolean
): Promise<LeaveType> => {
  const response = await api.patch<LeaveType>(
    `/leaves/types/${leaveTypeId}/status`,
    {
      is_active: isActive
    }
  )
  return response.data
}

// ==================================================
// Leave Balance Interface
// ==================================================

export interface EmployeeLeaveBalance {
  leave_type_id: number
  leave_name: string
  allocated_days: number
  used_days: number
  available_days: number
}

// Get leave balances of the logged-in employee
export const getMyLeaveBalance = async (
  leaveYear?: number
): Promise<EmployeeLeaveBalance[]> => {
  const response = await api.get<EmployeeLeaveBalance[]>(
    '/leaves/my-balance',
    { params: leaveYear ? { leave_year: leaveYear } : {} }
  )
  return response.data
}

// Get leave balances of a selected employee
export const getEmployeeLeaveBalances = async (
  employeeId: number,
  leaveYear?: number
): Promise<EmployeeLeaveBalance[]> => {
  const response = await api.get<EmployeeLeaveBalance[]>(
    `/leaves/balances/${employeeId}`,
    { params: leaveYear ? { leave_year: leaveYear } : {} }
  )
  return response.data
}