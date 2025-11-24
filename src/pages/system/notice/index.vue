<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="公告标题" name="noticeTitle">
          <t-input v-model="queryParams.noticeTitle" placeholder="请输入公告标题" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="操作人员" name="createBy">
          <t-input v-model="queryParams.createBy" placeholder="请输入操作人员" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="类型" name="noticeType">
          <t-select v-model="queryParams.noticeType" placeholder="公告类型" clearable style="width: 200px">
            <t-option v-for="dict in sys_notice_type" :key="dict.value" :label="dict.label" :value="dict.value" />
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
          <t-button theme="primary" variant="outline" @click="handleAdd" v-hasPermi="['system:notice:add']">
            <template #icon><t-icon name="add" /></template>新增
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="success" variant="outline" :disabled="single" @click="handleUpdate" v-hasPermi="['system:notice:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['system:notice:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="noticeList"
        :columns="columns.filter(col => col.visible !== false)"
        :row-key="rowKey"
        :loading="loading"
        :selected-row-keys="ids"
        @select-change="handleSelectionChange"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #noticeType="{ row }">
          <dict-tag :options="sys_notice_type" :value="row.noticeType" />
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_notice_status" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          <span>{{ parseTime(row.createTime, '{y}-{m}-{d}') }}</span>
        </template>
        <template #operation="{ row }">
          <t-button variant="text" theme="primary" @click="handleUpdate(row)" v-hasPermi="['system:notice:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
          <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['system:notice:remove']">
            <template #icon><t-icon name="delete" /></template>删除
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

    <!-- 添加或修改公告对话框 -->
    <t-dialog :header="title" v-model:visible="open" width="780px" :footer="false">
      <t-form :data="form" :rules="rules" ref="noticeRef" label-width="80px" @submit="submitForm">
        <t-row>
          <t-col :span="6">
            <t-form-item label="公告标题" name="noticeTitle">
              <t-input v-model="form.noticeTitle" placeholder="请输入公告标题" />
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="公告类型" name="noticeType">
              <t-select v-model="form.noticeType" placeholder="请选择">
                <t-option v-for="dict in sys_notice_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </t-select>
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="状态" name="status">
              <t-radio-group v-model="form.status">
                <t-radio v-for="dict in sys_notice_status" :key="dict.value" :value="dict.value">{{ dict.label }}</t-radio>
              </t-radio-group>
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="内容" name="noticeContent">
              <!-- TODO: Replace with Rich Text Editor -->
              <t-textarea v-model="form.noticeContent" placeholder="请输入内容" :autosize="{ minRows: 5, maxRows: 10 }" />
            </t-form-item>
          </t-col>
        </t-row>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="primary" type="submit">确 定</t-button>
          <t-button theme="default" @click="cancel">取 消</t-button>
        </div>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup name="Notice">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import { listNotice, getNotice, delNotice, addNotice, updateNotice } from "@/api/system/notice"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const { sys_notice_status, sys_notice_type } = proxy.useDict("sys_notice_status", "sys_notice_type")

const noticeList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const rowKey = "noticeId"
const refreshTable = ref(true)

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'noticeId', title: '序号', align: 'center', width: 100 },
  { colKey: 'noticeTitle', title: '公告标题', align: 'center', ellipsis: true },
  { colKey: 'noticeType', title: '公告类型', align: 'center', width: 100, cell: 'noticeType' },
  { colKey: 'status', title: '状态', align: 'center', width: 100, cell: 'status' },
  { colKey: 'createBy', title: '创建者', align: 'center', width: 100 },
  { colKey: 'createTime', title: '创建时间', align: 'center', width: 100, cell: 'createTime' },
  { colKey: 'operation', title: '操作', align: 'center', cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    noticeTitle: undefined,
    createBy: undefined,
    status: undefined
  },
  rules: {
    noticeTitle: [{ required: true, message: "公告标题不能为空", trigger: "blur" }],
    noticeType: [{ required: true, message: "公告类型不能为空", trigger: "change" }]
  },
})

const { queryParams, form, rules } = toRefs(data)

/** 查询公告列表 */
function getList() {
  loading.value = true
  listNotice(queryParams.value).then(response => {
    noticeList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 取消按钮 */
function cancel() {
  open.value = false
  reset()
}

/** 表单重置 */
function reset() {
  form.value = {
    noticeId: undefined,
    noticeTitle: undefined,
    noticeType: undefined,
    noticeContent: undefined,
    status: "0"
  }
  proxy.resetForm("noticeRef")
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

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  ids.value = selection
  single.value = selection.length != 1
  multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
  reset()
  open.value = true
  title.value = "添加公告"
}

/**修改按钮操作 */
function handleUpdate(row) {
  reset()
  const noticeId = row.noticeId || ids.value[0]
  getNotice(noticeId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改公告"
  })
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.noticeId != undefined) {
      updateNotice(form.value).then(response => {
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      addNotice(form.value).then(response => {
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
  const noticeIds = row.noticeId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除公告编号为"' + noticeIds + '"的数据项？',
    onConfirm: () => {
      delNotice(noticeIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

getList()
</script>
