
import api from './api'

export interface TeamMember {
    employee_id: number
    employee_code: string
    full_name: string
    email: string
    designation: string
    role: string
    is_active: boolean
    reporting_manager_id: number | null
}

export interface TeamManagement {
    team_id: number
    team_name: string
    description: string | null
    employee_count: number
    manager: TeamMember | null
    members: TeamMember[]
}

export const getTeamManagementDetails = async (): Promise<TeamManagement[]> => {
    const response = await api.get<TeamManagement[]>('/teams/management/details')
    return response.data
}


export const createTeam = async (teamData: {
    team_name: string
    description: string | null
}): Promise<TeamManagement> => {
    const response = await api.post('/teams/', teamData)
    return response.data
}


export const updateTeam = async (
    teamId: number,
    teamData: {
        team_name?: string
        description?: string | null
    }
): Promise<TeamManagement> => {
    const response = await api.put(`/teams/${teamId}`, teamData)
    return response.data
}

// Assign a manager to a team
export const assignTeamManager = async (
    teamId: number,
    employeeId: number
) => {
    const response = await api.put(
        `/teams/${teamId}/manager`,
        {
            employee_id: employeeId,
        }
    )

    return response.data
}