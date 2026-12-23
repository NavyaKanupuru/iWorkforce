
import api from './api'

export interface WFHRequest {
  wfh_request_id: number
  employee_id: number

  start_date: string
  end_date: string
  reason: string | null

  // Overall status
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired'
  approval_stage: string

  applied_by: number

  // Manager approval
  manager_approval_required: boolean
  manager_status: 'approved' | 'rejected' | null
  manager_reviewed_by: number | null
  manager_reviewed_at: string | null
  manager_comments: string | null

  // HR approval
  hr_status: 'approved' | 'rejected' | null
  hr_reviewed_by: number | null
  hr_reviewed_at: string | null
  hr_comments: string | null

  // Existing fields
  reviewed_by: number | null
  reviewed_at: string | null
  comments: string | null

  created_at: string | null
}

// --------------------------------------------------
// Get all WFH requests
// --------------------------------------------------

export const getAllWFHRequests = async (): Promise<WFHRequest[]> => {
  const response = await api.get<WFHRequest[]>('/wfh/')
  return response.data
}

// --------------------------------------------------
// Manager / HR review WFH request
// --------------------------------------------------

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

// --------------------------------------------------
// Get employee WFH requests
// --------------------------------------------------

export const getEmployeeWFHRequests = async (
  employeeId: number
): Promise<WFHRequest[]> => {

  const response = await api.get<WFHRequest[]>(
    `/wfh/employee/${employeeId}`
  )

  return response.data
}

// --------------------------------------------------
// Submit WFH request
// --------------------------------------------------

export const createWFHRequest = async (wfhData: {
  start_date: string
  end_date: string
  reason?: string | null
}): Promise<WFHRequest> => {

  const response = await api.post<WFHRequest>(
    '/wfh/',
    wfhData
  )

  return response.data
}
