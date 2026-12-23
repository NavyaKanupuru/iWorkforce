
import api from './api'

export interface CompOffRequest {
  comp_off_request_id: number
  batch_id: string | null
  employee_id: number
  worked_date: string
  requested_date: string
  reason: string | null
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired'
  applied_by: number
  reviewed_by: number | null
  reviewed_at: string | null
  comments: string | null
  requested_days: number
  created_at: string | null
}

export interface CompOffBalance {
  comp_off_balance_id: number
  employee_id: number
  granted_days: number
  used_days: number
}

// Get all Comp-Off requests
export const getAllCompOffRequests = async (): Promise<CompOffRequest[]> => {
  const response = await api.get<CompOffRequest[]>('/comp-off/')
  return response.data
}

// Review an individual Comp-Off request
export const reviewCompOffRequest = async (
  requestId: number,
  status: 'approved' | 'rejected',
  comments?: string
): Promise<CompOffRequest> => {
  const response = await api.put<CompOffRequest>(
    `/comp-off/${requestId}/review`,
    {
      status,
      comments: comments || null,
    }
  )

  return response.data
}

// Get employee Comp-Off balance
export const getEmployeeCompOffBalance = async (
  employeeId: number
): Promise<CompOffBalance> => {
  try {
    const response = await api.get<CompOffBalance>(
      `/comp-off/employee/${employeeId}/balance`
    )

    return response.data
  } catch (error: any) {
    // No Comp-Off balance means the employee has zero balance
    if (error.response?.status === 404) {
      return {
        comp_off_balance_id: 0,
        employee_id: employeeId,
        granted_days: 0,
        used_days: 0,
      }
    }

    throw error
  }
}

// Get employee Comp-Off request history
export const getEmployeeCompOffRequests = async (
  employeeId: number
): Promise<CompOffRequest[]> => {
  const response = await api.get<CompOffRequest[]>(
    `/comp-off/employee/${employeeId}/requests`
  )

  return response.data
}

// Create a Comp-Off request with multiple worked dates
export const createCompOffRequest = async (requestData: {
  worked_dates: string[]
  reason?: string | null
}): Promise<CompOffRequest[]> => {
  const response = await api.post<CompOffRequest[]>(
    '/comp-off/',
    requestData
  )

  return response.data
}