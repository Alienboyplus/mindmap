<template>
  <div class="app-container">
    <el-container>
      <!-- 侧边栏：数据输入 -->
      <el-aside width="400px">
        <div class="sidebar-header">
          <h3>数据源配置</h3>
        </div>

        <el-form :model="configForm" label-width="80px" size="small">
          <el-form-item label="接口地址">
            <el-input
              v-model="configForm.apiUrl"
              placeholder="http://api.example.com/mindmap"
            />
          </el-form-item>

          <el-form-item label="请求方式">
            <el-select v-model="configForm.method" style="width: 100%">
              <el-option label="GET" value="GET" />
              <el-option label="POST" value="POST" />
            </el-select>
          </el-form-item>

          <el-form-item>
            <el-button type="primary" @click="loadData" :loading="loading">
              加载数据
            </el-button>
            <el-button @click="useMockData">使用 Mock 数据</el-button>
          </el-form-item>
        </el-form>

        <el-divider />

        <div class="json-editor-section">
          <h4>JSON 数据</h4>
          <el-input
            v-model="rawJson"
            type="textarea"
            :rows="10"
            placeholder="粘贴 JSON 数据或从接口加载"
            style="font-family: monospace; font-size: 12px;"
          />
          <el-button type="success" @click="parseJsonManual" style="margin-top: 10px; width: 100%">
            解析并刷新思维导图
          </el-button>
        </div>

        <el-divider />

        <div class="export-section">
          <h4>导出</h4>
          <el-button-group style="width: 100%">
            <el-button @click="exportToPng">PNG</el-button>
            <el-button @click="exportToJpeg">JPG</el-button>
            <el-button @click="exportToPdf">PDF</el-button>
            <el-button @click="exportToJson">JSON</el-button>
          </el-button-group>
        </div>
      </el-aside>

      <!-- 主内容区：思维导图 -->
      <el-main>
        <div class="mindmap-wrapper" ref="mindmapWrapperRef">
          <MindMap
            v-if="treeData"
            ref="mindmapRef"
            :data="treeData"
            @node-select="handleNodeSelect"
            @node-add="handleNodeAdd"
            @node-edit="handleNodeEdit"
            @node-delete="handleNodeDelete"
          />
          <div v-else class="empty-state">
            <el-empty description="暂无数据，请从接口加载或使用 Mock 数据" />
          </div>
        </div>
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import MindMap from './components/MindMap/MindMap.vue'
import { useJsonParser } from './composables/useJsonParser'
import { useExport } from './composables/useExport'

// JSON 解析
const { treeData, rawJson, loading, parseJson, exportToJson: getJson } = useJsonParser()

// 导出功能
const { exportToPng, exportToJpeg, exportToPdf, exportToJson } = useExport()

// 引用
const mindmapWrapperRef = ref(null)
const mindmapRef = ref(null)

// 配置表单
const configForm = reactive({
  apiUrl: '',
  method: 'GET'
})

// Mock 数据
const mockData = {
  id: 'root',
  name: '中心主题',
  children: [
    {
      id: '1',
      name: '分支主题 1',
      children: [
        { id: '1-1', name: '子主题 1-1' },
        { id: '1-2', name: '子主题 1-2' },
        { id: '1-3', name: '子主题 1-3' }
      ]
    },
    {
      id: '2',
      name: '分支主题 2',
      children: [
        { id: '2-1', name: '子主题 2-1' },
        { id: '2-2', name: '子主题 2-2' }
      ]
    },
    {
      id: '3',
      name: '分支主题 3',
      children: [
        {
          id: '3-1',
          name: '子主题 3-1',
          children: [
            { id: '3-1-1', name: '孙主题 3-1-1' },
            { id: '3-1-2', name: '孙主题 3-1-2' }
          ]
        }
      ]
    }
  ]
}

// 加载数据
async function loadData() {
  if (!configForm.apiUrl) {
    ElMessage.warning('请输入接口地址')
    return
  }

  loading.value = true
  try {
    const response = await fetch(configForm.apiUrl, {
      method: configForm.method,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    parseJson(data)
    ElMessage.success('数据加载成功')
  } catch (e) {
    ElMessage.error('加载失败：' + e.message)
  } finally {
    loading.value = false
  }
}

// 使用 Mock 数据
function useMockData() {
  parseJson(mockData)
  ElMessage.success('Mock 数据已加载')
}

// 手动解析 JSON
function parseJsonManual() {
  if (!rawJson.value.trim()) {
    ElMessage.warning('请输入 JSON 数据')
    return
  }
  try {
    const data = JSON.parse(rawJson.value)
    parseJson(data)
    ElMessage.success('解析成功')
  } catch (e) {
    ElMessage.error('JSON 格式错误：' + e.message)
  }
}

// 节点事件处理
function handleNodeSelect(node) {
  console.log('节点选中:', node)
}

function handleNodeAdd(parentNode) {
  ElMessage.success('已添加子节点')
}

function handleNodeEdit({ node, newLabel }) {
  ElMessage.success(`节点已更新：${newLabel}`)
}

function handleNodeDelete(node) {
  ElMessage.info('节点已删除')
}
</script>

<style>
html, body, #app {
  height: 100%;
  margin: 0;
  padding: 0;
}

.app-container {
  height: 100%;
}

.el-container {
  height: 100%;
}

.el-aside {
  background: #fff;
  border-right: 1px solid #e4e7ed;
  padding: 20px;
  overflow-y: auto;
}

.sidebar-header h3 {
  margin: 0 0 16px 0;
  color: #303133;
}

.el-main {
  padding: 0;
  overflow: hidden;
  background: #f5f7fa;
}

.mindmap-wrapper {
  height: 100%;
  width: 100%;
  overflow: auto;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.json-editor-section h4,
.export-section h4 {
  margin: 0 0 12px 0;
  color: #303133;
}

.el-divider {
  margin: 20px 0;
}

.export-section {
  margin-top: 20px;
}
</style>
