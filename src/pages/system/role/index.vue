<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="角色名称" name="roleName">
          <t-input v-model="queryParams.roleName" placeholder="请输入角色名称" clearable style="width: 240px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="权限字符" name="roleKey">
          <t-input v-model="queryParams.roleKey" placeholder="请输入权限字符" clearable style="width: 240px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="queryParams.status" placeholder="角色状态" clearable style="width: 240px">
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
          <t-button theme="primary" variant="outline" @click="handleAdd" v-hasPermi="['system:role:add']">
            <template #icon><t-icon name="add" /></template>新增
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="success" variant="outline" :disabled="single" @click="handleUpdate" v-hasPermi="['system:role:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="danger" variant="outline" :disabled="multiple" @click="handleDelete" v-hasPermi="['system:role:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="warning" variant="outline" @click="handleExport" v-hasPermi="['system:role:export']">
            <template #icon><t-icon name="download" /></template>导出
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-table
        :data="roleList"
        :columns="columns.filter(col => col.visible !== false)"
        :row-key="row => row.roleId"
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
          <t-tooltip content="修改" placement="top" v-if="row.roleId !== 1">
            <t-button variant="text" theme="primary" @click="handleUpdate(row)" v-hasPermi="['system:role:edit']">
              <template #icon><t-icon name="edit" /></template>
            </t-button>
          </t-tooltip>
          <t-tooltip content="删除" placement="top" v-if="row.roleId !== 1">
            <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['system:role:remove']">
              <template #icon><t-icon name="delete" /></template>
            </t-button>
          </t-tooltip>
          <t-tooltip content="数据权限" placement="top" v-if="row.roleId !== 1">
            <t-button variant="text" theme="primary" @click="handleDataScope(row)" v-hasPermi="['system:role:edit']">
              <template #icon><t-icon name="check-circle" /></template>
            </t-button>
          </t-tooltip>
          <t-tooltip content="分配用户" placement="top" v-if="row.roleId !== 1">
            <t-button variant="text" theme="primary" @click="handleAuthUser(row)" v-hasPermi="['system:role:edit']">
              <template #icon><t-icon name="user" /></template>
            </t-button>
          </t-tooltip>
        </template>
      </t-table>
      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </t-card>

    <!-- 添加或修改角色配置对话框 -->
    <t-dialog :header="title" v-model:visible="open" width="600px" :footer="false">
      <t-form :data="form" :rules="rules" ref="roleRef" label-width="100px" @submit="submitForm">
        <t-form-item label="角色名称" name="roleName">
          <t-input v-model="form.roleName" placeholder="请输入角色名称" />
        </t-form-item>
        <t-form-item name="roleKey">
          <template #label>
            <span>
              <t-tooltip content="控制器中定义的权限字符，如：@PreAuthorize(`@ss.hasRole('admin')`)" placement="top">
                <t-icon name="help-circle" />
              </t-tooltip>
              权限字符
            </span>
          </template>
          <t-input v-model="form.roleKey" placeholder="请输入权限字符" />
        </t-form-item>
        <t-form-item label="角色顺序" name="roleSort">
          <t-input-number v-model="form.roleSort" :min="0" />
        </t-form-item>
        <t-form-item label="状态">
          <t-radio-group v-model="form.status">
            <t-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</t-radio>
          </t-radio-group>
        </t-form-item>
        <t-form-item label="菜单权限">
          <t-checkbox v-model="menuExpand" @change="handleCheckedTreeExpand($event, 'menu')">展开/折叠</t-checkbox>
          <t-checkbox v-model="menuNodeAll" @change="handleCheckedTreeNodeAll($event, 'menu')">全选/全不选</t-checkbox>
          <t-checkbox v-model="form.menuCheckStrictly" @change="handleCheckedTreeConnect($event, 'menu')">父子联动</t-checkbox>
          <t-tree
            class="tree-border"
            :data="menuOptions"
            checkable
            ref="menuRef"
            :keys="{ value: 'id', label: 'label', children: 'children' }"
            :check-strictly="!form.menuCheckStrictly"
            empty="加载中，请稍候"
            v-model="menuCheckedKeys"
          ></t-tree>
        </t-form-item>
        <t-form-item label="备注">
          <t-textarea v-model="form.remark" placeholder="请输入内容"></t-textarea>
        </t-form-item>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="primary" type="submit">确 定</t-button>
          <t-button theme="default" @click="cancel">取 消</t-button>
        </div>
      </t-form>
    </t-dialog>

    <!-- 分配角色数据权限对话框 -->
    <t-dialog :header="title" v-model:visible="openDataScope" width="500px" :footer="false">
      <t-form :data="form" label-width="80px" @submit="submitDataScope">
        <t-form-item label="角色名称">
          <t-input v-model="form.roleName" :disabled="true" />
        </t-form-item>
        <t-form-item label="权限字符">
          <t-input v-model="form.roleKey" :disabled="true" />
        </t-form-item>
        <t-form-item label="权限范围">
          <t-select v-model="form.dataScope" @change="dataScopeSelectChange">
            <t-option v-for="item in dataScopeOptions" :key="item.value" :label="item.label" :value="item.value"></t-option>
          </t-select>
        </t-form-item>
        <t-form-item label="数据权限" v-show="form.dataScope == 2">
          <t-checkbox v-model="deptExpand" @change="handleCheckedTreeExpand($event, 'dept')">展开/折叠</t-checkbox>
          <t-checkbox v-model="deptNodeAll" @change="handleCheckedTreeNodeAll($event, 'dept')">全选/全不选</t-checkbox>
          <t-checkbox v-model="form.deptCheckStrictly" @change="handleCheckedTreeConnect($event, 'dept')">父子联动</t-checkbox>
          <t-tree
            class="tree-border"
            :data="deptOptions"
            checkable
            expand-all
            ref="deptRef"
            :keys="{ value: 'id', label: 'label', children: 'children' }"
            :check-strictly="!form.deptCheckStrictly"
            empty="加载中，请稍候"
            v-model="deptCheckedKeys"
          ></t-tree>
        </t-form-item>
        <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
          <t-button theme="primary" type="submit">确 定</t-button>
          <t-button theme="default" @click="cancelDataScope">取 消</t-button>
        </div>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup name="Role">
import { ref, reactive, toRefs, nextTick, getCurrentInstance } from 'vue';
import { useRouter } from 'vue-router';
import { addRole, changeRoleStatus, dataScope, delRole, getRole, listRole, updateRole, deptTreeSelect } from "@/api/system/role"
import { roleMenuTreeselect, treeselect as menuTreeselect } from "@/api/system/menu"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const router = useRouter()
const { proxy } = getCurrentInstance()
const { sys_normal_disable } = proxy.useDict("sys_normal_disable")

const roleList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const dateRange = ref([])
const menuOptions = ref([])
const menuExpand = ref(false)
const menuNodeAll = ref(false)
const deptExpand = ref(true)
const deptNodeAll = ref(false)
const deptOptions = ref([])
const openDataScope = ref(false)
const menuRef = ref(null)
const deptRef = ref(null)
const menuCheckedKeys = ref([])
const deptCheckedKeys = ref([])

// 列显隐信息
const columns = ref([
  { colKey: 'row-select', type: 'multiple', width: 50, align: 'center' },
  { colKey: 'roleId', title: '角色编号', align: 'center', width: 120 },
  { colKey: 'roleName', title: '角色名称', align: 'center', ellipsis: true, width: 150 },
  { colKey: 'roleKey', title: '权限字符', align: 'center', ellipsis: true, width: 150 },
  { colKey: 'roleSort', title: '显示顺序', align: 'center', width: 100 },
  { colKey: 'status', title: '状态', align: 'center', width: 100, cell: 'status' },
  { colKey: 'createTime', title: '创建时间', align: 'center', cell: 'createTime' },
  { colKey: 'operation', title: '操作', align: 'center', width: 150, fixed: 'right', cell: 'operation' }
])

/** 数据范围选项*/
const dataScopeOptions = ref([
  { value: "1", label: "全部数据权限" },
  { value: "2", label: "自定数据权限" },
  { value: "3", label: "本部门数据权限" },
  { value: "4", label: "本部门及以下数据权限" },
  { value: "5", label: "仅本人数据权限" }
])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    roleName: undefined,
    roleKey: undefined,
    status: undefined
  },
  rules: {
    roleName: [{ required: true, message: "角色名称不能为空", trigger: "blur" }],
    roleKey: [{ required: true, message: "权限字符不能为空", trigger: "blur" }],
    roleSort: [{ required: true, message: "角色顺序不能为空", trigger: "blur" }]
  },
})

