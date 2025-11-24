<template>
  <!-- 导入表 -->
  <t-dialog header="导入表" v-model:visible="visible" width="800px" top="5vh" :footer="false">
    <t-form ref="queryRef" :data="queryParams" layout="inline">
      <t-form-item label="表名称" name="tableName">
        <t-input
          v-model="queryParams.tableName"
          placeholder="请输入表名称"
          clearable
          style="width: 180px"
          @enter="handleQuery"
        />
      </t-form-item>
      <t-form-item label="表描述" name="tableComment">
        <t-input
          v-model="queryParams.tableComment"
          placeholder="请输入表描述"
          clearable
          style="width: 180px"
          @enter="handleQuery"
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
    <t-row>
      <t-table
        ref="table"
        :data="dbTableList"
        :columns="columns"
        :selected-row-keys="selectedRowKeys"
        row-key="tableName"
        @select-change="handleSelectionChange"
        @row-click="clickRow"
        height="260px"
        hover
      >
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
    </t-row>
    <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
      <t-button theme="primary" @click="handleImportTable">确 定</t-button>
      <t-button theme="default" @click="visible = false">取 消</t-button>
    </div>
  </t-dialog>
</template>

<script setup>
import { listDbTable, importTable } from "@/api/tool/gen"
import { SearchIcon, RefreshIcon } from 'tdesign-icons-vue-next';
import { MessagePlugin } from 'tdesign-vue-next';

const total = ref(0)
const visible = ref(false)
const tables = ref([])
const dbTableList = ref([])
const selectedRowKeys = ref([])
const { proxy } = getCurrentInstance()

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  tableName: undefined,
  tableComment: undefined
})

const columns = [
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'tableName', title: '表名称', ellipsis: true },
  { colKey: 'tableComment', title: '表描述', ellipsis: true },
  { colKey: 'createTime', title: '创建时间' },
  { colKey: 'updateTime', title: '更新时间' }
];

const emit = defineEmits(["ok"])

/** 查询参数列表 */
function show() {
  getList()
  visible.value = true
}

/** 单击选择行 */
function clickRow({ row }) {
  // TDesign table row click doesn't automatically toggle selection in the same way Element does with toggleRowSelection
  // We need to manage selectedRowKeys manually if we want click-to-select
  const index = selectedRowKeys.value.indexOf(row.tableName);
  if (index === -1) {
    selectedRowKeys.value.push(row.tableName);
  } else {
    selectedRowKeys.value.splice(index, 1);
  }
  handleSelectionChange(selectedRowKeys.value);
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  selectedRowKeys.value = selection;
  tables.value = selection; // selection is array of row keys (tableName)
}

/** 查询表数据 */
function getList() {
  listDbTable(queryParams).then(res => {
    dbTableList.value = res.rows
    total.value = res.total
  })
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

/** 导入按钮操作 */
function handleImportTable() {
  const tableNames = tables.value.join(",")
  if (tableNames == "") {
    MessagePlugin.error("请选择要导入的表")
    return
  }
  importTable({ tables: tableNames }).then(res => {
    MessagePlugin.success(res.msg)
    if (res.code === 200) {
      visible.value = false
      emit("ok")
    }
  })
}

defineExpose({
  show,
})
</script>
