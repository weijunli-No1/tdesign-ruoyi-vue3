<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="字典名称" name="dictType">
          <t-select v-model="queryParams.dictType" style="width: 200px">
            <t-option v-for="item in typeOptions" :key="item.dictId" :label="item.dictName" :value="item.dictType" />
          </t-select>
        </t-form-item>
        <t-form-item label="字典标签" name="dictLabel">
          <t-input v-model="queryParams.dictLabel" placeholder="请输入字典标签" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="queryParams.status" placeholder="数据状态" clearable style="width: 200px">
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
          <t-button theme="warning" variant="outline" @click="handleClose">
            <template #icon><t-icon name="close" /></template>关闭
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        v-if="refreshTable"
        :data="dataList"
        :columns="columns.filter(col => col.visible !== false)"
        :row-key="rowKey"
        :loading="loading"
        :selected-row-keys="ids"
        @select-change="handleSelectionChange"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #dictLabel="{ row }">
          <span v-if="(row.listClass == '' || row.listClass == 'default') && (row.cssClass == '' || row.cssClass == null)">{{ row.dictLabel }}</span>
          <t-tag v-else :theme="row.listClass == 'primary' ? 'primary' : (row.listClass == 'success' ? 'success' : (row.listClass == 'info' ? 'default' : (row.listClass == 'warning' ? 'warning' : (row.listClass == 'danger' ? 'danger' : 'default'))))" :class="row.cssClass">{{ row.dictLabel }}</t-tag>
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
      <t-form :data="form" :rules="rules" ref="dataRef" label-width="80px" @submit="submitForm">
        <t-form-item label="字典类型">
          <t-input v-model="form.dictType" :disabled="true" />
        </t-form-item>
        <t-form-item label="数据标签" name="dictLabel">
          <t-input v-model="form.dictLabel" placeholder="请输入数据标签" />
        </t-form-item>
        <t-form-item label="数据键值" name="dictValue">
          <t-input v-model="form.dictValue" placeholder="请输入数据键值" />
        </t-form-item>
        <t-form-item label="样式属性" name="cssClass">
          <t-input v-model="form.cssClass" placeholder="请输入样式属性" />
        </t-form-item>
        <t-form-item label="显示排序" name="dictSort">
          <t-input-number v-model="form.dictSort" :min="0" />
        </t-form-item>
        <t-form-item label="回显样式" name="listClass">
          <t-select v-model="form.listClass">
            <t-option v-for="item in listClassOptions" :key="item.value" :label="item.label + '(' + item.value + ')'" :value="item.value" />
          </t-select>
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

<script setup name="Data">
import { ref, reactive, toRefs, getCurrentInstance } from 'vue';
import { useRoute } from 'vue-router';
import useDictStore from '@/store/modules/dict'
import { optionselect as getDictOptionselect, getType } from "@/api/system/dict/type"
import { listData, getData, delData, addData, updateData } from "@/api/system/dict/data"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const { sys_normal_disable } = proxy.useDict("sys_normal_disable")

const dataList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const defaultDictType = ref("")
const typeOptions = ref([])
const route = useRoute()
const rowKey = "dictCode"
const refreshTable = ref(true)

// 数据标签回显样式
const listClassOptions = ref([
  { value: "default", label: "默认" }, 
  { value: "primary", label: "主要" }, 
  { value: "success", label: "成功" },
  { value: "info", label: "信息" },
  { value: "warning", label: "警告" },
  { value: "danger", label: "危险" }
])

const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center' },
  { colKey: 'dictCode', title: '字典编码', align: 'center' },
  { colKey: 'dictLabel', title: '字典标签', align: 'center', cell: 'dictLabel' },
  { colKey: 'dictValue', title: '字典键值', align: 'center' },
  { colKey: 'dictSort', title: '字典排序', align: 'center' },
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
    dictType: undefined,
    dictLabel: undefined,
    status: undefined
  },
  rules: {
    dictLabel: [{ required: true, message: "数据标签不能为空", trigger: "blur" }],
    dictValue: [{ required: true, message: "数据键值不能为空", trigger: "blur" }],
    dictSort: [{ required: true, message: "数据顺序不能为空", trigger: "blur" }]
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询字典类型详细 */
function getTypes(dictId) {
  getType(dictId).then(response => {
    queryParams.value.dictType = response.data.dictType
    defaultDictType.value = response.data.dictType
    getList()
  })
}

/** 查询字典类型列表 */
function getTypeList() {
  getDictOptionselect().then(response => {
    typeOptions.value = response.data
  })
}

/** 查询字典数据列表 */
function getList() {
  loading.value = true
  listData(queryParams.value).then(response => {
    dataList.value = response.rows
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
    dictCode: undefined,
    dictLabel: undefined,
    dictValue: undefined,
    cssClass: undefined,
    listClass: "default",
    dictSort: 0,
    status: "0",
    remark: undefined
  }
  proxy.resetForm("dataRef")
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

/** 返回按钮操作 */
function handleClose() {
  const obj = { path: "/system/dict" }
  proxy.$tab.closeOpenPage(obj)
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef")
  queryParams.value.dictType = defaultDictType.value
  handleQuery()
}

/** 新增按钮操作 */
function handleAdd() {
  reset()
  open.value = true
  title.value = "添加字典数据"
  form.value.dictType = queryParams.value.dictType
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
  const dictCode = row.dictCode || ids.value[0]
  getData(dictCode).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改字典数据"
  })
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.dictCode != undefined) {
      updateData(form.value).then(response => {
        useDictStore().removeDict(queryParams.value.dictType)
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      addData(form.value).then(response => {
        useDictStore().removeDict(queryParams.value.dictType)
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
  const dictCodes = row.dictCode || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除字典编码为"' + dictCodes + '"的数据项？',
    onConfirm: () => {
      delData(dictCodes).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        useDictStore().removeDict(queryParams.value.dictType)
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("system/dict/data/export", {
    ...queryParams.value
  }, `dict_data_${new Date().getTime()}.xlsx`)
}

getTypes(route.params && route.params.dictId)
getTypeList()
</script>
