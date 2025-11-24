<template>
   <div class="app-container">
      <h4 class="form-header h4">基本信息</h4>
      <t-form :data="form" label-width="80px">
         <t-row>
            <t-col :span="4" :offset="1">
               <t-form-item label="用户昵称" name="nickName">
                  <t-input v-model="form.nickName" disabled />
               </t-form-item>
            </t-col>
            <t-col :span="4" :offset="1">
               <t-form-item label="登录账号" name="userName">
                  <t-input v-model="form.userName" disabled />
               </t-form-item>
            </t-col>
         </t-row>
      </t-form>

      <h4 class="form-header h4">角色信息</h4>
      <t-table
         v-loading="loading"
         :row-key="getRowKey"
         :data="roles.slice((pageNum - 1) * pageSize, pageNum * pageSize)"
         :columns="columns"
         :selected-row-keys="roleIds"
         @select-change="handleSelectionChange"
         @row-click="clickRow"
      >
         <template #createTime="{ row }">
            <span>{{ parseTime(row.createTime) }}</span>
         </template>
      </t-table>

      <pagination v-show="total > 0" :total="total" v-model:page="pageNum" v-model:limit="pageSize" />

      <t-form label-width="100px">
         <div style="text-align: center;margin-left:-120px;margin-top:30px;">
            <t-button theme="primary" @click="submitForm()">提交</t-button>
            <t-button theme="default" @click="close()">返回</t-button>
         </div>
      </t-form>
   </div>
</template>

<script setup name="AuthRole">
import { ref, nextTick, getCurrentInstance } from 'vue';
import { useRoute } from 'vue-router';
import { getAuthRole, updateAuthRole } from "@/api/system/user"
import { MessagePlugin } from 'tdesign-vue-next';

const route = useRoute()
const { proxy } = getCurrentInstance()

const loading = ref(true)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const roleIds = ref([])
const roles = ref([])
const form = ref({
  nickName: undefined,
  userName: undefined,
  userId: undefined
})

const columns = [
  { colKey: 'serial-number', title: '序号', width: 55, align: 'center' },
  { colKey: 'row-select', type: 'multiple', width: 55, align: 'center', checkProps: (row) => ({ disabled: row.status !== '0' }) },
  { colKey: 'roleId', title: '角色编号', align: 'center' },
  { colKey: 'roleName', title: '角色名称', align: 'center' },
  { colKey: 'roleKey', title: '权限字符', align: 'center' },
  { colKey: 'createTime', title: '创建时间', align: 'center', width: 180, cell: 'createTime' }
]

/** 单击选中行数据 */
function clickRow({ row }) {
  if (checkSelectable(row)) {
    const index = roleIds.value.indexOf(row.roleId);
    if (index === -1) {
      roleIds.value.push(row.roleId);
    } else {
      roleIds.value.splice(index, 1);
    }
  }
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  roleIds.value = selection
}

/** 保存选中的数据编号 */
function getRowKey(row) {
  return row.roleId
}

// 检查角色状态
function checkSelectable(row) {
  return row.status === "0"
}

/** 关闭按钮 */
function close() {
  const obj = { path: "/system/user" }
  proxy.$tab.closeOpenPage(obj)
}

/** 提交按钮 */
function submitForm() {
  const userId = form.value.userId
  const rIds = roleIds.value.join(",")
  updateAuthRole({ userId: userId, roleIds: rIds }).then(response => {
    MessagePlugin.success("授权成功")
    close()
  })
}

(() => {
  const userId = route.params && route.params.userId
  if (userId) {
    loading.value = true
    getAuthRole(userId).then(response => {
      form.value = response.user
      roles.value = response.roles
      total.value = roles.value.length
      nextTick(() => {
        roles.value.forEach(row => {
          if (row.flag) {
             if(!roleIds.value.includes(row.roleId)){
                roleIds.value.push(row.roleId)
             }
          }
        })
      })
      loading.value = false
    })
  }
})()
</script>