const { queryParams, form, rules } = toRefs(data)

/** 查询角色列表 */
function getList() {
  loading.value = true
  listRole(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
    roleList.value = response.rows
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
  handleQuery()
}

/** 删除按钮操作 */
function handleDelete(row) {
  const roleIds = row.roleId || ids.value
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除角色编号为"' + roleIds + '"的数据项？',
    onConfirm: () => {
      delRole(roleIds).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

/** 导出按钮操作 */
function handleExport() {
  proxy.download("system/role/export", {
    ...queryParams.value,
  }, `role_${new Date().getTime()}.xlsx`)
}

/** 多选框选中数据 */
function handleSelectionChange(value, { selectedRowData }) {
  ids.value = selectedRowData.map(item => item.roleId)
  single.value = selectedRowData.length != 1
  multiple.value = !selectedRowData.length
}

/** 角色状态修改 */
function handleStatusChange(row) {
  let text = row.status === "0" ? "启用" : "停用"
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '确认要"' + text + '""' + row.roleName + '"角色吗?',
    onConfirm: () => {
      changeRoleStatus(row.roleId, row.status).then(() => {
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
    case "handleDataScope":
      handleDataScope(row)
      break
    case "handleAuthUser":
      handleAuthUser(row)
      break
    default:
      break
  }
}

/** 分配用户 */
function handleAuthUser(row) {
  router.push("/system/role-auth/user/" + row.roleId)
}

/** 查询菜单树结构 */
function getMenuTreeselect() {
  menuTreeselect().then(response => {
    menuOptions.value = response.data
  })
}

/** 所有部门节点数据 */
function getDeptAllCheckedKeys() {
  // 目前被选中的部门节点
  // TDesign: getItems() returns all nodes, filter by checked or indeterminate
  const items = deptRef.value.getItems();
  return items.filter(item => item.checked || item.indeterminate).map(item => item.value);
}

/** 重置新增的表单以及其他数据  */
function reset() {
  if (menuRef.value != undefined) {
    // menuRef.value.setCheckedKeys([])
    menuCheckedKeys.value = []
  }
  menuExpand.value = false
  menuNodeAll.value = false
  deptExpand.value = true
  deptNodeAll.value = false
  form.value = {
    roleId: undefined,
    roleName: undefined,
    roleKey: undefined,
    roleSort: 0,
    status: "0",
    menuIds: [],
    deptIds: [],
    menuCheckStrictly: true,
    deptCheckStrictly: true,
    remark: undefined
  }
  proxy.resetForm("roleRef")
}

/** 添加角色 */
function handleAdd() {
  reset()
  getMenuTreeselect()
  open.value = true
  title.value = "添加角色"
}

/** 修改角色 */
function handleUpdate(row) {
  reset()
  const roleId = row.roleId || ids.value
  const roleMenu = getRoleMenuTreeselect(roleId)
  getRole(roleId).then(response => {
    form.value = response.data
    form.value.roleSort = Number(form.value.roleSort)
    open.value = true
    nextTick(() => {
      roleMenu.then((res) => {
        let checkedKeys = res.checkedKeys
        // checkedKeys.forEach((v) => {
        //   nextTick(() => {
        //     menuRef.value.setChecked(v, true, false)
        //   })
        // })
        menuCheckedKeys.value = checkedKeys
      })
    })
  })
  title.value = "修改角色"
}

/** 根据角色ID查询菜单树结构 */
function getRoleMenuTreeselect(roleId) {
  return roleMenuTreeselect(roleId).then(response => {
    menuOptions.value = response.menus
    return response
  })
}

/** 根据角色ID查询部门树结构 */
function getDeptTree(roleId) {
  return deptTreeSelect(roleId).then(response => {
    deptOptions.value = response.depts
    return response
  })
}

/** 树权限（展开/折叠）*/
function handleCheckedTreeExpand(value, type) {
  if (type == "menu") {
    let treeList = menuOptions.value
    // TDesign doesn't have simple expandAll method on ref?
    // We can iterate items and set expanded
    const items = menuRef.value.getItems();
    items.forEach(item => menuRef.value.setItem(item.value, { expanded: value }));
  } else if (type == "dept") {
    const items = deptRef.value.getItems();
    items.forEach(item => deptRef.value.setItem(item.value, { expanded: value }));
  }
}

/** 树权限（全选/全不选） */
function handleCheckedTreeNodeAll(value, type) {
  if (type == "menu") {
    // menuRef.value.setCheckedNodes(value ? menuOptions.value : [])
    if (value) {
      const items = menuRef.value.getItems();
      menuCheckedKeys.value = items.map(item => item.value);
    } else {
      menuCheckedKeys.value = [];
    }
  } else if (type == "dept") {
    if (value) {
      const items = deptRef.value.getItems();
      deptCheckedKeys.value = items.map(item => item.value);
    } else {
      deptCheckedKeys.value = [];
    }
  }
}

/** 树权限（父子联动） */
function handleCheckedTreeConnect(value, type) {
  if (type == "menu") {
    form.value.menuCheckStrictly = value ? true : false
  } else if (type == "dept") {
    form.value.deptCheckStrictly = value ? true : false
  }
}

/** 所有菜单节点数据 */
function getMenuAllCheckedKeys() {
  // 目前被选中的菜单节点
  const items = menuRef.value.getItems();
  return items.filter(item => item.checked || item.indeterminate).map(item => item.value);
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.roleId != undefined) {
      form.value.menuIds = getMenuAllCheckedKeys()
      updateRole(form.value).then(response => {
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      form.value.menuIds = getMenuAllCheckedKeys()
      addRole(form.value).then(response => {
        MessagePlugin.success("新增成功")
        open.value = false
        getList()
      })
    }
  } else {
    MessagePlugin.warning(firstError);
  }
}

/** 取消按钮 */
function cancel() {
  open.value = false
  reset()
}

/** 选择角色权限范围触发 */
function dataScopeSelectChange(value) {
  if (value !== "2") {
    // deptRef.value.setCheckedKeys([])
    deptCheckedKeys.value = []
  }
}

/** 分配数据权限操作 */
function handleDataScope(row) {
  reset()
  const deptTreeSelect = getDeptTree(row.roleId)
  getRole(row.roleId).then(response => {
    form.value = response.data
    openDataScope.value = true
    nextTick(() => {
      deptTreeSelect.then(res => {
        nextTick(() => {
          if (deptRef.value) {
            // deptRef.value.setCheckedKeys(res.checkedKeys)
            deptCheckedKeys.value = res.checkedKeys
          }
        })
      })
    })
  })
  title.value = "分配数据权限"
}

/** 提交按钮（数据权限） */
function submitDataScope({ validateResult, firstError }) {
  if (form.value.roleId != undefined) {
    form.value.deptIds = getDeptAllCheckedKeys()
    dataScope(form.value).then(response => {
      MessagePlugin.success("修改成功")
      openDataScope.value = false
      getList()
    })
  }
}

/** 取消按钮（数据权限）*/
function cancelDataScope() {
  openDataScope.value = false
  reset()
}

getList()
</script>
