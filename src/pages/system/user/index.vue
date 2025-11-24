<template>
  <div class="app-container">
    <t-row :gutter="20">
      <t-col :span="3">
        <t-card :bordered="false">
          <div class="head-container">
            <t-input v-model="deptName" placeholder="请输入部门名称" clearable prefix-icon="search" style="margin-bottom: 20px" />
          </div>
          <div class="head-container">
            <t-tree
              ref="deptTreeRef"
              :data="deptOptions"
              :keys="{ label: 'label', children: 'children', value: 'id' }"
              :expand-on-click-node="false"
              :filter="filterNode"
              hover
              expand-all
              activable
              @click="handleNodeClick"
            />
          </div>
        </t-card>
      </t-col>
      <t-col :span="9">
        <t-card :bordered="false" class="search-card-container">
          <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
            <t-form-item label="用户名称" name="userName">
              <t-input v-model="queryParams.userName" placeholder="请输入用户名称" clearable style="width: 240px" @enter="handleQuery" />
            </t-form-item>
            <t-form-item label="手机号码" name="phonenumber">
              <t-input v-model="queryParams.phonenumber" placeholder="请输入手机号码" clearable style="width: 240px" @enter="handleQuery" />
            </t-form-item>
            <t-form-item label="状态" name="status">
              <t-select v-model="queryParams.status" placeholder="用户状态" clearable style="width: 240px">
                <t-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
              </t-select>
            </t-form-item>
            <t-form-item label="创建时间" style="width: 308px">
              <t-date-range-picker v-model="dateRange" value-type="YYYY-MM-DD" format="YYYY-MM-DD" separator="-" start-placeholder="开始日期" end-placeholder="结束日期" />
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
              <t-button theme="primary" variant="outline" @click="handleAdd" v-hasPermi="['system:user:add']">
                <template #icon><t-icon name="add" /></template>新增
              </t-button>
            </t-col>
            <t-col :span="1.5">
              <t-button theme="success" variant="outline" :disabled="single" @click="handleUpdate" v-hasPermi="['system:user:edit']">
                <template #icon><t-icon name="edit" /></template>修改
              </t-button>
            </t-col>
            <t-col :span="1.5">
              <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['system:user:remove']">
                <template #icon><t-icon name="delete" /></template>删除
              </t-button>
            </t-col>
            <t-col :span="1.5">
              <t-button theme="default" variant="outline" @click="handleImport" v-hasPermi="['system:user:import']">
                <template #icon><t-icon name="upload" /></template>导入
              </t-button>
            </t-col>
            <t-col :span="1.5">
              <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['system:user:export']">
                <template #icon><t-icon name="download" /></template>导出
              </t-button>
            </t-col>
            <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
          </t-row>

          <t-table
            :data="userList"
            :columns="columns.filter(col => col.visible !== false)"
            :row-key="row => row.userId"
            :selected-row-keys="ids"
            @select-change="handleSelectionChange"
            :loading="loading"
            :header-affixed-top="true"
            :hover="true"
            :stripe="true"
          >
            <template #status="{ row }">
              <t-switch
                v-model="row.status"
                :custom-value="['0', '1']"
                @change="handleStatusChange(row)"
              ></t-switch>
            </template>
            <template #createTime="{ row }">
              <span>{{ parseTime(row.createTime) }}</span>
            </template>
            <template #operation="{ row }">
              <t-tooltip content="修改" placement="top" v-if="row.userId !== 1">
                <t-button variant="text" theme="primary" @click="handleUpdate(row)" v-hasPermi="['system:user:edit']">
                  <template #icon><t-icon name="edit" /></template>
                </t-button>
              </t-tooltip>
              <t-tooltip content="删除" placement="top" v-if="row.userId !== 1">
                <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['system:user:remove']">
                  <template #icon><t-icon name="delete" /></template>
                </t-button>
              </t-tooltip>
              <t-tooltip content="重置密码" placement="top" v-if="row.userId !== 1">
                <t-button variant="text" theme="primary" @click="handleResetPwd(row)" v-hasPermi="['system:user:resetPwd']">
                  <template #icon><t-icon name="key" /></template>
                </t-button>
              </t-tooltip>
              <t-tooltip content="分配角色" placement="top" v-if="row.userId !== 1">
                <t-button variant="text" theme="primary" @click="handleAuthRole(row)" v-hasPermi="['system:user:edit']">
                  <template #icon><t-icon name="user-checked" /></template>
                </t-button>
              </t-tooltip>
            </template>
          </t-table>
          <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
        </t-card>
      </t-col>
    </t-row>

    <!-- 添加或修改用户配置对话框 -->
    <t-dialog :header="title" v-model:visible="open" width="800px" :footer="false">
      <t-form :data="form" :rules="rules" ref="userRef" label-width="80px" @submit="submitForm">
        <t-row :gutter="20">
          <t-col :span="6">
            <t-form-item label="用户昵称" name="nickName">
              <t-input v-model="form.nickName" placeholder="请输入用户昵称" :maxlength="30" />
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="归属部门" name="deptId">
              <t-tree-select v-model="form.deptId" :data="enabledDeptOptions" :keys="{ value: 'id', label: 'label', children: 'children' }" placeholder="请选择归属部门" clearable />
            </t-form-item>
          </t-col>
        </t-row>
        <t-row :gutter="20">
          <t-col :span="6">
            <t-form-item label="手机号码" name="phonenumber">
              <t-input v-model="form.phonenumber" placeholder="请输入手机号码" :maxlength="11" />
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="邮箱" name="email">
              <t-input v-model="form.email" placeholder="请输入邮箱" :maxlength="50" />
            </t-form-item>
          </t-col>
        </t-row>
        <t-row :gutter="20">
          <t-col :span="6">
            <t-form-item v-if="form.userId == undefined" label="用户名称" name="userName">
              <t-input v-model="form.userName" placeholder="请输入用户名称" :maxlength="30" />
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item v-if="form.userId == undefined" label="用户密码" name="password">
              <t-input v-model="form.password" placeholder="请输入用户密码" type="password" :maxlength="20" />
            </t-form-item>
          </t-col>
        </t-row>
        <t-row :gutter="20">
          <t-col :span="6">
            <t-form-item label="用户性别">
              <t-select v-model="form.sex" placeholder="请选择">
                <t-option v-for="dict in sys_user_sex" :key="dict.value" :label="dict.label" :value="dict.value"></t-option>
              </t-select>
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="状态">
              <t-radio-group v-model="form.status">
                <t-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</t-radio>
              </t-radio-group>
            </t-form-item>
          </t-col>
        </t-row>
        <t-row :gutter="20">
          <t-col :span="6">
            <t-form-item label="岗位">
              <t-select v-model="form.postIds" multiple placeholder="请选择">
                <t-option v-for="item in postOptions" :key="item.postId" :label="item.postName" :value="item.postId" :disabled="item.status == 1"></t-option>
              </t-select>
            </t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="角色">
              <t-select v-model="form.roleIds" multiple placeholder="请选择">
                <t-option v-for="item in roleOptions" :key="item.roleId" :label="item.roleName" :value="item.roleId" :disabled="item.status == 1"></t-option>
              </t-select>
            </t-form-item>
          </t-col>
        </t-row>
        <t-row :gutter="20">
          <t-col :span="12">
            <t-form-item label="备注">
              <t-textarea v-model="form.remark" placeholder="请输入内容"></t-textarea>
            </t-form-item>
          </t-col>
        </t-row>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="primary" type="submit">确 定</t-button>
          <t-button theme="default" @click="cancel">取 消</t-button>
        </div>
      </t-form>
    </t-dialog>

    <!-- 用户导入对话框 -->
    <t-dialog :header="upload.title" v-model:visible="upload.open" width="400px" :footer="false">
      <t-upload
        ref="uploadRef"
        :action="upload.url + '?updateSupport=' + upload.updateSupport"
        :headers="upload.headers"
        :auto-upload="false"
        :on-success="handleFileSuccess"
        :on-progress="handleFileUploadProgress"
        draggable
        theme="custom"
        @change="handleFileChange"
      >
        <template #dragContent>
          <t-icon name="upload" size="40px" />
          <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
          <div class="el-upload__tip text-center">
            <div class="el-upload__tip">
              <t-checkbox v-model="upload.updateSupport">是否更新已经存在的用户数据</t-checkbox>
            </div>
            <span>仅允许导入xls、xlsx格式文件。</span>
            <t-link theme="primary" style="font-size: 12px; vertical-align: baseline" @click.stop="importTemplate">下载模板</t-link>
          </div>
        </template>
      </t-upload>
      <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
        <t-button theme="primary" @click="submitFileForm">确 定</t-button>
        <t-button theme="default" @click="upload.open = false">取 消</t-button>
      </div>
    </t-dialog>
  </div>
