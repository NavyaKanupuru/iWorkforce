
import api from './api'

export interface attendance {
  attendance_id: number
  employee_id: number
  attendance_date: string
  check_in: string | null
  check_out: string | null
  status: string
  remark: string | null
}

// Time format: HH:MM (example: 09:05)
type AttendanceTime = string

// Get all attendance records (Manager and HR)
export const getAllattendance = async (): Promise<attendance[]> => {
  const response = await api.get<attendance[]>('/attendance/')
  return response.data
}

// Get logged-in employee attendance
export const getMyattendance = async (): Promise<attendance[]> => {
  const response = await api.get<attendance[]>('/attendance/my-attendance')
  return response.data
}

// Get attendance for a particular employee
export const getEmployeeattendance = async (
  employeeId: number
): Promise<attendance[]> => {
  const response = await api.get<attendance[]>(
    `/attendance/employee/${employeeId}`
  )
  return response.data
}

// Employee check-in
export const checkIn = async (): Promise<attendance> => {
  const response = await api.post<attendance>('/attendance/check-in')
  return response.data
}

// Employee check-out
export const checkOut = async (): Promise<attendance> => {
  const response = await api.post<attendance>('/attendance/check-out')
  return response.data
}

// Manager marks attendance manually
export const markattendance = async (
  attendanceData: {
    employee_id: number
    attendance_date: string
    check_in?: AttendanceTime | null
    check_out?: AttendanceTime | null
    status: 'present' | 'half_day' | 'absent'
    remark?: string | null
  }
): Promise<attendance> => {
  const response = await api.post<attendance>(
    '/attendance/',
    attendanceData
  )

  return response.data
}

// Manager updates an existing attendance record
export const updateattendance = async (
  attendanceId: number,
  attendanceData: {
    check_in?: AttendanceTime | null
    check_out?: AttendanceTime | null
    status?: 'present' | 'half_day' | 'absent'
    remark?: string | null
  }
): Promise<attendance> => {
  const response = await api.put<attendance>(
    `/attendance/${attendanceId}`,
    attendanceData
  )

  return response.data
}
