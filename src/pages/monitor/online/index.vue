<template>
  <div class="app-container">
    <t-card :bordered="false" class="search-card-container">
      <t-form ref="queryRef" :data="queryParams" layout="inline" label-width="68px">
        <t-form-item label="登录地址" name="ipaddr">
          <t-input v-model="queryParams.ipaddr" placeholder="请输入登录地址" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item label="用户名称" name="userName">
          <t-input v-model="queryParams.userName" placeholder="请输入用户名称" clearable style="width: 200px" @enter="handleQuery" />
        </t-form-item>
        <t-form-item>
          <t-button theme="primary" @click="handleQuery">搜索</t-button>
          <t-button theme="default" @click="resetQuery">重置</t-button>
        </t-form-item>
      </t-form>
    </t-card>

    <t-card :bordered="false" class="table-card-container" style="margin-top: 16px;">
      <t-table
        :data="onlineList.slice((pageNum - 1) * pageSize, pageNum * pageSize)"
        :columns="columns"
        :row-key="rowKey"
        :loading="loading"
        :header-affixed-top="true"
        :hover="true"
        :stripe="true"
      >
        <template #index="{ rowIndex }">
          <span>{{ (pageNum - 1) * pageSize + rowIndex + 1 }}</span>
        </template>
        <template #operation="{ row }">
          <t-button variant="text" theme="primary" @click="handleForceLogout(row)" v-hasPermi="['monitor:online:forceLogout']">
            <template #icon><t-icon name="delete" /></template>强退
          </t-button>
        </template>
      </t-table>

      <pagination v-show="total > 0" :total="total" v-model:page="pageNum" v-model:limit="pageSize" />
    </t-card>
  </div>
</template>

<script setup name="Online">
import { ref, getCurrentInstance } from 'vue';
import { forceLogout, list as initData } from "@/api/monitor/online"
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';

const { proxy } = getCurrentInstance()

const onlineList = ref([])
const loading = ref(true)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const rowKey = "tokenId"

const columns = ref([
  { colKey: 'index', title: '序号', width: 50, align: 'center', cell: 'index' },
  { colKey: 'tokenId', title: '会话编号', align: 'center', ellipsis: true },
  { colKey: 'userName', title: '登录名称', align: 'center', ellipsis: true },
  { colKey: 'deptName', title: '所属部门', align: 'center', ellipsis: true },
  { colKey: 'ipaddr', title: '主机', align: 'center', ellipsis: true },
  { colKey: 'loginLocation', title: '登录地点', align: 'center', ellipsis: true },
  { colKey: 'os', title: '操作系统', align: 'center', ellipsis: true },
  { colKey: 'browser', title: '浏览器', align: 'center', ellipsis: true },
  { colKey: 'loginTime', title: '登录时间', align: 'center', width: 180 },
  { colKey: 'operation', title: '操作', align: 'center', cell: 'operation' }
])

const queryParams = ref({
  ipaddr: undefined,
  userName: undefined
})

/** 查询登录日志列表 */
function getList() {
  loading.value = true
  initData(queryParams.value).then(response => {
    onlineList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

/** 搜索按钮操作 */
function handleQuery() {
  pageNum.value = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

/** 强退按钮操作 */
function handleForceLogout(row) {
  const confirmDia = DialogPlugin.confirm({
    header: '提示',
    body: '是否确认强退名称为"' + row.userName + '"的用户?',
    onConfirm: () => {
      forceLogout(row.tokenId).then(() => {
        getList()
        MessagePlugin.success("删除成功")
        confirmDia.hide()
      })
    }
  })
}

getList()
</script>
