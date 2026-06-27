import { supabase } from '../supabase/client'

const PAGE_SIZE = 20

export const userService = {
  async fetchUsers({ page = 1, sort = 'created_at', ascending = false, search = '' } = {}) {
    let query = supabase
      .from('profiles')
      .select('id, full_name, created_at', { count: 'exact' })

    if (search) {
      query = query.ilike('full_name', `%${search}%`)
    }

    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    query = query.order(sort, { ascending }).range(from, to)

    const { data, error, count } = await query
    if (error) throw error

    const users = data || []
    const userIds = users.map(u => u.id)

    let countsMap = {}
    if (userIds.length) {
      const { data: activations } = await supabase
        .from('license_activations')
        .select('user_id')
        .in('user_id', userIds)

      if (activations) {
        for (const a of activations) {
          countsMap[a.user_id] = (countsMap[a.user_id] || 0) + 1
        }
      }
    }

    return {
      data: users.map(u => ({
        ...u,
        assigned_keys_count: countsMap[u.id] || 0,
      })),
      total: count || 0,
      page,
      pageSize: PAGE_SIZE,
    }
  },

  async fetchUserKeys(userId) {
    const { data, error } = await supabase
      .from('license_activations')
      .select('id, access_key_id, activated_at')
      .eq('user_id', userId)

    if (error) throw error

    const activations = data || []
    const keyIds = activations.map(a => a.access_key_id).filter(Boolean)

    let keysMap = {}
    if (keyIds.length) {
      const { data: keys } = await supabase
        .from('access_keys')
        .select('id, key_code, expires_at, is_active')
        .in('id', keyIds)

      if (keys) {
        for (const k of keys) keysMap[k.id] = k
      }
    }

    return activations.map(a => ({
      ...a,
      access_key: keysMap[a.access_key_id] || null,
    }))
  },

  async getUserEmails(userIds) {
    if (!userIds.length) return {}
    const { data, error } = await supabase.rpc('get_user_emails', { uids: userIds })
    if (error) throw error
    return data || {}
  },

  async unbindKey(keyId) {
    console.log('Unbinding key', keyId);
    const { data, error } = await supabase.rpc('unbind_key', { p_key_id: keyId })
    if (error) throw error
    return data
  },

  async renewKey(keyId, newExpiration) {
    const { data, error } = await supabase.rpc('renew_key', {
      p_key_id: keyId,
      p_new_expiration: newExpiration,
    })
    if (error) throw error
    return data
  },
}
