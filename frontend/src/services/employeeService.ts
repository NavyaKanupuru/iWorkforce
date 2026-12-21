
import api from './api'

export interface Employee {
    employee_id: number
    employee_code: string
    full_name: string
    email: string
    team_id: number | null
    designation: string | null
    joining_date: string | null
    role: string
    is_active: boolean
}

// Get all employees
export const getAllEmployees = async (): Promise<Employee[]> => {
    const response = await api.get<Employee[]>('/employees/')
    return response.data
}

// Get employee by ID
export const getEmployeeById = async (
    employeeId: number
): Promise<Employee> => {
    const response = await api.get<Employee>(
        `/employees/${employeeId}`
    )
    return response.data
}

// Create employee
export const createEmployee = async (
    employeeData: Record<string, unknown>
): Promise<Employee> => {
    const response = await api.post<Employee>(
        '/employees/',
        employeeData
    )
    return response.data
}

// Generate invitation token (development testing only)
export const regenerateEmployeeInvitation = async (
    employeeId: number
): Promise<string> => {
    const response = await api.post<{ invitation_token: string }>(
        `/employees/dev/regenerate-invitation/${employeeId}`
    )

    return response.data.invitation_token
}

// Update employee
export const updateEmployee = async (
    employeeId: number,
    employeeData: Record<string, unknown>
): Promise<Employee> => {
    const response = await api.put<Employee>(
        `/employees/${employeeId}`,
        employeeData
    )
    return response.data
}

// Deactivate employee
export const deactivateEmployee = async (
    employeeId: number
): Promise<Employee> => {
    const response = await api.delete<Employee>(
        `/employees/${employeeId}`
    )
    return response.data
}

// Activate employee
export const activateEmployee = async (
    employeeId: number
): Promise<Employee> => {
    const response = await api.patch<Employee>(
        `/employees/${employeeId}/activate`
    )
    return response.data
}