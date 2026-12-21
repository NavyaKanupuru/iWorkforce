
import api from './api'

export interface CompanySettings {
    setting_id: number
    office_start_time: string
    office_end_time: string
    full_day_hours: number
    half_day_hours: number
    break_start_time: string
    break_end_time: string
    working_days: string[]
    require_check_out: boolean
    automatic_status: boolean
    updated_at: string | null
}

export const getCompanySettings = async (): Promise<CompanySettings> => {
    const response = await api.get<CompanySettings>('/company-settings/')
    return response.data
}

export const updateCompanySettings = async (
    settings: Omit<CompanySettings, 'setting_id' | 'updated_at'>
): Promise<CompanySettings> => {
    const response = await api.put<CompanySettings>(
        '/company-settings/',
        settings
    )
    return response.data
}