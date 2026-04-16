import { hierarchy, tree } from 'd3-hierarchy'

/**
 * 将标准树形结构转换为布局数据
 * @param {Object} rootData - 标准树形结构根节点
 * @param {Object} options - 布局选项
 * @param {number} options.nodeWidth - 节点宽度
 * @param {number} options.nodeHeight - 节点高度
 * @param {number} options.marginX - 水平间距
 * @param {number} options.marginY - 垂直间距
 * @returns {Object} 包含节点和连线的布局数据
 */
export function transformTreeLayout(rootData, options = {}) {
  const {
    nodeWidth = 120,
    nodeHeight = 40,
    marginX = 50,
    marginY = 20
  } = options

  if (!rootData) {
    return { nodes: [], links: [] }
  }

  // 创建层次结构，支持 _children 折叠逻辑
  const root = hierarchy(rootData, d => {
    // 优先使用 children（展开状态），如果没有则使用 null（折叠状态）
    return d.children || null
  })

  // 计算树形布局
  const treeLayout = tree()
    .nodeSize([nodeHeight + marginY, nodeWidth + marginX])
    .separation((a, b) => (a.parent === b.parent ? 1 : 1.2))

  treeLayout(root)

  // 转换节点数据
  const nodes = root.descendants().map((node, index) => ({
    id: node.data.id,
    label: node.data.label,
    x: node.y, // d3 树形布局 y 是水平方向
    y: node.x, // d3 树形布局 x 是垂直方向
    depth: node.depth,
    height: node.height,
    data: node.data,
    collapsed: false
  }))

  // 生成连线数据
  const links = root.links().map(link => ({
    source: {
      id: link.source.data.id,
      x: link.source.y,
      y: link.source.x
    },
    target: {
      id: link.target.data.id,
      x: link.target.y,
      y: link.target.x
    }
  }))

  return { nodes, links }
}

/**
 * 更新树形布局（用于展开/折叠后重新计算）
 * @param {Object} rootData - 根节点数据
 * @returns {Object} 布局数据
 */
export function updateLayout(rootData) {
  return transformTreeLayout(rootData)
}

/**
 * 计算画布大小以适应树形结构
 * @param {Array} nodes - 节点数组
 * @param {Object} padding - 内边距
 * @returns {Object} 画布尺寸
 */
export function calculateCanvasSize(nodes, padding = { top: 50, right: 50, bottom: 50, left: 200 }) {
  if (!nodes || nodes.length === 0) {
    return { width: 800, height: 600, offsetX: 0, offsetY: 0 }
  }

  const minX = Math.min(...nodes.map(n => n.x))
  const maxX = Math.max(...nodes.map(n => n.x))
  const minY = Math.min(...nodes.map(n => n.y))
  const maxY = Math.max(...nodes.map(n => n.y))

  return {
    width: Math.max(800, maxX + padding.right),
    height: Math.max(600, maxY - minY + padding.top + padding.bottom),
    offsetX: Math.max(0, padding.left - minX),
    offsetY: padding.top - minY
  }
}
