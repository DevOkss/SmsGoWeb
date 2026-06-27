import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { licenseService } from '../services/licenseService'

export const useLicenseStore = defineStore('licenses', () => {
  const licenses = ref([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(20)
  const filter = ref('all')
  const search = ref('')
  const sort = ref('activated_at')
  const ascending = ref(false)
  const loading = ref(false)
  const error = ref(null)

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

  async function fetchLicenses() {
    loading.value = true
    error.value = null
    try {
      const result = await licenseService.fetchLicenses({
        page: page.value,
        sort: sort.value,
        ascending: ascending.value,
        filter: filter.value,
        search: search.value,
      })
      licenses.value = result.data
      total.value = result.total
      pageSize.value = result.pageSize
    } catch (e) {
      error.value = e?.message || 'Failed to load licenses'
    } finally {
      loading.value = false
    }
  }

  function setPage(p) { page.value = p }
  function setFilter(f) { filter.value = f; page.value = 1 }
  function setSearch(s) { search.value = s; page.value = 1 }
  function setSort(field, asc) { sort.value = field; ascending.value = asc }

  return {
    licenses, total, page, pageSize, filter, search, sort, ascending,
    loading, error, totalPages,
    fetchLicenses, setPage, setFilter, setSearch, setSort,
  }
})
