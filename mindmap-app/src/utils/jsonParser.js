/**
 * 将任意 JSON 数据转换为标准树形结构
 * @param {Object} data - 原始 JSON 数据
 * @param {Object} options - 配置选项
 * @param {string} options.labelKey - 作为节点标签的键名，默认为 'name' 或 'label'
 * @param {string} options.childrenKey - 作为子节点的键名，默认为 'children'
 * @param {string} options.idKey - 作为节点 ID 的键名，默认为 'id'
 * @returns {Object} 标准树形结构
 */
export function parseJsonToTree(data, options = {}) {
  const {
    labelKey = 'name',
    childrenKey = 'children',
    idKey = 'id'
  } = options

  // 生成唯一 ID
  let idCounter = 0
  const generateId = () => `node_${++idCounter}`

  // 递归转换节点
  function transformNode(node) {
    if (!node || typeof node !== 'object') {
      return {
        id: generateId(),
        label: String(node),
        children: []
      }
    }

    // 如果是数组，取第一个元素作为当前节点，其余作为子节点
    if (Array.isArray(node)) {
      if (node.length === 0) {
        return {
          id: generateId(),
          label: 'Empty',
          children: []
        }
      }

      return {
        id: generateId(),
        label: 'List',
        children: node.map(transformNode)
      }
    }

    // 对象处理
    const nodeData = { ...node }
    const label = findLabel(nodeData, labelKey)
    const children = extractChildren(nodeData, childrenKey)

    // 移除已处理的属性
    delete nodeData[labelKey]
    delete nodeData[childrenKey]
    delete nodeData[idKey]

    return {
      id: nodeData[idKey] || generateId(),
      label,
      children,
      _children: null, // 用于折叠功能
      ...nodeData
    }
  }

  // 查找节点标签
  function findLabel(node, key) {
    if (node[key]) return String(node[key])
    if (node.name) return String(node.name)
    if (node.label) return String(node.label)
    if (node.title) return String(node.title)

    // 尝试找一个字符串值作为标签
    for (const value of Object.values(node)) {
      if (typeof value === 'string' && value) {
        return value
      }
    }
    return 'Node'
  }

  // 提取子节点
  function extractChildren(node, key) {
    const childrenData = node[key] || node.children || node.items || node.nodes

    if (!childrenData) return []
    if (Array.isArray(childrenData)) {
      return childrenData.map(transformNode)
    }
    if (typeof childrenData === 'object') {
      // 如果子节点是对象，转换为数组
      return Object.entries(childrenData).map(([k, v]) =>
        transformNode(typeof v === 'object' ? v : { [labelKey]: `${k}: ${v}` })
      )
    }
    return []
  }

  return transformNode(data)
}

/**
 * 将树形结构转换为 JSON 字符串
 * @param {Object} tree - 树形结构
 * @returns {string} JSON 字符串
 */
export function treeToJson(tree) {
  return JSON.stringify(tree, null, 2)
}
