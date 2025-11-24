<template>
  <t-card>
    <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch">
      <t-form-item label="表名称" name="tableName">
        <t-input
          v-model="queryParams.tableName"
          placeholder="请输入表名称"
          clearable
          style="width: 200px"
          @enter="handleQuery"
        />
      </t-form-item>
      <t-form-item label="表描述" name="tableComment">
        <t-input
          v-model="queryParams.tableComment"
          placeholder="请输入表描述"
          clearable
          style="width: 200px"
          @enter="handleQuery"
        />
      </t-form-item>
      <t-form-item label="创建时间" style="width: 308px">
        <t-date-range-picker
          v-model="dateRange"
          allow-input
          clearable
          separator="-"
          :placeholder="['开始日期', '结束日期']"
        />
      </t-form-item>
      <t-form-item>
        <t-button theme="primary" @click="handleQuery">
          <template #icon><search-icon /></template>
          搜索
        </t-button>
        <t-button theme="default" @click="resetQuery">
          <template #icon><refresh-icon /></template>
          重置
        </t-button>
      </t-form-item>
    </t-form>

    <t-row :gutter="10" class="mb8" style="margin-top: 10px; margin-bottom: 10px;">
      <t-col :span="1.5">
        <t-button
          theme="primary"
          variant="outline"
          :disabled="multiple"
          @click="handleGenTable"
          v-hasPermi="['tool:gen:code']"
        >
          <template #icon><download-icon /></template>
          生成
        </t-button>
      </t-col>
      <t-col :span="1.5">
        <t-button
          theme="primary"
          variant="outline"
          @click="openCreateTable"
          v-hasRole="['admin']"
        >
          <template #icon><add-icon /></template>
          创建
        </t-button>
      </t-col>
      <t-col :span="1.5">
        <t-button
          theme="default"
          variant="outline"
          @click="openImportTable"
          v-hasPermi="['tool:gen:import']"
        >
          <template #icon><upload-icon /></template>
          导入
        </t-button>
      </t-col>
      <t-col :span="1.5">
        <t-button
          theme="success"
          variant="outline"
          :disabled="single"
          @click="handleEditTable"
          v-hasPermi="['tool:gen:edit']"
        >
          <template #icon><edit-icon /></template>
          修改
        </t-button>
      </t-col>
      <t-col :span="1.5">
        <t-button
          theme="danger"
          variant="outline"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['tool:gen:remove']"
        >
          <template #icon><delete-icon /></template>
          删除
        </t-button>
      </t-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </t-row>

    <t-table
      :loading="loading"
      :data="tableList"
      :columns="columns"
      :selected-row-keys="ids"
      row-key="tableId"
      @select-change="handleSelectionChange"
      @sort-change="handleSortChange"
      hover
    >
      <template #op="{ row }">
        <t-tooltip content="预览" placement="top">
          <t-button variant="text" theme="primary" @click="handlePreview(row)" v-hasPermi="['tool:gen:preview']">
            <template #icon><browse-icon /></template>
          </t-button>
        </t-tooltip>
        <t-tooltip content="编辑" placement="top">
          <t-button variant="text" theme="primary" @click="handleEditTable(row)" v-hasPermi="['tool:gen:edit']">
            <template #icon><edit-icon /></template>
          </t-button>
        </t-tooltip>
        <t-tooltip content="删除" placement="top">
          <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['tool:gen:remove']">
            <template #icon><delete-icon /></template>
          </t-button>
        </t-tooltip>
        <t-tooltip content="同步" placement="top">
          <t-button variant="text" theme="primary" @click="handleSynchDb(row)" v-hasPermi="['tool:gen:edit']">
            <template #icon><refresh-icon /></template>
          </t-button>
        </t-tooltip>
        <t-tooltip content="生成代码" placement="top">
          <t-button variant="text" theme="primary" @click="handleGenTable(row)" v-hasPermi="['tool:gen:code']">
            <template #icon><download-icon /></template>
          </t-button>
        </t-tooltip>
      </template>
    </t-table>

    <t-pagination
      v-show="total > 0"
      :total="total"
      v-model:current="queryParams.pageNum"
      v-model:pageSize="queryParams.pageSize"
      @change="getList"
      show-jumper
      show-sizer
      style="margin-top: 20px"
    />

    <!-- 预览界面 -->
    <t-dialog :header="preview.title" v-model:visible="preview.open" width="80%" top="5vh" :footer="false">
      <t-tabs v-model="preview.activeName">
        <t-tab-panel
          v-for="(value, key) in preview.data"
          :label="key.substring(key.lastIndexOf('/')+1,key.indexOf('.vm'))"
          :value="key.substring(key.lastIndexOf('/')+1,key.indexOf('.vm'))"
          :key="value"
        >
          <t-button variant="text" theme="primary" @click="copyText(value)" style="float:right">
            <template #icon><file-copy-icon /></template>
            复制
          </t-button>
          <pre>{{ value }}</pre>
        </t-tab-panel>
      </t-tabs>
    </t-dialog>
    <import-table ref="importRef" @ok="handleQuery" />
    <create-table ref="createRef" @ok="handleQuery" />
  </t-card>
