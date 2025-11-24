<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="登录地址" name="ipaddr">
          <t-input v-model="queryParams.ipaddr" placeholder="请输入登录地址" clearable style="width: 240px;" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="用户名称" name="userName">
          <t-input v-model="queryParams.userName" placeholder="请输入用户名称" clearable style="width: 240px;" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="queryParams.status" placeholder="登录状态" clearable style="width: 240px">
            <t-option v-for="dict in sys_common_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
        </t-form-item>
        <t-form-item label="登录时间" style="width: 308px">
          <t-date-range-picker v-model="dateRange" allow-input clearable separator="-" :placeholder="['开始日期', '结束日期']" enable-time-picker />
        </t-form-item>
        <t-form-item>
          <t-button theme="primary" @click="handleQuery">搜索</t-button>
          <t-button theme="default" @click="resetQuery">重置</t-button>
        </t-form-item>
      </t-form>
    </t-card>

    <t-card :bordered="false" class="table-card-container" style="margin-top: 16px;">
      <t-row :gutter="10" class="mb8" style="margin-bottom: 16px;">
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['monitor:logininfor:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" @click="handleClean" v-hasPermi="['monitor:logininfor:remove']">
            <template #icon><t-icon name="delete" /></template>清空
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="primary" variant="outline" :disabled="single" @click="handleUnlock" v-hasPermi="['monitor:logininfor:unlock']">
            <template #icon><t-icon name="unlock" /></template>解锁
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['monitor:logininfor:export']">
            <template #icon><t-icon name="download" /></template>导出
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="logininforList"
        :columns="columns.filter(col => col.visible !== false)"
        :row-key="rowKey"
        :loading="loading"
        :selected-row-keys="ids"
        @select-change="handleSelectionChange"
        @sort-change="handleSortChange"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #status="{ row }">
          <dict-tag :options="sys_common_status" :value="row.status" />
        </template>
      </t-table>

      <pagination
        v-show="total > 0"
        :total="total"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
      />
    </t-card>
  </div>
</template>

<script setup name="Logininfor">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import { list, delLogininfor, cleanLogininfor, unlockLogininfor } from "@/api/monitor/logininfor"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const { sys_common_status } = proxy.useDict("sys_common_status")

const logininforList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const selectName = ref("")
const total = ref(0)
const dateRange = ref([])
const defaultSort = ref({ sortBy: "loginTime", descending: true })
const rowKey = "infoId"
const refreshTable = ref(true)

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'infoId', title: '访问编号', align: 'center' },
  { colKey: 'userName', title: '用户名称', align: 'center', ellipsis: true, sortType: 'all' },
  { colKey: 'ipaddr', title: '地址', align: 'center', ellipsis: true },
  { colKey: 'loginLocation', title: '登录地点', align: 'center', ellipsis: true },
  { colKey: 'os', title: '操作系统', align: 'center', ellipsis: true },
  { colKey: 'browser', title: '浏览器', align: 'center', ellipsis: true },
  { colKey: 'status', title: '登录状态', align: 'center', cell: 'status' },
  { colKey: 'msg', title: '描述', align: 'center', ellipsis: true },
  { colKey: 'loginTime', title: '访问时间', align: 'center', width: 180, sortType: 'all' }
])

// 查询参数
const queryParams = ref({
  pageNum: 1,
  pageSize: 10,
  ipaddr: undefined,
  userName: undefined,
  status: undefined,
  orderByColumn: undefined,
  isAsc: undefined
})

/** 查询登录日志列表 */
function getList() {
  loading.value = true
  list(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
    logininforList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  dateRange.value = []
  proxy.resetForm("queryRef")
  queryParams.value.pageNum = 1
  // proxy.$refs["logininforRef"].sort(defaultSort.value.prop, defaultSort.value.order) // TDesign table sort is different
  handleQuery()
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  ids.value = selection
  multiple.value = !selection.length
  single.value = selection.length != 1
  selectName.value = selection.map(item => logininforList.value.find(row => row.infoId === item).userName)
}

/** 排序触发事件 */
function handleSortChange(sort) {
  queryParams.value.orderByColumn = sort.sortBy
  queryParams.value.isAsc = sort.descending ? 'descending' : 'ascending'
  getList()
}

/** 删除按钮操作 */
function handleDelete(row) {
  const infoIds = row.infoId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除访问编号为"' + infoIds + '"的数据项?',
    onConfirm: () => {
      delLogininfor(infoIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

/** 清空按钮操作 */
function handleClean() {
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: "是否确认清空所有登录日志数据项?",
    onConfirm: () => {
      cleanLogininfor().then(() => {
        getList()
        MessagePlugin.success("清空成功")
        confirmDia.hide()
      })
    }
  })
}

/** 解锁按钮操作 */
function handleUnlock() {
  const username = selectName.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认解锁用户"' + username + '"数据项?',
    onConfirm: () => {
      unlockLogininfor(username).then(() => {
        MessagePlugin.success("用户" + username + "解锁成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("monitor/logininfor/export", {
    ...queryParams.value,
  }, `logininfor_${new Date().getTime()}.xlsx`)
}

getList()
</script>
