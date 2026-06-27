import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userService } from '../services/userService'

export const useUserStore = defineStore('users', () => {
  const users = ref([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(20)
  const search = ref('')
  const sort = ref('created_at')
  const ascending = ref(false)
  const loading = ref(false)
  const error = ref(null)

  const selectedUser = ref(null)
  const selectedUserKeys = ref([])
  const detailLoading = ref(false)

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

  async function fetchUsers() {
    loading.value = true
    error.value = null
    try {
      const result = await userService.fetchUsers({
        page: page.value,
        sort: sort.value,
        ascending: ascending.value,
        search: search.value,
      })
      users.value = result.data
      total.value = result.total
      pageSize.value = result.pageSize
    } catch (e) {
      error.value = e?.message || 'Failed to load users'
    } finally {
      loading.value = false
    }
  }

  async function openDetail(user) {
    selectedUser.value = user
    detailLoading.value = true
    try {
      const keys = await userService.fetchUserKeys(user.id)
      const userIds = [user.id]
      const emailMap = await userService.getUserEmails(userIds)

      selectedUserKeys.value = keys.map(k => ({
        ...k,
        key_code: k.access_key?.key_code || '—',
        expires_at: k.access_key?.expires_at || null,
        is_active: k.access_key?.is_active,
        user_email: emailMap[user.id] || '—',
      }))
    } catch (e) {
      error.value = e?.message || 'Failed to load user details'
    } finally {
      detailLoading.value = false
    }
  }

  function closeDetail() {
    selectedUser.value = null
    selectedUserKeys.value = []
  }

  async function unbindKey(keyId) {
    loading.value = true
    error.value = null
    try {
      await userService.unbindKey(keyId)
      if (selectedUser.value) {
        await openDetail(selectedUser.value)
      }
      await fetchUsers()
    } catch (e) {
      error.value = e?.message || 'Failed to unbind key'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function renewKey(keyId, newExpiration) {
    loading.value = true
    error.value = null
    try {
      await userService.renewKey(keyId, newExpiration)
      if (selectedUser.value) {
        await openDetail(selectedUser.value)
      }
    } catch (e) {
      error.value = e?.message || 'Failed to renew key'
      throw e
    } finally {
      loading.value = false
    }
  }

  function setPage(p) { page.value = p }
  function setSearch(s) { search.value = s; page.value = 1 }
  function setSort(field, asc) { sort.value = field; ascending.value = asc }

  return {
    users, total, page, pageSize, search, sort, ascending,
    loading, error, totalPages,
    selectedUser, selectedUserKeys, detailLoading,
    fetchUsers, openDetail, closeDetail, unbindKey, renewKey,
    setPage, setSearch, setSort,
  }
})
