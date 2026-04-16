<template>
  <div class="mindmap-container" ref="containerRef">
    <svg class="mindmap-links" :width="canvasSize.width" :height="canvasSize.height">
      <g :transform="`translate(${canvasSize.offsetX}, ${canvasSize.offsetY})`">
        <path
          v-for="(link, index) in links"
          :key="`link-${index}`"
          :d="generatePath(link.source, link.target)"
          class="mindmap-link"
          :style="{ stroke: config.colors.line }"
        />
      </g>
    </svg>

    <div class="mindmap-nodes" :style="{
      width: canvasSize.width + 'px',
      height: canvasSize.height + 'px',
      transform: `translate(${canvasSize.offsetX}px, ${canvasSize.offsetY}px)`
    }"
    @click="handleContainerClick"
    >
      <div
        v-for="node in nodes"
        :key="node.id"
        class="mindmap-node"
        :class="{ selected: selectedNode?.id === node.id }"
        :style="{
          left: node.x + 'px',
          top: node.y + 'px',
          width: config.nodeWidth + 'px',
          height: config.nodeHeight + 'px',
          borderColor: selectedNode?.id === node.id ? config.colors.nodeBorderSelected : config.colors.nodeBorder
        }"
        @click.stop="handleNodeClick(node)"
        @contextmenu.stop="handleNodeRightClick($event, node)"
      >
        <span class="node-label">{{ node.label }}</span>
        <span
          v-if="hasChildren(node)"
          class="node-toggle"
          @click.stop="toggleNode(node)"
        >
          {{ expandedNodes.has(node.id) ? '−' : '+' }}
        </span>
      </div>
    </div>

    <!-- 右键菜单 -->
    <div
      v-if="contextMenu.visible"
      class="context-menu"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
    >
      <div class="context-menu-item" @click="handleAddChild">添加子节点</div>
      <div class="context-menu-item" @click="handleEditNode">编辑节点</div>
      <div class="context-menu-item" @click="handleDeleteNode">删除节点</div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useMindMap } from '../../composables/useMindMap'

const props = defineProps({
  data: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['node-select', 'node-add', 'node-edit', 'node-delete'])

const containerRef = ref(null)

const {
  nodes,
  links,
  selectedNode,
  config,
  canvasSize,
  initMindMap,
  toggleNode: toggleNodeExpand,
  addChildNode,
  deleteNode,
  updateNodeLabel,
  getTreeData,
  expandedNodes
} = useMindMap()

const contextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  currentNode: null
})

// 监听数据变化
watch(() => props.data, (newData) => {
  if (newData) {
    initMindMap(newData)
  }
}, { immediate: true, deep: true })

// 检查是否有子节点（包括已折叠的）
function hasChildren(node) {
  const treeNode = findNodeInTree(node.id)
  return (treeNode?.children && treeNode.children.length > 0) ||
         (treeNode?._children && treeNode._children.length > 0)
}

// 在树中查找节点
function findNodeInTree(targetId) {
  const tree = getTreeData()
  function find(node) {
    if (!node) return null
    if (node.id === targetId) return node
    // 同时检查 children 和 _children（折叠时数据在 _children 中）
    const children = node.children || node._children
    if (children) {
      for (const child of children) {
        const found = find(child)
        if (found) return found
      }
    }
    return null
  }
  return find(tree)
}

// 节点点击
function handleNodeClick(node) {
  selectedNode.value = node
  emit('node-select', node)
}

// 容器点击 - 关闭右键菜单
function handleContainerClick() {
  closeContextMenu()
}

// 节点右键
function handleNodeRightClick(event, node) {
  event.preventDefault()
  contextMenu.x = event.clientX
  contextMenu.y = event.clientY
  contextMenu.currentNode = node
  contextMenu.visible = true
  selectedNode.value = node
}

// 切换展开/折叠
function toggleNode(node) {
  toggleNodeExpand(node.id)
}

// 添加子节点
function handleAddChild() {
  if (contextMenu.currentNode) {
    addChildNode(contextMenu.currentNode.id, { label: '新节点' })
    emit('node-add', contextMenu.currentNode)
  }
  closeContextMenu()
}

// 编辑节点
function handleEditNode() {
  if (contextMenu.currentNode) {
    const newLabel = prompt('编辑节点名称:', contextMenu.currentNode.label)
    if (newLabel && newLabel.trim()) {
      updateNodeLabel(contextMenu.currentNode.id, newLabel.trim())
      emit('node-edit', { node: contextMenu.currentNode, newLabel })
    }
  }
  closeContextMenu()
}

// 删除节点
function handleDeleteNode() {
  if (contextMenu.currentNode) {
    if (confirm('确定要删除这个节点吗？')) {
      deleteNode(contextMenu.currentNode.id)
      emit('node-delete', contextMenu.currentNode)
    }
  }
  closeContextMenu()
}

// 关闭右键菜单
function closeContextMenu() {
  contextMenu.visible = false
  contextMenu.currentNode = null
}

// 生成贝塞尔曲线路径
function generatePath(source, target) {
  const nodeWidth = 140
  const nodeHeight = 45
  const startX = source.x + nodeWidth
  const startY = source.y + nodeHeight / 2
  const endX = target.x
  const endY = target.y + nodeHeight / 2

  const controlPoint1X = startX + (endX - startX) / 2
  const controlPoint1Y = startY
  const controlPoint2X = startX + (endX - startX) / 2
  const controlPoint2Y = endY

  return `M ${startX} ${startY} C ${controlPoint1X} ${controlPoint1Y}, ${controlPoint2X} ${controlPoint2Y}, ${endX} ${endY}`
}
</script>

<style scoped>
.mindmap-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: auto;
  background: #f5f7fa;
}

.mindmap-links {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
}

.mindmap-link {
  fill: none;
  stroke-width: 2;
}

.mindmap-nodes {
  position: absolute;
  top: 0;
  left: 0;
}

.mindmap-node {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 2px solid #409eff;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.mindmap-node:hover {
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
}

.mindmap-node.selected {
  background: #f0f9ff;
  border-color: #67c23a;
}

.node-label {
  font-size: 14px;
  color: #333;
  padding: 0 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-toggle {
  position: absolute;
  right: -10px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  background: #409eff;
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  cursor: pointer;
  user-select: none;
}

.node-toggle:hover {
  background: #66b1ff;
}

.context-menu {
  position: fixed;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  z-index: 9999;
  padding: 4px 0;
}

.context-menu-item {
  padding: 8px 16px;
  cursor: pointer;
  font-size: 14px;
  color: #606266;
}

.context-menu-item:hover {
  background: #f5f7fa;
}
</style>