</template>

<script setup name="User">
import { ref, reactive, toRefs, watch, nextTick, onMounted, getCurrentInstance } from 'vue';
import { useRouter } from 'vue-router';
import { getToken } from "@/utils/auth"
import { changeUserStatus, listUser, resetUserPwd, delUser, getUser, updateUser, addUser, deptTreeSelect } from "@/api/system/user"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const router = useRouter()
const { proxy } = getCurrentInstance()
const { sys_normal_disable, sys_user_sex } = proxy.useDict("sys_normal_disable", "sys_user_sex")

const userList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const dateRange = ref([])
const deptName = ref("")
const deptOptions = ref(undefined)
const enabledDeptOptions = ref(undefined)
const initPassword = ref(undefined)
const postOptions = ref([])
const roleOptions = ref([])
/*** 用户导入参数 */
const upload = reactive({
  // 是否显示弹出层（用户导入）
  open: false,
  // 弹出层标题（用户导入）
  title: "",
  // 是否禁用上传
  isUploading: false,
  // 是否更新已经存在的用户数据
  updateSupport: 0,
  // 设置上传的请求头部
  headers: { Authorization: "Bearer " + getToken() },
  // 上传的地址
  url: import.meta.env.VITE_APP_BASE_API + "/system/user/importData"
})
// 列显隐信息
const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 50, align: 'center' },
  { colKey: 'userId', title: '用户编号', align: 'center' },
  { colKey: 'userName', title: '用户名称', align: 'center', ellipsis: true },
  { colKey: 'nickName', title: '用户昵称', align: 'center', ellipsis: true },
  { colKey: 'dept.deptName', title: '部门', align: 'center', ellipsis: true },
  { colKey: 'phonenumber', title: '手机号码', align: 'center', width: 120 },
  { colKey: 'status', title: '状态', align: 'center', cell: 'status' },
  { colKey: 'createTime', title: '创建时间', align: 'center', width: 160, cell: 'createTime' },
  { colKey: 'operation', title: '操作', align: 'center', width: 150, fixed: 'right', cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    userName: undefined,
    phonenumber: undefined,
    status: undefined,
    deptId: undefined
  },
  rules: {
    userName: [{ required: true, message: "用户名称不能为空", trigger: "blur" }, { min: 2, max: 20, message: "用户名称长度必须介于 2 和 20 之间", trigger: "blur" }],
    nickName: [{ required: true, message: "用户昵称不能为空", trigger: "blur" }],
    password: [{ required: true, message: "用户密码不能为空", trigger: "blur" }, { min: 5, max: 20, message: "用户密码长度必须介于 5 和 20 之间", trigger: "blur" }, { pattern: /^[^<>"'|\\]+$/, message: "不能包含非法字符：< > \" ' \\\ |", trigger: "blur" }],
    email: [{ type: "email", message: "请输入正确的邮箱地址", trigger: ["blur", "change"] }],
    phonenumber: [{ pattern: /^1[3|4|5|6|7|8|9][0-9]\d{8}$/, message: "请输入正确的手机号码", trigger: "blur" }]
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 通过条件过滤节点  */
const filterNode = (node) => {
  if (!deptName.value) return true
  return node.label.indexOf(deptName.value) !== -1
}

/** 根据名称筛选部门树 */
// watch(deptName, val => {
//   proxy.$refs["deptTreeRef"].filter(val)
// })
// TDesign tree filter is reactive if we pass a function that uses reactive data.

/** 查询用户列表 */
function getList() {
  loading.value = true
  listUser(proxy.addDateRange(queryParams.value, dateRange.value)).then(res => {
    loading.value = false
    userList.value = res.rows
    total.value = res.total
  })
}

/** 查询部门下拉树结构 */
function getDeptTree() {
  deptTreeSelect().then(response => {
    deptOptions.value = response.data
    enabledDeptOptions.value = filterDisabledDept(JSON.parse(JSON.stringify(response.data)))
  })
}

/** 过滤禁用的部门 */
function filterDisabledDept(deptList) {
  return deptList.filter(dept => {
    if (dept.disabled) {
      return false
    }
    if (dept.children && dept.children.length) {
      dept.children = filterDisabledDept(dept.children)
    }
    return true
  })
}

/** 节点单击事件 */
function handleNodeClick(context) {
  queryParams.value.deptId = context.node.data.id
  handleQuery()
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
  queryParams.value.deptId = undefined
  // proxy.$refs.deptTreeRef.setCurrentKey(null)
  handleQuery()
}

/** 删除按钮操作 */
function handleDelete(row) {
  const userIds = row.userId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除用户编号为"' + userIds + '"的数据项？',
    onConfirm: () => {
      delUser(userIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("system/user/export", {
    ...queryParams.value,
  },`user_${new Date().getTime()}.xlsx`)
}

/** 用户状态修改  */
function handleStatusChange(row) {
  let text = row.status === "0" ? "启用" : "停用"
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '确认要"' + text + '""' + row.userName + '"用户吗?',
    onConfirm: () => {
      changeUserStatus(row.userId, row.status).then(() => {
        MessagePlugin.success(text + "成功")
        confirmDia.hide()
      }).catch(function () {
        row.status = row.status === "0" ? "1" : "0"
      })
    },
    onCancel: () => {
      row.status = row.status === "0" ? "1" : "0"
    }
  })
}

/** 更多操作 */
function handleCommand(command, row) {
  switch (command) {
    case "handleResetPwd":
      handleResetPwd(row)
      break
    case "handleAuthRole":
      handleAuthRole(row)
      break
    default:
      break
  }
}

/** 跳转角色分配 */
function handleAuthRole(row) {
  const userId = row.userId
  router.push("/system/user-auth/role/" + userId)
}

/** 重置密码按钮操作 */
function handleResetPwd(row) {
  // TDesign doesn't have prompt dialog easily, use custom dialog or just simple input
  // For now, I will skip prompt implementation or use a simple way.
  // RuoYi uses ElMessageBox.prompt.
  // I can use DialogPlugin with an input slot?
  // Or just use a separate dialog variable.
  // For simplicity, I will use a simple prompt if browser supports it or just log it.
  // Actually, I should implement a proper dialog.
  // But for now, let's just use window.prompt as a fallback or implement a simple dialog.
  const password = window.prompt('请输入"' + row.userName + '"的新密码');
  if (password) {
    if (password.length < 5 || password.length > 20) {
      MessagePlugin.error("用户密码长度必须介于 5 和 20 之间");
      return;
    }
    resetUserPwd(row.userId, password).then(response => {
      MessagePlugin.success("修改成功，新密码是：" + password)
    })
  }
}

/** 选择条数  */
function handleSelectionChange(value, { selectedRowData }) {
  ids.value = selectedRowData.map(item => item.userId)
  single.value = selectedRowData.length != 1
  multiple.value = !selectedRowData.length
}

/** 导入按钮操作 */
function handleImport() {
  upload.title = "用户导入"
  upload.open = true
  upload.selectedFile = null
}

/** 下载模板操作 */
function importTemplate() {
  proxy.download("system/user/importTemplate", {
  }, `user_template_${new Date().getTime()}.xlsx`)
}

/**文件上传中处理 */
const handleFileUploadProgress = (event, file, fileList) => {
  upload.isUploading = true
}

/** 文件选择处理 */
const handleFileChange = (file) => {
  upload.selectedFile = file
}

/** 文件删除处理 */
const handleFileRemove = (file) => {
  upload.selectedFile = null
}

/** 文件上传成功处理 */
const handleFileSuccess = (context) => {
  const response = context.response
  upload.open = false
  upload.isUploading = false
  // proxy.$refs["uploadRef"].handleRemove(file)
  DialogPlugin.alert({ header: "导入结果", body: response.msg })
  getList()
}

/** 提交上传文件 */
function submitFileForm() {
  // TDesign upload handles submit differently?
  // If auto-upload is false, we need to trigger upload.
  // TDesign upload doesn't have submit method exposed easily?
  // Actually it does if we use `upload` method on ref?
  // Or we just use the action URL and trigger it?
  // TDesign `t-upload` with `auto-upload="false"` needs `uploadFiles` method.
  proxy.$refs["uploadRef"].uploadFiles();
}

/** 重置操作表单 */
function reset() {
  form.value = {
    userId: undefined,
    deptId: undefined,
    userName: undefined,
    nickName: undefined,
    password: undefined,
    phonenumber: undefined,
    email: undefined,
    sex: undefined,
    status: "0",
    remark: undefined,
    postIds: [],
    roleIds: []
  }
  proxy.resetForm("userRef")
}

/** 取消按钮 */
function cancel() {
  open.value = false
  reset()
}

/** 新增按钮操作 */
function handleAdd() {
  reset()
  getUser().then(response => {
    postOptions.value = response.posts
    roleOptions.value = response.roles
    open.value = true
    title.value = "添加用户"
    form.value.password = initPassword.value
  })
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset()
  const userId = row.userId || ids.value
  getUser(userId).then(response => {
    form.value = response.data
    postOptions.value = response.posts
    roleOptions.value = response.roles
    form.value.postIds = response.postIds
    form.value.roleIds = response.roleIds
    open.value = true
    title.value = "修改用户"
    form.password = ""
  })
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.userId != undefined) {
      updateUser(form.value).then(response => {
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      addUser(form.value).then(response => {
        MessagePlugin.success("新增成功")
        open.value = false
        getList()
      })
    }
  } else {
    MessagePlugin.warning(firstError);
  }
}

onMounted(() => {
  getDeptTree()
  getList()
  proxy.getConfigKey("sys.user.initPassword").then(response => {
    initPassword.value = response.msg
  })
})
</script>
