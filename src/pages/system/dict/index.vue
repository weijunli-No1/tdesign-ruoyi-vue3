<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="字典名称" name="dictName">
          <t-input v-model="queryParams.dictName" placeholder="请输入字典名称" clearable style="width: 240px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="字典类型" name="dictType">
          <t-input v-model="queryParams.dictType" placeholder="请输入字典类型" clearable style="width: 240px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="queryParams.status" placeholder="字典状态" clearable style="width: 240px">
            <t-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
          </t-select>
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
          <t-button theme="primary" @click="handleQuery">搜索</t-button>
          <t-button theme="default" @click="resetQuery">重置</t-button>
        </t-form-item>
      </t-form>
    </t-card>

    <t-card :bordered="false" class="table-card-container" style="margin-top: 16px;">
      <t-row :gutter="10" class="mb8" style="margin-bottom: 16px;">
        <t-col :span="1.5">
          <t-button theme="primary" variant="outline" @click="handleAdd" v-hasPermi="['system:dict:add']">
            <template #icon><t-icon name="add" /></template>新增
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="success" variant="outline" :disabled="single" @click="handleUpdate" v-hasPermi="['system:dict:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['system:dict:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['system:dict:export']">
            <template #icon><t-icon name="download" /></template>导出
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" @click="handleRefreshCache" v-hasPermi="['system:dict:remove']">
            <template #icon><t-icon name="refresh" /></template>刷新缓存
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="typeList"
        :columns="columns.filter(col => col.visible !== false)"
        :row-key="rowKey"
        :loading="loading"
        :selected-row-keys="ids"
        @select-change="handleSelectionChange"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #dictType="{ row }">
          <router-link :to="'/system/dict-data/index/' + row.dictId" class="link-type">
            <span>{{ row.dictType }}</span>
          </router-link>
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          <span>{{ parseTime(row.createTime) }}</span>
        </template>
        <template #operation="{ row }">
          <t-button variant="text" theme="primary" @click="handleUpdate(row)" v-hasPermi="['system:dict:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
          <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['system:dict:remove']">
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

    <!-- 添加或修改参数配置对话框 -->
    <t-dialog :header="title" v-model:visible="open" width="600px" :footer="false">
      <t-form :data="form" :rules="rules" ref="dictRef" label-width="80px" @submit="submitForm">
        <t-form-item label="字典名称" name="dictName">
          <t-input v-model="form.dictName" placeholder="请输入字典名称" />
        </t-form-item>
        <t-form-item label="字典类型" name="dictType">
          <t-input v-model="form.dictType" placeholder="请输入字典类型" />
        </t-form-item>
        <t-form-item label="状态" name="status">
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

<script setup name="Dict">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import useDictStore from '@/store/modules/dict'
import { listType, getType, delType, addType, updateType, refreshCache } from "@/api/system/dict/type"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const { sys_normal_disable } = proxy.useDict("sys_normal_disable")

const typeList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const dateRange = ref([])
const rowKey = "dictId"
const refreshTable = ref(true)

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'dictId', title: '字典编号', align: 'center' },
  { colKey: 'dictName', title: '字典名称', align: 'center', ellipsis: true },
  { colKey: 'dictType', title: '字典类型', align: 'center', ellipsis: true, cell: 'dictType' },
  { colKey: 'status', title: '状态', align: 'center', cell: 'status' },
  { colKey: 'remark', title: '备注', align: 'center', ellipsis: true },
  { colKey: 'createTime', title: '创建时间', align: 'center', width: 180, cell: 'createTime' },
  { colKey: 'operation', title: '操作', align: 'center', width: 160, cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    dictName: undefined,
    dictType: undefined,
    status: undefined
  },
  rules: {
    dictName: [{ required: true, message: "字典名称不能为空", trigger: "blur" }],
    dictType: [{ required: true, message: "字典类型不能为空", trigger: "blur" }]
  },
})

const { queryParams, form, rules } = toRefs(data)

/** 查询字典类型列表 */
function getList() {
  loading.value = true
  listType(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
    typeList.value = response.rows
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
    dictId: undefined,
    dictName: undefined,
    dictType: undefined,
    status: "0",
    remark: undefined
  }
  proxy.resetForm("dictRef")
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

/** 新增按钮操作 */
function handleAdd() {
  reset()
  open.value = true
  title.value = "添加字典类型"
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  ids.value = selection
  single.value = selection.length != 1
  multiple.value = !selection.length
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset()
  const dictId = row.dictId || ids.value[0]
  getType(dictId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改字典类型"
  })
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.dictId != undefined) {
      updateType(form.value).then(response => {
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      addType(form.value).then(response => {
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
  const dictIds = row.dictId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除字典编号为"' + dictIds + '"的数据项？',
    onConfirm: () => {
      delType(dictIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("system/dict/type/export", {
    ...queryParams.value
  }, `dict_${new Date().getTime()}.xlsx`)
}

/** 刷新缓存按钮操作 */
function handleRefreshCache() {
  refreshCache().then(() => {
    MessagePlugin.success("刷新成功")
    useDictStore().cleanDict()
  })
}

getList()
</script>
