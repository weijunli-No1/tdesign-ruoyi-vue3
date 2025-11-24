<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="任务名称" name="jobName">
          <t-input v-model="queryParams.jobName" placeholder="请输入任务名称" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="任务组名" name="jobGroup">
          <t-select v-model="queryParams.jobGroup" placeholder="请选择任务组名" clearable style="width: 200px">
            <t-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
        </t-form-item>
        <t-form-item label="任务状态" name="status">
          <t-select v-model="queryParams.status" placeholder="请选择任务状态" clearable style="width: 200px">
            <t-option v-for="dict in sys_job_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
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
          <t-button theme="primary" variant="outline" @click="handleAdd" v-hasPermi="['monitor:job:add']">
            <template #icon><t-icon name="add" /></template>新增
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="success" variant="outline" :disabled="single" @click="handleUpdate" v-hasPermi="['monitor:job:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['monitor:job:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['monitor:job:export']">
            <template #icon><t-icon name="download" /></template>导出
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="default" variant="outline" @click="handleJobLog" v-hasPermi="['monitor:job:query']">
            <template #icon><t-icon name="file-flow" /></template>日志
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="jobList"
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
          <t-switch v-model="row.status" :customValue="['0', '1']" @change="handleStatusChange(row)" />
        </template>
        <template #operation="{ row }">
          <t-tooltip content="修改" placement="top">
            <t-button variant="text" theme="primary" @click="handleUpdate(row)" v-hasPermi="['monitor:job:edit']">
              <template #icon><t-icon name="edit" /></template>
            </t-button>
          </t-tooltip>
          <t-tooltip content="删除" placement="top">
            <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['monitor:job:remove']">
              <template #icon><t-icon name="delete" /></template>
            </t-button>
          </t-tooltip>
          <t-tooltip content="执行一次" placement="top">
            <t-button variant="text" theme="primary" @click="handleRun(row)" v-hasPermi="['monitor:job:changeStatus']">
              <template #icon><t-icon name="play-circle" /></template>
            </t-button>
          </t-tooltip>
          <t-tooltip content="任务详细" placement="top">
            <t-button variant="text" theme="primary" @click="handleView(row)" v-hasPermi="['monitor:job:query']">
              <template #icon><t-icon name="browse" /></template>
            </t-button>
          </t-tooltip>
          <t-tooltip content="调度日志" placement="top">
            <t-button variant="text" theme="primary" @click="handleJobLog(row)" v-hasPermi="['monitor:job:query']">
              <template #icon><t-icon name="file-flow" /></template>
            </t-button>
          </t-tooltip>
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

    <!-- 添加或修改定时任务对话框 -->
    <t-dialog :header="title" v-model:visible="open" width="800px" :footer="false">
      <t-form :data="form" :rules="rules" ref="jobRef" label-width="100px" @submit="submitForm">
        <t-row :gutter="20">
          <t-col :span="6">
            <t-form-item label="任务名称" name="jobName">
              <t-input v-model="form.jobName" placeholder="请输入任务名称" />
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="任务分组" name="jobGroup">
              <t-select v-model="form.jobGroup" placeholder="请选择">
                <t-option v-for="dict in sys_job_group" :key="dict.value" :label="dict.label" :value="dict.value" />
              </t-select>
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item name="invokeTarget">
              <template #label>
                <span>
                  调用方法
                  <t-tooltip placement="top">
                    <template #content>
                      <div>
                        Bean调用示例：ryTask.ryParams('ry')
                        <br />Class类调用示例：com.ruoyi.quartz.task.RyTask.ryParams('ry')
                        <br />参数说明：支持字符串，布尔类型，长整型，浮点型，整型
                      </div>
                    </template>
                    <t-icon name="help-circle" />
                  </t-tooltip>
                </span>
              </template>
              <t-input v-model="form.invokeTarget" placeholder="请输入调用目标字符串" />
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="cron表达式" name="cronExpression">
              <t-input v-model="form.cronExpression" placeholder="请输入cron执行表达式">
                <template #suffix>
                  <t-button theme="primary" variant="text" @click="handleShowCron">
                    生成表达式
                    <t-icon name="time" />
                  </t-button>
                </template>
              </t-input>
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.jobId !== undefined">
            <t-form-item label="状态" name="status">
              <t-radio-group v-model="form.status">
                <t-radio v-for="dict in sys_job_status" :key="dict.value" :value="dict.value">{{ dict.label }}</t-radio>
              </t-radio-group>
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="执行策略" name="misfirePolicy">
              <t-radio-group v-model="form.misfirePolicy" variant="default-filled">
                <t-radio-button value="1">立即执行</t-radio-button>
                <t-radio-button value="2">执行一次</t-radio-button>
                <t-radio-button value="3">放弃执行</t-radio-button>
              </t-radio-group>
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="是否并发" name="concurrent">
              <t-radio-group v-model="form.concurrent" variant="default-filled">
                <t-radio-button value="0">允许</t-radio-button>
                <t-radio-button value="1">禁止</t-radio-button>
              </t-radio-group>
            </t-form-item>
          </t-col>
        </t-row>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="primary" type="submit">确 定</t-button>
          <t-button theme="default" @click="cancel">取 消</t-button>
        </div>
      </t-form>
    </t-dialog>

    <t-dialog header="Cron表达式生成器" v-model:visible="openCron" width="700px" :footer="false" destroy-on-close>
      <crontab ref="crontabRef" @hide="openCron=false" @fill="crontabFill" :expression="expression"></crontab>
    </t-dialog>

    <!-- 任务日志详细 -->
    <t-dialog header="任务详细" v-model:visible="openView" width="700px" :footer="false">
      <t-form :data="form" label-width="120px">
        <t-row>
          <t-col :span="6">
            <t-form-item label="任务编号：">{{ form.jobId }}</t-form-item>
            <t-form-item label="任务名称：">{{ form.jobName }}</t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="任务分组：">{{ jobGroupFormat(form) }}</t-form-item>
            <t-form-item label="创建时间：">{{ form.createTime }}</t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="cron表达式：">{{ form.cronExpression }}</t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="下次执行时间：">{{ parseTime(form.nextValidTime) }}</t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="调用目标方法：">{{ form.invokeTarget }}</t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="任务状态：">
              <div v-if="form.status == 0">正常</div>
              <div v-else-if="form.status == 1">暂停</div>
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="是否并发：">
              <div v-if="form.concurrent == 0">允许</div>
              <div v-else-if="form.concurrent == 1">禁止</div>
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="执行策略：">
              <div v-if="form.misfirePolicy == 0">默认策略</div>
              <div v-else-if="form.misfirePolicy == 1">立即执行</div>
              <div v-else-if="form.misfirePolicy == 2">执行一次</div>
              <div v-else-if="form.misfirePolicy == 3">放弃执行</div>
            </t-form-item>
          </t-col>
        </t-row>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="default" @click="openView = false">关 闭</t-button>
        </div>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup name="Job">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import { useRouter } from 'vue-router';
