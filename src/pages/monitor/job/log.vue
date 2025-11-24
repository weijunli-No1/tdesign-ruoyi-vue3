<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="任务名称" name="jobName">
          <t-input v-model="queryParams.jobName" placeholder="请输入任务名称" clearable style="width: 240px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="任务组名" name="jobGroup">
          <t-select v-model="queryParams.jobGroup" placeholder="请选择任务组名" clearable style="width: 240px">
            <t-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
        </t-form-item>
        <t-form-item label="执行状态" name="status">
          <t-select v-model="queryParams.status" placeholder="请选择执行状态" clearable style="width: 240px">
            <t-option v-for="dict in sys_common_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
        </t-form-item>
        <t-form-item label="执行时间" style="width: 308px">
          <t-date-range-picker v-model="dateRange" allow-input clearable separator="-" :placeholder="['开始日期', '结束日期']" />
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
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['monitor:job:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" @click="handleClean" v-hasPermi="['monitor:job:remove']">
            <template #icon><t-icon name="delete" /></template>清空
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['monitor:job:export']">
            <template #icon><t-icon name="download" /></template>导出
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleClose">
            <template #icon><t-icon name="close" /></template>关闭
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="jobLogList"
        :columns="columns.filter(col => col.visible !== false)"
        :row-key="rowKey"
        :loading="loading"
        :selected-row-keys="ids"
        @select-change="handleSelectionChange"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #jobGroup="{ row }">
          <dict-tag :options="sys_job_group" :value="row.jobGroup" />
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_common_status" :value="row.status" />
        </template>
        <template #operation="{ row }">
          <t-button variant="text" theme="primary" @click="handleView(row)" v-hasPermi="['monitor:job:query']">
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

    <!-- 调度日志详细 -->
    <t-dialog header="调度日志详细" v-model:visible="open" width="700px" :footer="false">
      <t-form :data="form" label-width="100px">
        <t-row>
          <t-col :span="6">
            <t-form-item label="日志序号：">{{ form.jobLogId }}</t-form-item>
            <t-form-item label="任务名称：">{{ form.jobName }}</t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="任务分组：">{{ form.jobGroup }}</t-form-item>
            <t-form-item label="执行时间：">{{ form.createTime }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="调用方法：">{{ form.invokeTarget }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="日志信息：">{{ form.jobMessage }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="执行状态：">
              <div v-if="form.status == 0">正常</div>
              <div v-else-if="form.status == 1">失败</div>
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="异常信息：" v-if="form.status == 1">{{ form.exceptionInfo }}</t-form-item>
          </t-col>
        </t-row>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="default" @click="open = false">关 闭</t-button>
        </div>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup name="JobLog">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import { useRoute } from 'vue-router';
import { getJob } from "@/api/monitor/job"
import { listJobLog, delJobLog, cleanJobLog } from "@/api/monitor/jobLog"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const { sys_common_status, sys_job_group } = proxy.useDict("sys_common_status", "sys_job_group")

const jobLogList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const multiple = ref(true)
const total = ref(0)
const dateRange = ref([])
const route = useRoute()
const rowKey = "jobLogId"
const refreshTable = ref(true)

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'jobLogId', title: '日志编号', align: 'center', width: 80 },
  { colKey: 'jobName', title: '任务名称', align: 'center', ellipsis: true },
  { colKey: 'jobGroup', title: '任务组名', align: 'center', cell: 'jobGroup', ellipsis: true },
  { colKey: 'invokeTarget', title: '调用目标字符串', align: 'center', ellipsis: true },
  { colKey: 'jobMessage', title: '日志信息', align: 'center', ellipsis: true },
  { colKey: 'status', title: '执行状态', align: 'center', cell: 'status' },
  { colKey: 'createTime', title: '执行时间', align: 'center', width: 180 },
  { colKey: 'operation', title: '操作', align: 'center', cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    dictName: undefined,
    dictType: undefined,
    status: undefined
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询调度日志列表 */
function getList() {
  loading.value = true
  listJobLog(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
    jobLogList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

// 返回按钮
function handleClose() {
  const obj = { path: "/monitor/job" }
  proxy.$tab.closeOpenPage(obj)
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
  handleQuery()
}

// 多选框选中数据
function handleSelectionChange(selection) {
  ids.value = selection
  multiple.value = !selection.length
}

/** 详细按钮操作 */
function handleView(row) {
  open.value = true
  form.value = row
}

/** 删除按钮操作 */
function handleDelete(row) {
  const jobLogIds = ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除调度日志编号为"' + jobLogIds + '"的数据项?',
    onConfirm: () => {
      delJobLog(jobLogIds).then(() => {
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
    body: "是否确认清空所有调度日志数据项?",
    onConfirm: () => {
      cleanJobLog().then(() => {
        getList()
        MessagePlugin.success("清空成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("monitor/jobLog/export", {
    ...queryParams.value,
  }, `job_log_${new Date().getTime()}.xlsx`)
}

(() => {
  const jobId = route.params && route.params.jobId
  if (jobId !== undefined && jobId != 0) {
    getJob(jobId).then(response => {
      queryParams.value.jobName = response.data.jobName
      queryParams.value.jobGroup = response.data.jobGroup
      getList()
    })
  } else {
    getList()
  }
})()
</script>
