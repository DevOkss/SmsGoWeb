import { supabase } from '../supabase/client'

export const dashboardService = {
  async fetchDashboardStats() {
    const { data, error } = await supabase.rpc('get_dashboard_stats')
    if (error) throw error
    return data
  },
}
