<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" v-show="showSearch" label-width="68px">
        <t-form-item label="菜单名称" name="menuName">
          <t-input v-model="queryParams.menuName" placeholder="请输入菜单名称" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="queryParams.status" placeholder="菜单状态" clearable style="width: 200px">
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
          <t-button theme="primary" variant="outline" @click="handleAdd" v-hasPermi="['system:menu:add']">
            <template #icon><t-icon name="add" /></template>新增
          </t-button>
        </t-col>
        <t-col :span="1.5">
          <t-button theme="default" variant="outline" @click="toggleExpandAll">
            <template #icon><t-icon name="swap" /></template>展开/折叠
          </t-button>
        </t-col>
        <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns"></right-toolbar>
      </t-row>

      <t-enhanced-table
        v-if="refreshTable"
        :data="menuList"
        :columns="columns.filter(col => col.visible !== false)"
        row-key="menuId"
        :expanded-row-keys="expandedRowKeys"
        :tree="{ childrenKey: 'children' }"
        :loading="loading"
        @expand-change="onExpandChange"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #icon="{ row }">
          <svg-icon :icon-class="row.icon" />
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          <span>{{ parseTime(row.createTime) }}</span>
        </template>
        <template #operation="{ row }">
          <t-button variant="text" theme="primary" @click="handleUpdate(row)" v-hasPermi="['system:menu:edit']">
            <template #icon><t-icon name="edit" /></template>修改
          </t-button>
          <t-button variant="text" theme="primary" @click="handleAdd(row)" v-hasPermi="['system:menu:add']">
            <template #icon><t-icon name="add" /></template>新增
          </t-button>
          <t-button variant="text" theme="primary" @click="handleDelete(row)" v-hasPermi="['system:menu:remove']">
            <template #icon><t-icon name="delete" /></template>删除
          </t-button>
        </template>
      </t-enhanced-table>
    </t-card>

    <!-- 添加或修改菜单对话框 -->
    <t-dialog :header="title" v-model:visible="open" width="800px" :footer="false">
      <t-form :data="form" :rules="rules" ref="menuRef" label-width="100px" @submit="submitForm">
        <t-row>
          <t-col :span="24">
            <t-form-item label="上级菜单" name="parentId">
              <t-tree-select
                v-model="form.parentId"
                :data="menuOptions"
                :keys="{ value: 'menuId', label: 'menuName', children: 'children' }"
                placeholder="选择上级菜单"
                check-strictly
              />
            </t-form-item>
          </t-col>
          <t-col :span="24">
            <t-form-item label="菜单类型" name="menuType">
              <t-radio-group v-model="form.menuType">
                <t-radio value="M">目录</t-radio>
                <t-radio value="C">菜单</t-radio>
                <t-radio value="F">按钮</t-radio>
              </t-radio-group>
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType != 'F'">
            <t-form-item label="菜单图标" name="icon">
              <t-input v-model="form.icon" placeholder="请输入图标名称" />
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="显示排序" name="orderNum">
              <t-input-number v-model="form.orderNum" :min="0" />
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item label="菜单名称" name="menuName">
              <t-input v-model="form.menuName" placeholder="请输入菜单名称" />
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType == 'C'">
            <t-form-item name="routeName">
              <template #label>
                <span>
                  <t-tooltip content="默认不填则和路由地址相同：如地址为：`user`，则名称为`User`（注意：因为router会删除名称相同路由，为避免名字的冲突，特殊情况下请自定义，保证唯一性）" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  路由名称
                </span>
              </template>
              <t-input v-model="form.routeName" placeholder="请输入路由名称" />
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType != 'F'">
            <t-form-item>
              <template #label>
                <span>
                  <t-tooltip content="选择是外链则路由地址需要以`http(s)://`开头" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>是否外链
                </span>
              </template>
              <t-radio-group v-model="form.isFrame">
                <t-radio value="0">是</t-radio>
                <t-radio value="1">否</t-radio>
              </t-radio-group>
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType != 'F'">
            <t-form-item name="path">
              <template #label>
                <span>
                  <t-tooltip content="访问的路由地址，如：`user`，如外网地址需内链访问则以`http(s)://`开头" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  路由地址
                </span>
              </template>
              <t-input v-model="form.path" placeholder="请输入路由地址" />
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType == 'C'">
            <t-form-item name="component">
              <template #label>
                <span>
                  <t-tooltip content="访问的组件路径，如：`system/user/index`，默认在`views`目录下" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  组件路径
                </span>
              </template>
              <t-input v-model="form.component" placeholder="请输入组件路径" />
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType != 'M'">
            <t-form-item>
              <t-input v-model="form.perms" placeholder="请输入权限标识" :maxlength="100" />
              <template #label>
                <span>
                  <t-tooltip content="控制器中定义的权限字符，如：@PreAuthorize(`@ss.hasPermi('system:user:list')`)" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  权限字符
                </span>
              </template>
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType == 'C'">
            <t-form-item>
              <t-input v-model="form.query" placeholder="请输入路由参数" :maxlength="255" />
              <template #label>
                <span>
                  <t-tooltip content='访问路由的默认传递参数，如：`{"id": 1, "name": "ry"}`' placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  路由参数
                </span>
              </template>
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType == 'C'">
            <t-form-item>
              <template #label>
                <span>
                  <t-tooltip content="选择是则会被`keep-alive`缓存，需要匹配组件的`name`和地址保持一致" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  是否缓存
                </span>
              </template>
              <t-radio-group v-model="form.isCache">
                <t-radio value="0">缓存</t-radio>
                <t-radio value="1">不缓存</t-radio>
              </t-radio-group>
            </t-form-item>
          </t-col>
          <t-col :span="12" v-if="form.menuType != 'F'">
            <t-form-item>
              <template #label>
                <span>
                  <t-tooltip content="选择隐藏则路由将不会出现在侧边栏，但仍然可以访问" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  显示状态
                </span>
              </template>
              <t-radio-group v-model="form.visible">
                <t-radio v-for="dict in sys_show_hide" :key="dict.value" :value="dict.value">{{ dict.label }}</t-radio>
              </t-radio-group>
            </t-form-item>
          </t-col>
          <t-col :span="12">
            <t-form-item>
              <template #label>
                <span>
                  <t-tooltip content="选择停用则路由将不会出现在侧边栏，也不能被访问" placement="top">
                    <t-icon name="help-circle" />
                  </t-tooltip>
                  菜单状态
                </span>
              </template>
              <t-radio-group v-model="form.status">
                <t-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</t-radio>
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
  </div>
