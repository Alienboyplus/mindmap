import { ref, reactive } from 'vue'
import { parseJsonToTree, treeToJson } from '../utils/jsonParser'

/**
 * JSON 解析相关的组合式函数
 */
export function useJsonParser() {
  const treeData = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const rawJson = ref('')

  /**
   * 解析 JSON 字符串或对象为树形结构
   * @param {string|Object} jsonData - JSON 字符串或对象
   * @param {Object} options - 解析选项
   */
  function parseJson(jsonData, options = {}) {
    loading.value = true
    error.value = null

    try {
      let data
      if (typeof jsonData === 'string') {
        data = JSON.parse(jsonData)
        rawJson.value = jsonData
      } else {
        data = jsonData
        rawJson.value = JSON.stringify(jsonData)
      }

      treeData.value = parseJsonToTree(data, options)
      return treeData.value
    } catch (e) {
      error.value = e.message
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * 将当前树形数据导出为 JSON 字符串
   */
  function exportToJson() {
    if (!treeData.value) return null
    return treeToJson(treeData.value)
  }

  /**
   * 获取当前树形数据
   */
  function getTreeData() {
    return treeData.value
  }

  /**
   * 更新树形数据（用于编辑后）
   */
  function updateTreeData(newData) {
    treeData.value = newData
  }

  /**
   * 重置数据
   */
  function reset() {
    treeData.value = null
    rawJson.value = ''
    error.value = null
  }

  return {
    treeData,
    loading,
    error,
    rawJson,
    parseJson,
    exportToJson,
    getTreeData,
    updateTreeData,
    reset
  }
}
