import { supabase } from '../supabase/client'

const PAGE_SIZE = 20

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

function generateSegment(len) {
  let seg = ''
  for (let i = 0; i < len; i++) {
    seg += CHARS[Math.floor(Math.random() * CHARS.length)]
  }
  return seg
}

export function generateKeyCode() {
  return `SMSGO-${generateSegment(4)}-${generateSegment(4)}-${generateSegment(4)}`
}

export const keyService = {
  async fetchKeys({ page = 1, sort = 'created_at', ascending = false, filter = 'all', search = '' } = {}) {
    let query = supabase
      .from('access_keys')
      .select('id, key_code, user_id, expires_at, is_active, activated_at, created_at', { count: 'exact' })

    const now = new Date().toISOString()

    if (filter === 'available') {
      query = query.is('user_id', null).gt('expires_at', now)
    } else if (filter === 'bound') {
      query = query.not('user_id', 'is', null).gt('expires_at', now)
    } else if (filter === 'expired') {
      query = query.lt('expires_at', now)
    }

    if (search) {
      query = query.ilike('key_code', `%${search}%`)
    }

    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    query = query.order(sort, { ascending }).range(from, to)

    const { data, error, count } = await query
    if (error) throw error
    return { data: data || [], total: count || 0, page, pageSize: PAGE_SIZE }
  },

  async createKey({ expiresAt }) {
    const maxRetries = 3
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const key_code = generateKeyCode()
      const { data, error } = await supabase
        .from('access_keys')
        .insert({ key_code, expires_at: expiresAt })
        .select()
        .single()
      if (error) {
        if (error.code === '23505' && attempt < maxRetries - 1) continue
        throw error
      }
      return data
    }
  },

  async deleteKey(id) {
    const { error } = await supabase.from('access_keys').delete().eq('id', id)
    if (error) throw error
  },
}