</template>

<script setup name="Menu">
import { ref, reactive, toRefs, nextTick, getCurrentInstance } from 'vue';
import { useRouter } from 'vue-router';
import { addMenu, delMenu, getMenu, listMenu, updateMenu } from "@/api/system/menu"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()
const router = useRouter();
const { sys_show_hide, sys_normal_disable } = proxy.useDict("sys_show_hide", "sys_normal_disable")

const menuList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const title = ref("")
const menuOptions = ref([])
const isExpandAll = ref(false)
const refreshTable = ref(true)
const expandedRowKeys = ref([])

const columns = ref([
  { colKey: 'menuName', title: '菜单名称', width: 160, ellipsis: true },
  { colKey: 'icon', title: '图标', align: 'center', width: 100, cell: 'icon' },
  { colKey: 'orderNum', title: '排序', width: 60 },
  { colKey: 'perms', title: '权限标识', ellipsis: true },
  { colKey: 'component', title: '组件路径', ellipsis: true },
  { colKey: 'status', title: '状态', width: 80, cell: 'status' },
  { colKey: 'createTime', title: '创建时间', align: 'center', width: 160, cell: 'createTime' },
  { colKey: 'operation', title: '操作', align: 'center', width: 210, fixed: 'right', cell: 'operation' }
])

const data = reactive({
  form: {},
  queryParams: {
    menuName: undefined,
    visible: undefined
  },
  rules: {
    menuName: [{ required: true, message: "菜单名称不能为空", trigger: "blur" }],
    orderNum: [{ required: true, message: "菜单顺序不能为空", trigger: "blur" }],
    path: [{ required: true, message: "路由地址不能为空", trigger: "blur" }]
  },
})

const { queryParams, form, rules } = toRefs(data)

/** 查询菜单列表 */
function getList() {
  loading.value = true
  listMenu(queryParams.value).then(response => {
    menuList.value = proxy.handleTree(response.data, "menuId")
    loading.value = false
  })
}

/** 查询菜单下拉树结构 */
function getTreeselect() {
  menuOptions.value = []
  listMenu().then(response => {
    const menu = { menuId: 0, menuName: "主类目", children: [] }
    menu.children = proxy.handleTree(response.data, "menuId")
    menuOptions.value.push(menu)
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
    menuId: undefined,
    parentId: 0,
    menuName: undefined,
    icon: undefined,
    menuType: "M",
    orderNum: undefined,
    isFrame: "1",
    isCache: "0",
    visible: "0",
    status: "0"
  }
  proxy.resetForm("menuRef")
}

/** 搜索按钮操作 */
function handleQuery() {
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

/** 新增按钮操作 */
function handleAdd(row) {
  reset()
  getTreeselect()
  if (row != null && row.menuId) {
    form.value.parentId = row.menuId
  } else {
    form.value.parentId = 0
  }
  open.value = true
  title.value = "添加菜单"
}

/** 展开/折叠操作 */
function toggleExpandAll() {
  refreshTable.value = false
  isExpandAll.value = !isExpandAll.value
  if (isExpandAll.value) {
    // Expand all
    expandedRowKeys.value = getAllMenuIds(menuList.value)
  } else {
    expandedRowKeys.value = []
  }
  nextTick(() => {
    refreshTable.value = true
  })
}

function getAllMenuIds(list) {
  let ids = []
  list.forEach(item => {
    ids.push(item.menuId)
    if (item.children && item.children.length) {
      ids = ids.concat(getAllMenuIds(item.children))
    }
  })
  return ids
}

function onExpandChange(val) {
  expandedRowKeys.value = val
}

/** 修改按钮操作 */
async function handleUpdate(row) {
  reset()
  await getTreeselect()
  getMenu(row.menuId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改菜单"
  })
}

/** 提交按钮 */
function submitForm({ validateResult, firstError }) {
  if (validateResult === true) {
    if (form.value.menuId != undefined) {
      updateMenu(form.value).then(response => {
        MessagePlugin.success("修改成功")
        open.value = false
        getList()
      })
    } else {
      addMenu(form.value).then(response => {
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
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认删除名称为"' + row.menuName + '"的数据项？',
    onConfirm: () => {
      delMenu(row.menuId).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

getList()
</script>
