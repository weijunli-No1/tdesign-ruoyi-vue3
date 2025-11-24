<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="操作地址" name="operIp">
          <t-input v-model="queryParams.operIp" placeholder="请输入操作地址" clearable style="width: 240px;" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="系统模块" name="title">
          <t-input v-model="queryParams.title" placeholder="请输入系统模块" clearable style="width: 240px;" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="操作人员" name="operName">
          <t-input v-model="queryParams.operName" placeholder="请输入操作人员" clearable style="width: 240px;" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="类型" name="businessType">
          <t-select v-model="queryParams.businessType" placeholder="操作类型" clearable style="width: 240px">
            <t-option v-for="dict in sys_oper_type" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="queryParams.status" placeholder="操作状态" clearable style="width: 240px">
            <t-option v-for="dict in sys_common_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
        </t-form-item>
        <t-form-item label="操作时间" style="width: 308px">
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
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['monitor:operlog:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" @click="handleClean" v-hasPermi="['monitor:operlog:remove']">
            <template #icon><t-icon name="delete" /></template>清空
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['monitor:operlog:export']">
            <template #icon><t-icon name="download" /></template>导出
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="operlogList"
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
        <template #businessType="{ row }">
          <dict-tag :options="sys_oper_type" :value="row.businessType" />
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_common_status" :value="row.status" />
        </template>
        <template #costTime="{ row }">
          <span>{{ row.costTime }}毫秒</span>
        </template>
        <template #operation="{ row }">
          <t-button variant="text" theme="primary" @click="handleView(row)" v-hasPermi="['monitor:operlog:query']">
            <template #icon><t-icon name="browse" /></template>详细
          </t-button>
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

    <!-- 操作日志详细 -->
    <t-dialog header="操作日志详细" v-model:visible="open" width="800px" :footer="false">
      <t-form :data="form" label-width="100px">
        <t-row>
          <t-col :span="6">
            <t-form-item label="操作模块：">{{ form.title }} / {{ typeFormat(form) }}</t-form-item>
            <t-form-item label="登录信息：">{{ form.operName }} / {{ form.operIp }} / {{ form.operLocation }}</t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="请求地址：">{{ form.operUrl }}</t-form-item>
            <t-form-item label="请求方式：">{{ form.requestMethod }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="操作方法：">{{ form.method }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="请求参数：">{{ form.operParam }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="返回参数：">{{ form.jsonResult }}</t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="操作状态：">
              <div v-if="form.status === 0">正常</div>
              <div v-else-if="form.status === 1">失败</div>
            </t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="消耗时间：">{{ form.costTime }}毫秒</t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="操作时间：">{{ parseTime(form.operTime) }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="异常信息：" v-if="form.status === 1">{{ form.errorMsg }}</t-form-item>
          </t-col>
        </t-row>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="default" @click="open = false">关 闭</t-button>
        </div>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup name="Operlog">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import { list, delOperlog, cleanOperlog } from "@/api/monitor/operlog"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const { sys_oper_type, sys_common_status } = proxy.useDict("sys_oper_type", "sys_common_status")

const operlogList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const dateRange = ref([])
const defaultSort = ref({ sortBy: "operTime", descending: true })
const rowKey = "operId"
const refreshTable = ref(true)

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 50, align: 'center' },
  { colKey: 'operId', title: '日志编号', align: 'center' },
  { colKey: 'title', title: '系统模块', align: 'center', ellipsis: true },
  { colKey: 'businessType', title: '操作类型', align: 'center', cell: 'businessType' },
  { colKey: 'operName', title: '操作人员', align: 'center', width: 110, ellipsis: true, sortType: 'all' },
  { colKey: 'operIp', title: '操作地址', align: 'center', width: 130, ellipsis: true },
  { colKey: 'status', title: '操作状态', align: 'center', cell: 'status' },
  { colKey: 'operTime', title: '操作日期', align: 'center', width: 180, sortType: 'all' },
  { colKey: 'costTime', title: '消耗时间', align: 'center', width: 110, ellipsis: true, sortType: 'all', cell: 'costTime' },
  { colKey: 'operation', title: '操作', align: 'center', cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    operIp: undefined,
    title: undefined,
    operName: undefined,
    businessType: undefined,
    status: undefined,
    orderByColumn: undefined,
    isAsc: undefined
  }
})

const { queryParams, form } = toRefs(data)

/** 查询登录日志 */
function getList() {
  loading.value = true
  list(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
    operlogList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 操作日志类型字典翻译 */
function typeFormat(row, column) {
  return proxy.selectDictLabel(sys_oper_type.value, row.businessType)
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
  // proxy.$refs["operlogRef"].sort(defaultSort.value.prop, defaultSort.value.order)
  handleQuery()
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  ids.value = selection
  multiple.value = !selection.length
}

/** 排序触发事件 */
function handleSortChange(sort) {
  queryParams.value.orderByColumn = sort.sortBy
  queryParams.value.isAsc = sort.descending ? 'descending' : 'ascending'
  getList()
}

/** 详细按钮操作 */
function handleView(row) {
  open.value = true
  form.value = row
}

/** 删除按钮操作 */
function handleDelete(row) {
  const operIds = row.operId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除日志编号为"' + operIds + '"的数据项?',
    onConfirm: () => {
      delOperlog(operIds).then(() => {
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
    body: "是否确认清空所有操作日志数据项?",
    onConfirm: () => {
      cleanOperlog().then(() => {
        getList()
        MessagePlugin.success("清空成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("monitor/operlog/export",{
    ...queryParams.value,
  }, `config_${new Date().getTime()}.xlsx`)
}

getList()
</script>
