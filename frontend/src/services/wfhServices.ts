
import api from './api'

export interface WFHRequest {
  wfh_request_id: number
  employee_id: number
  start_date: string
  end_date: string
  reason: string | null
  status: string
  applied_by: number
  reviewed_by: number | null
  reviewed_at: string | null
  comments: string | null
}

// Get all WFH requests for the logged-in manager
export const getAllWFHRequests = async (): Promise<WFHRequest[]> => {
  const response = await api.get<WFHRequest[]>('/wfh/')
  return response.data
}

// Approve or reject a WFH request
export const reviewWFHRequest = async (
  requestId: number,
  status: 'approved' | 'rejected',
  comments?: string
): Promise<WFHRequest> => {
  const response = await api.put<WFHRequest>(
    `/wfh/${requestId}/review`,
    {
      status,
      comments: comments || null,
    }
  )

  return response.data
}


// Get WFH requests for a specific employee
export const getEmployeeWFHRequests = async (
  employeeId: number
): Promise<WFHRequest[]> => {
  const response = await api.get<WFHRequest[]>(
    `/wfh/employee/${employeeId}`
  )

  return response.data
}

// Submit a WFH request for the logged-in employee
export const createWFHRequest = async (wfhData: {
  start_date: string
  end_date: string
  reason?: string | null
}): Promise<WFHRequest> => {
  const response = await api.post<WFHRequest>('/wfh/', wfhData)

  return response.data
}