import Crontab from '@/components/Crontab'
import { listJob, getJob, delJob, addJob, updateJob, runJob, changeJobStatus } from "@/api/monitor/job"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const router = useRouter()
const { proxy } = getCurrentInstance()
const { sys_job_group, sys_job_status } = proxy.useDict("sys_job_group", "sys_job_status")

const jobList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const openView = ref(false)
const openCron = ref(false)
const expression = ref("")
const rowKey = "jobId"
const refreshTable = ref(true)

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'jobId', title: '任务编号', align: 'center', width: 100 },
  { colKey: 'jobName', title: '任务名称', align: 'center', ellipsis: true },
  { colKey: 'jobGroup', title: '任务组名', align: 'center', cell: 'jobGroup' },
  { colKey: 'invokeTarget', title: '调用目标字符串', align: 'center', ellipsis: true },
  { colKey: 'cronExpression', title: 'cron执行表达式', align: 'center', ellipsis: true },
  { colKey: 'status', title: '状态', align: 'center', cell: 'status' },
  { colKey: 'operation', title: '操作', align: 'center', width: 200, cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    jobName: undefined,
    jobGroup: undefined,
    status: undefined
  },
  rules: {
    jobName: [{ required: true, message: "任务名称不能为空", trigger: "blur" }],
    invokeTarget: [{ required: true, message: "调用目标字符串不能为空", trigger: "blur" }],
    cronExpression: [{ required: true, message: "cron执行表达式不能为空", trigger: "change" }]
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询定时任务列表 */
function getList() {
  loading.value = true
  listJob(queryParams.value).then(response => {
    jobList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 任务组名字典翻译 */
function jobGroupFormat(row, column) {
  return proxy.selectDictLabel(sys_job_group.value, row.jobGroup)
}

/** 取消按钮 */
function cancel() {
  open.value = false
  reset()
}

/** 表单重置 */
function reset() {
  form.value = {
    jobId: undefined,
    jobName: undefined,
    jobGroup: undefined,
    invokeTarget: undefined,
    cronExpression: undefined,
    misfirePolicy: 1,
    concurrent: 1,
    status: "0"
  }
  proxy.resetForm("jobRef")
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

// 多选框选中数据
function handleSelectionChange(selection) {
  ids.value = selection
  single.value = selection.length != 1
  multiple.value = !selection.length
}

// 任务状态修改
function handleStatusChange(row) {
  let text = row.status === "0" ? "启用" : "停用"
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '确认要"' + text + '""' + row.jobName + '"任务吗?',
    onConfirm: () => {
      changeJobStatus(row.jobId, row.status).then(() => {
        MessagePlugin.success(text + "成功")
        confirmDia.hide()
      }).catch(() => {
        row.status = row.status === "0" ? "1" : "0"
      })
    },
    onCancel: () => {
      row.status = row.status === "0" ? "1" : "0"
    }
  })
}

/* 立即执行一次 */
function handleRun(row) {
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '确认要立即执行一次"' + row.jobName + '"任务吗?',
    onConfirm: () => {
      runJob(row.jobId, row.jobGroup).then(() => {
        MessagePlugin.success("执行成功")
        confirmDia.hide()
      })
    }
  })
}

/** 任务详细信息 */
function handleView(row) {
  getJob(row.jobId).then(response => {
    form.value = response.data
    openView.value = true
  })
}

/** cron表达式按钮操作 */
function handleShowCron() {
  expression.value = form.value.cronExpression
  openCron.value = true
}

/** 确定后回传值 */
function crontabFill(value) {
  form.value.cronExpression = value
}

/** 任务日志列表查询 */
function handleJobLog(row) {
  const jobId = row.jobId || 0
  router.push('/monitor/job-log/index/' + jobId)
}

/** 新增按钮操作 */
function handleAdd() {
  reset()
  open.value = true
  title.value = "添加任务"
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset()
  const jobId = row.jobId || ids.value[0]
  getJob(jobId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改任务"
  })
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.jobId != undefined) {
      updateJob(form.value).then(response => {
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      addJob(form.value).then(response => {
        MessagePlugin.success("新增成功")
        open.value = false
        getList()
      })
    }
  } else {
    MessagePlugin.warning(firstError);
  }
}

/** 删除按钮操作 */
function handleDelete(row) {
  const jobIds = row.jobId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除定时任务编号为"' + jobIds + '"的数据项?',
    onConfirm: () => {
      delJob(jobIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("monitor/job/export", {
    ...queryParams.value,
  }, `job_${new Date().getTime()}.xlsx`)
}

getList()
</script>
