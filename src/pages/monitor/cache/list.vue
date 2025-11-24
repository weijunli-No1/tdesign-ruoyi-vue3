<template>
  <div class="app-container">
    <t-row :gutter="10">
      <t-col :span="8">
        <t-card class="box-card" style="height: calc(100vh - 125px)">
          <template #header>
            <view-module-icon style="width: 1em; height: 1em; vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">缓存列表</span>
            <t-button
              style="float: right; padding: 3px 0"
              variant="text"
              theme="primary"
              @click="refreshCacheNames()"
            >
              <template #icon><refresh-icon /></template>
            </t-button>
          </template>
          <t-table
            :loading="loading"
            :data="cacheNames"
            :columns="cacheNameColumns"
            :height="tableHeight"
            hover
            row-key="cacheName"
            @row-click="handleCacheNameRowClick"
            style="width: 100%"
          >
            <template #op="{ row }">
              <t-button
                variant="text"
                theme="primary"
                @click.stop="handleClearCacheName(row)"
              >
                <template #icon><delete-icon /></template>
              </t-button>
            </template>
          </t-table>
        </t-card>
      </t-col>

      <t-col :span="8">
        <t-card class="box-card" style="height: calc(100vh - 125px)">
          <template #header>
            <key-icon style="width: 1em; height: 1em; vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">键名列表</span>
            <t-button
              style="float: right; padding: 3px 0"
              variant="text"
              theme="primary"
              @click="refreshCacheKeys()"
            >
              <template #icon><refresh-icon /></template>
            </t-button>
          </template>
          <t-table
            :loading="subLoading"
            :data="cacheKeys"
            :columns="cacheKeyColumns"
            :height="tableHeight"
            hover
            row-key="rowKey"
            @row-click="handleCacheKeyRowClick"
            style="width: 100%"
          >
            <template #op="{ row }">
              <t-button
                variant="text"
                theme="primary"
                @click.stop="handleClearCacheKey(row)"
              >
                <template #icon><delete-icon /></template>
              </t-button>
            </template>
          </t-table>
        </t-card>
      </t-col>

      <t-col :span="8">
        <t-card class="box-card" :bordered="false" style="height: calc(100vh - 125px)">
          <template #header>
            <file-icon style="width: 1em; height: 1em; vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">缓存内容</span>
            <t-button
              style="float: right; padding: 3px 0"
              variant="text"
              theme="primary"
              @click="handleClearCacheAll()"
            >
              <template #icon><refresh-icon /></template>
              清理全部
            </t-button>
          </template>
          <t-form :data="cacheForm" label-align="right">
            <t-row :gutter="32">
              <t-col :span="12">
                <t-form-item label="缓存名称" name="cacheName">
                  <t-input v-model="cacheForm.cacheName" readonly />
                </t-form-item>
              </t-col>
              <t-col :span="12">
                <t-form-item label="缓存键名" name="cacheKey">
                  <t-input v-model="cacheForm.cacheKey" readonly />
                </t-form-item>
              </t-col>
              <t-col :span="12">
                <t-form-item label="缓存内容" name="cacheValue">
                  <t-textarea
                    v-model="cacheForm.cacheValue"
                    :autosize="{ minRows: 8, maxRows: 8 }"
                    readonly
                  />
                </t-form-item>
              </t-col>
            </t-row>
          </t-form>
        </t-card>
      </t-col>
    </t-row>
  </div>
</template>

<script setup name="CacheList">
import { listCacheName, listCacheKey, getCacheValue, clearCacheName, clearCacheKey, clearCacheAll } from "@/api/monitor/cache"
import { ViewModuleIcon, KeyIcon, FileIcon, RefreshIcon, DeleteIcon } from 'tdesign-icons-vue-next';
import { MessagePlugin } from 'tdesign-vue-next';

const cacheNames = ref([])
const cacheKeys = ref([])
const cacheForm = ref({})
const loading = ref(true)
const subLoading = ref(false)
const nowCacheName = ref("")
const tableHeight = ref(window.innerHeight - 200)

