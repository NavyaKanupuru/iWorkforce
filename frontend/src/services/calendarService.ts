
import api from './api'

export interface CompanyHoliday {
  holiday_id: number
  holiday_name: string
  holiday_date: string
  description: string | null
  holiday_type: string | null
  is_active: boolean
  created_by: number
  created_at: string | null
}

// Get company holidays for a particular year
export const getCompanyHolidays = async (
  year?: number
): Promise<CompanyHoliday[]> => {
  const response = await api.get('/calendar/holidays', {
    params: year ? { year } : {},
  })

  return response.data
}