import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { keyService } from '../services/keyService'

export const useKeyStore = defineStore('keys', () => {
  const keys = ref([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(20)
  const filter = ref('all')
  const search = ref('')
  const sort = ref('created_at')
  const ascending = ref(false)
  const loading = ref(false)
  const error = ref(null)

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

  async function fetchKeys() {
    loading.value = true
    error.value = null
    try {
      const result = await keyService.fetchKeys({
        page: page.value,
        sort: sort.value,
        ascending: ascending.value,
        filter: filter.value,
        search: search.value,
      })
      keys.value = result.data
      total.value = result.total
      pageSize.value = result.pageSize
    } catch (e) {
      error.value = e?.message || 'Failed to load keys'
    } finally {
      loading.value = false
    }
  }

  async function createKey({ expiresAt }) {
    loading.value = true
    error.value = null
    try {
      await keyService.createKey({ expiresAt })
      await fetchKeys()
    } catch (e) {
      error.value = e?.message || 'Failed to create key'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function deleteKey(id) {
    loading.value = true
    error.value = null
    try {
      await keyService.deleteKey(id)
      await fetchKeys()
    } catch (e) {
      error.value = e?.message || 'Failed to delete key'
      throw e
    } finally {
      loading.value = false
    }
  }

  function setPage(p) { page.value = p }
  function setFilter(f) { filter.value = f; page.value = 1 }
  function setSearch(s) { search.value = s; page.value = 1 }
  function setSort(field, asc) { sort.value = field; ascending.value = asc }

  return {
    keys, total, page, pageSize, filter, search, sort, ascending,
    loading, error, totalPages,
    fetchKeys, createKey, deleteKey,
    setPage, setFilter, setSearch, setSort,
  }
})
