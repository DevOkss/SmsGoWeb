import { supabase } from '../supabase/client'

const PAGE_SIZE = 20

export const licenseService = {
  async fetchLicenses({ page = 1, sort = 'activated_at', ascending = false, search = '', filter = 'all' } = {}) {
    let query = supabase
      .from('license_activations')
      .select(`
        id, user_id, access_key_id, device_fingerprint, activated_at, last_seen_at,
        access_key:access_keys(key_code, expires_at)
      `, { count: 'exact' })

    if (filter === 'active') {
      query = query.gt('access_key.expires_at', new Date().toISOString())
    } else if (filter === 'expired') {
      query = query.lt('access_key.expires_at', new Date().toISOString())
    }

    if (search) {
      query = query.ilike('access_key.key_code', `%${search}%`)
    }

    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    query = query.order(sort, { ascending }).range(from, to)

    const { data, error, count } = await query
    if (error) throw error

    const raw = data || []

    const licenses = raw.map(l => ({
      id: l.id,
      user_id: l.user_id,
      access_key_id: l.access_key_id,
      device_fingerprint: l.device_fingerprint,
      activated_at: l.activated_at,
      last_seen_at: l.last_seen_at,
      key_code: l.access_key?.key_code || '—',
      expires_at: l.access_key?.expires_at || null,
    }))

    const userIds = [...new Set(licenses.map(l => l.user_id).filter(Boolean))]

    if (userIds.length) {
      const [emailResult, profileResult] = await Promise.all([
        supabase.rpc('get_user_emails', { uids: userIds }),
        supabase.from('profiles').select('id, full_name').in('id', userIds),
      ])

      const emailMap = emailResult.data || {}
      const profileMap = {}
      if (profileResult.data) {
        for (const p of profileResult.data) profileMap[p.id] = p.full_name
      }

      for (const l of licenses) {
        l.user_name = profileMap[l.user_id] || '—'
        l.user_email = emailMap[l.user_id] || '—'
      }
    } else {
      for (const l of licenses) {
        l.user_name = '—'
        l.user_email = '—'
      }
    }

    return { data: licenses, total: count || 0, page, pageSize: PAGE_SIZE }
  },
}