const cacheNameColumns = [
  { colKey: 'serial-number', title: '序号', width: 60, align: 'center' },
  { colKey: 'cacheName', title: '缓存名称', align: 'center', ellipsis: true, cell: (h, { row }) => nameFormatter(row) },
  { colKey: 'remark', title: '备注', align: 'center', ellipsis: true },
  { colKey: 'op', title: '操作', width: 60, align: 'center', fixed: 'right' }
];

const cacheKeyColumns = [
  { colKey: 'serial-number', title: '序号', width: 60, align: 'center' },
  { colKey: 'cacheKey', title: '缓存键名', align: 'center', ellipsis: true, cell: (h, { row }) => keyFormatter(row) },
  { colKey: 'op', title: '操作', width: 60, align: 'center', fixed: 'right' }
];

/** 查询缓存名称列表 */
function getCacheNames() {
  loading.value = true
  listCacheName().then(response => {
    cacheNames.value = response.data
    loading.value = false
  })
}

/** 刷新缓存名称列表 */
function refreshCacheNames() {
  getCacheNames()
  MessagePlugin.success("刷新缓存列表成功")
}

/** 清理指定名称缓存 */
function handleClearCacheName(row) {
  clearCacheName(row.cacheName).then(response => {
    MessagePlugin.success("清理缓存名称[" + row.cacheName + "]成功")
    getCacheKeys()
  })
}

/** 查询缓存键名列表 */
function getCacheKeys(row) {
  const cacheName = row !== undefined ? row.cacheName : nowCacheName.value
  if (cacheName === "") {
    return
  }
  subLoading.value = true
  listCacheKey(cacheName).then(response => {
    cacheKeys.value = response.data.map(key => ({ cacheKey: key, rowKey: key })); // Ensure unique key for table
    subLoading.value = false
    nowCacheName.value = cacheName
  })
}

function handleCacheNameRowClick({ row }) {
  getCacheKeys(row);
}

/** 刷新缓存键名列表 */
function refreshCacheKeys() {
  getCacheKeys()
  MessagePlugin.success("刷新键名列表成功")
}

/** 清理指定键名缓存 */
function handleClearCacheKey(row) {
  const cacheKey = row.cacheKey; // row is the object from cacheKeys array
  clearCacheKey(cacheKey).then(response => {
    MessagePlugin.success("清理缓存键名[" + cacheKey + "]成功")
    getCacheKeys()
  })
}

/** 列表前缀去除 */
function nameFormatter(row) {
  return row.cacheName.replace(":", "")
}

/** 键名前缀去除 */
function keyFormatter(row) {
  // row is the string key in original, but I mapped it to object {cacheKey: ...}
  // Wait, listCacheKey returns array of strings?
  // Original code:
  // <el-table-column ... :formatter="keyFormatter">
  // function keyFormatter(cacheKey) { return cacheKey.replace(nowCacheName.value, "") }
  // But in Element Plus table, formatter receives (row, column, cellValue, index).
  // If data is array of strings, row is the string.
  
  // In my TDesign implementation:
  // cacheKeys.value = response.data.map(key => ({ cacheKey: key, rowKey: key }));
  // So row is { cacheKey: '...' }
  return row.cacheKey.replace(nowCacheName.value, "")
}

/** 查询缓存内容详细 */
function handleCacheValue(cacheKey) {
  getCacheValue(nowCacheName.value, cacheKey).then(response => {
    cacheForm.value = response.data
  })
}

function handleCacheKeyRowClick({ row }) {
  handleCacheValue(row.cacheKey);
}

/** 清理全部缓存 */
function handleClearCacheAll() {
  clearCacheAll().then(response => {
    MessagePlugin.success("清理全部缓存成功")
  })
}

getCacheNames()
</script>

<style scoped>
:deep(.t-card__body) {
  height: calc(100% - 48px); /* Adjust based on header height */
  overflow: hidden;
}
</style>