</template>

<script setup name="Gen">
import { listTable, previewTable, delTable, genCode, synchDb } from "@/api/tool/gen"
import router from "@/router"
import importTable from "./importTable"
import createTable from "./createTable"
import { SearchIcon, RefreshIcon, DownloadIcon, AddIcon, UploadIcon, EditIcon, DeleteIcon, BrowseIcon, FileCopyIcon } from 'tdesign-icons-vue-next';
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import useClipboard from 'vue-clipboard3';

const { toClipboard } = useClipboard();
const route = useRoute()
const { proxy } = getCurrentInstance()

const tableList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const tableNames = ref([])
const dateRange = ref([])
const uniqueId = ref("")
const defaultSort = ref({ sortBy: "createTime", descending: true })

const data = reactive({
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    tableName: undefined,
    tableComment: undefined,
    orderByColumn: defaultSort.value.sortBy,
    isAsc: defaultSort.value.descending ? 'descending' : 'ascending'
  },
  preview: {
    open: false,
    title: "代码预览",
    data: {},
    activeName: "domain.java"
  }
})

const { queryParams, preview } = toRefs(data)

const columns = [
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'serial-number', title: '序号', width: 50, align: 'center', cell: (h, { rowIndex }) => (queryParams.value.pageNum - 1) * queryParams.value.pageSize + rowIndex + 1 },
  { colKey: 'tableName', title: '表名称', align: 'center', ellipsis: true },
  { colKey: 'tableComment', title: '表描述', align: 'center', ellipsis: true },
  { colKey: 'className', title: '实体', align: 'center', ellipsis: true },
  { colKey: 'createTime', title: '创建时间', align: 'center', width: 160, sortType: 'all' },
  { colKey: 'updateTime', title: '更新时间', align: 'center', width: 160, sortType: 'all' },
  { colKey: 'op', title: '操作', align: 'center', width: 330, fixed: 'right' }
];

onActivated(() => {
  const time = route.query.t
  if (time != null && time != uniqueId.value) {
    uniqueId.value = time
    queryParams.value.pageNum = Number(route.query.pageNum)
    dateRange.value = []
    proxy.resetForm("queryRef")
    getList()
  }
})

/** 查询表集合 */
function getList() {
  loading.value = true
  listTable(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
    tableList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

/** 生成代码操作 */
function handleGenTable(row) {
  const tbNames = row.tableName || tableNames.value
  if (tbNames == "") {
    MessagePlugin.error("请选择要生成的数据")
    return
  }
  if (row.genType === "1") {
    genCode(row.tableName).then(response => {
      MessagePlugin.success("成功生成到自定义路径：" + row.genPath)
    })
  } else {
    proxy.$download.zip("/tool/gen/batchGenCode?tables=" + tbNames, "ruoyi.zip")
  }
}

/** 同步数据库操作 */
function handleSynchDb(row) {
  const tableName = row.tableName
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '确认要强制同步"' + tableName + '"表结构吗？',
    onConfirm: () => {
      synchDb(tableName).then(() => {
        MessagePlugin.success("同步成功")
        confirmDia.hide()
      })
    }
  })
}

/** 打开导入表弹窗 */
function openImportTable() {
  proxy.$refs["importRef"].show()
}

/** 打开创建表弹窗 */
function openCreateTable() {
  proxy.$refs["createRef"].show()
}

/** 重置按钮操作 */
function resetQuery() {
  dateRange.value = []
  proxy.resetForm("queryRef")
  queryParams.value.pageNum = 1
  // proxy.$refs["genRef"].sort(defaultSort.value.prop, defaultSort.value.order) // TDesign table sort reset might be different
}

/** 预览按钮 */
function handlePreview(row) {
  previewTable(row.tableId).then(response => {
    preview.value.data = response.data
    preview.value.open = true
    preview.value.activeName = "domain.java"
  })
}

/** 复制代码成功 */
async function copyText(text) {
  try {
    await toClipboard(text);
    MessagePlugin.success("复制成功");
  } catch (e) {
    MessagePlugin.error("复制失败");
  }
}

// 多选框选中数据
function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.tableId)
  tableNames.value = selection.map(item => item.tableName)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

/** 排序触发事件 */
function handleSortChange(sort) {
  queryParams.value.orderByColumn = sort.sortBy
  queryParams.value.isAsc = sort.descending ? 'descending' : 'ascending'
  getList()
}

/** 修改按钮操作 */
function handleEditTable(row) {
  const tableId = row.tableId || ids.value[0]
  const tableName = row.tableName || tableNames.value[0]
  const params = { pageNum: queryParams.value.pageNum }
  proxy.$tab.openPage("修改[" + tableName + "]生成配置", '/tool/gen-edit/index/' + tableId, params)
}

/** 删除按钮操作 */
function handleDelete(row) {
  const tableIds = row.tableId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除表编号为"' + tableIds + '"的数据项？',
    onConfirm: () => {
      delTable(tableIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

getList()
</script>
