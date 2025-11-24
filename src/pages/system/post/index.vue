<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="岗位编码" name="postCode">
          <t-input v-model="queryParams.postCode" placeholder="请输入岗位编码" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="岗位名称" name="postName">
          <t-input v-model="queryParams.postName" placeholder="请输入岗位名称" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="queryParams.status" placeholder="岗位状态" clearable style="width: 200px">
            <t-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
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
          <t-button theme="primary" variant="outline" @click="handleAdd" v-hasPermi="['system:post:add']">
            <template #icon><t-icon name="add" /></template>新增
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="success" variant="outline" :disabled="single" @click="handleUpdate" v-hasPermi="['system:post:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['system:post:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['system:post:export']">
            <template #icon><t-icon name="download" /></template>导出
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="postList"
        :columns="columns.filter(col => col.visible !== false)"
        :row-key="rowKey"
        :loading="loading"
        :selected-row-keys="ids"
        @select-change="handleSelectionChange"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          <span>{{ parseTime(row.createTime) }}</span>
        </template>
        <template #operation="{ row }">
          <t-button variant="text" theme="primary" @click="handleUpdate(row)" v-hasPermi="['system:post:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
          <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['system:post:remove']">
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

    <!-- 添加或修改岗位对话框 -->
    <t-dialog :header="title" v-model:visible="open" width="600px" :footer="false">
      <t-form :data="form" :rules="rules" ref="postRef" label-width="80px" @submit="submitForm">
        <t-form-item label="岗位名称" name="postName">
          <t-input v-model="form.postName" placeholder="请输入岗位名称" />
        </t-form-item>
        <t-form-item label="岗位编码" name="postCode">
          <t-input v-model="form.postCode" placeholder="请输入编码名称" />
        </t-form-item>
        <t-form-item label="岗位顺序" name="postSort">
          <t-input-number v-model="form.postSort" :min="0" />
        </t-form-item>
        <t-form-item label="岗位状态" name="status">
          <t-radio-group v-model="form.status">
            <t-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</t-radio>
          </t-radio-group>
        </t-form-item>
        <t-form-item label="备注" name="remark">
          <t-textarea v-model="form.remark" placeholder="请输入内容" />
        </t-form-item>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="primary" type="submit">确 定</t-button>
          <t-button theme="default" @click="cancel">取 消</t-button>
        </div>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup name="Post">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import { listPost, addPost, delPost, getPost, updatePost } from "@/api/system/post"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const { sys_normal_disable } = proxy.useDict("sys_normal_disable")

const postList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const rowKey = "postId"
const refreshTable = ref(true)

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'postId', title: '岗位编号', align: 'center' },
  { colKey: 'postCode', title: '岗位编码', align: 'center' },
  { colKey: 'postName', title: '岗位名称', align: 'center' },
  { colKey: 'postSort', title: '岗位排序', align: 'center' },
  { colKey: 'status', title: '状态', align: 'center', cell: 'status' },
  { colKey: 'createTime', title: '创建时间', align: 'center', width: 180, cell: 'createTime' },
  { colKey: 'operation', title: '操作', align: 'center', width: 180, cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    postCode: undefined,
    postName: undefined,
    status: undefined
  },
  rules: {
    postName: [{ required: true, message: "岗位名称不能为空", trigger: "blur" }],
    postCode: [{ required: true, message: "岗位编码不能为空", trigger: "blur" }],
    postSort: [{ required: true, message: "岗位顺序不能为空", trigger: "blur" }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询岗位列表 */
function getList() {
  loading.value = true
  listPost(queryParams.value).then(response => {
    postList.value = response.rows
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
    postId: undefined,
    postCode: undefined,
    postName: undefined,
    postSort: 0,
    status: "0",
    remark: undefined
  }
  proxy.resetForm("postRef")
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
  title.value = "添加岗位"
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset()
  const postId = row.postId || ids.value[0]
  getPost(postId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改岗位"
  })
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.postId != undefined) {
      updatePost(form.value).then(response => {
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      addPost(form.value).then(response => {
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
  const postIds = row.postId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除岗位编号为"' + postIds + '"的数据项？',
    onConfirm: () => {
      delPost(postIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("system/post/export", {
    ...queryParams.value
  }, `post_${new Date().getTime()}.xlsx`)
}

getList()
</script>
