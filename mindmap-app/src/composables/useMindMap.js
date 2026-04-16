import { ref, reactive } from 'vue'
import { updateLayout as computeLayout, calculateCanvasSize } from '../utils/treeTransform'

/**
 * 思维导图核心逻辑
 */
export function useMindMap() {
  const rootData = ref(null)
  const nodes = ref([])
  const links = ref([])
  const selectedNode = ref(null)
  const expandedNodes = ref(new Set())
  const canvasSize = reactive({ width: 800, height: 600, offsetX: 0, offsetY: 0 })

  // 节点样式配置
  const config = reactive({
    nodeWidth: 140,
    nodeHeight: 45,
    marginX: 60,
    marginY: 15,
    colors: {
      nodeBg: '#ffffff',
      nodeBorder: '#409eff',
      nodeBorderSelected: '#67c23a',
      text: '#333333',
      line: '#ccc'
    }
  })

  /**
   * 初始化思维导图
   * @param {Object} data - 树形根节点数据
   */
  function initMindMap(data) {
    rootData.value = data
    // 默认展开根节点
    if (data && data.children && data.children.length > 0) {
      expandedNodes.value.add(data.id)
    }
    computeLayoutFunc()
  }

  /**
   * 更新布局计算
   */
  function computeLayoutFunc() {
    if (!rootData.value) {
      nodes.value = []
      links.value = []
      return
    }

    const layout = computeLayout(rootData.value, {
      nodeWidth: config.nodeWidth,
      nodeHeight: config.nodeHeight,
      marginX: config.marginX,
      marginY: config.marginY
    })

    nodes.value = layout.nodes
    links.value = layout.links

    // 计算画布大小
    const size = calculateCanvasSize(layout.nodes)
    canvasSize.width = size.width
    canvasSize.height = size.height
    canvasSize.offsetX = size.offsetX
    canvasSize.offsetY = size.offsetY
  }

  /**
   * 切换节点展开/折叠状态
   * @param {string} nodeId - 节点 ID
   */
  function toggleNode(nodeId) {
    const node = findNodeInTree(rootData.value, nodeId)
    if (!node) return

    if (node.children && node.children.length > 0) {
      if (expandedNodes.value.has(nodeId)) {
        // 折叠：将 children 移动到 _children
        node._children = node.children
        node.children = null
        expandedNodes.value.delete(nodeId)
      } else {
        // 展开：恢复子节点
        node.children = node._children
        node._children = null
        expandedNodes.value.add(nodeId)
      }
      computeLayoutFunc()
    }
  }

  /**
   * 在树中查找节点
   */
  function findNodeInTree(node, targetId) {
    if (!node) return null
    if (node.id === targetId) return node

    // 同时检查 children 和 _children（折叠时数据在 _children 中）
    const children = node.children || node._children
    if (children) {
      for (const child of children) {
        const found = findNodeInTree(child, targetId)
        if (found) return found
      }
    }
    return null
  }

  /**
   * 根据 ID 查找节点
   */
  function findNodeById(nodeId) {
    return nodes.value.find(n => n.id === nodeId)
  }

  /**
   * 选择节点
   */
  function selectNode(node) {
    selectedNode.value = node
  }

  /**
   * 添加子节点
   * @param {string} parentId - 父节点 ID
   * @param {Object} newNodeData - 新节点数据
   */
  function addChildNode(parentId, newNodeData) {
    const parentNode = findNodeInTree(rootData.value, parentId)
    if (!parentNode) return false

    if (!parentNode.children) {
      parentNode.children = []
    }

    parentNode.children.push({
      id: `node_${Date.now()}`,
      label: newNodeData.label || '新节点',
      children: []
    })

    // 如果父节点已展开，确保新节点可见
    if (expandedNodes.value.has(parentId)) {
      // 已经是展开状态
    } else {
      expandedNodes.value.add(parentId)
    }

    updateLayout()
    return true
  }

  /**
   * 删除节点
   * @param {string} nodeId - 节点 ID
   */
  function deleteNode(nodeId) {
    if (nodeId === rootData.value?.id) {
      // 不能删除根节点
      return false
    }

    const parent = findParentNode(rootData.value, nodeId)
    if (!parent || !parent.children) return false

    const index = parent.children.findIndex(c => c.id === nodeId)
    if (index > -1) {
      parent.children.splice(index, 1)
      computeLayoutFunc()
      return true
    }
    return false
  }

  /**
   * 查找父节点
   */
  function findParentNode(node, targetId) {
    if (!node) return null

    // 同时检查 children 和 _children（折叠时数据在 _children 中）
    const children = node.children || node._children
    if (!children) return null

    for (const child of children) {
      if (child.id === targetId) return node
      const found = findParentNode(child, targetId)
      if (found) return found
    }
    return null
  }

  /**
   * 更新节点标签
   * @param {string} nodeId - 节点 ID
   * @param {string} newLabel - 新标签
   */
  function updateNodeLabel(nodeId, newLabel) {
    const node = findNodeInTree(rootData.value, nodeId)
    if (node) {
      node.label = newLabel
      computeLayoutFunc()
      return true
    }
    return false
  }

  /**
   * 获取当前树数据
   */
  function getTreeData() {
    return rootData.value
  }

  /**
   * 重置
   */
  function reset() {
    rootData.value = null
    nodes.value = []
    links.value = []
    selectedNode.value = null
    expandedNodes.value.clear()
  }

  return {
    rootData,
    nodes,
    links,
    selectedNode,
    config,
    canvasSize,
    expandedNodes,
    initMindMap,
    toggleNode,
    selectNode,
    addChildNode,
    deleteNode,
    updateNodeLabel,
    findNodeById,
    getTreeData,
    reset
  }
}
