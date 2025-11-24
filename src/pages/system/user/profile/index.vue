<template>
   <div class="app-container">
      <t-row :gutter="20">
         <t-col :span="3" :xs="12">
            <t-card class="box-card" title="个人信息">
               <div>
                  <div class="text-center">
                     <userAvatar />
                  </div>
                  <ul class="list-group list-group-striped">
                     <li class="list-group-item">
                        <t-icon name="user" />用户名称
                        <div class="pull-right">{{ state.user.userName }}</div>
                     </li>
                     <li class="list-group-item">
                        <t-icon name="call" />手机号码
                        <div class="pull-right">{{ state.user.phonenumber }}</div>
                     </li>
                     <li class="list-group-item">
                        <t-icon name="mail" />用户邮箱
                        <div class="pull-right">{{ state.user.email }}</div>
                     </li>
                     <li class="list-group-item">
                        <t-icon name="tree" />所属部门
                        <div class="pull-right" v-if="state.user.dept">{{ state.user.dept.deptName }} / {{ state.postGroup }}</div>
                     </li>
                     <li class="list-group-item">
                        <t-icon name="usergroup" />所属角色
                        <div class="pull-right">{{ state.roleGroup }}</div>
                     </li>
                     <li class="list-group-item">
                        <t-icon name="calendar" />创建日期
                        <div class="pull-right">{{ state.user.createTime }}</div>
                     </li>
                  </ul>
               </div>
            </t-card>
         </t-col>
         <t-col :span="9" :xs="12">
            <t-card title="基本资料">
               <t-tabs v-model="selectedTab">
                  <t-tab-panel label="基本资料" value="userinfo">
                     <userInfo :user="state.user" />
                  </t-tab-panel>
                  <t-tab-panel label="修改密码" value="resetPwd">
                     <resetPwd />
                  </t-tab-panel>
               </t-tabs>
            </t-card>
         </t-col>
      </t-row>
   </div>
</template>

<script setup name="Profile">
import { ref, reactive, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import userAvatar from "./userAvatar.vue"
import userInfo from "./userInfo.vue"
import resetPwd from "./resetPwd.vue"
import { getUserProfile } from "@/api/system/user"

const route = useRoute()
const selectedTab = ref("userinfo")
const state = reactive({
  user: {},
  roleGroup: {},
  postGroup: {}
})

function getUser() {
  getUserProfile().then(response => {
    state.user = response.data
    state.roleGroup = response.roleGroup
    state.postGroup = response.postGroup
  })
}

onMounted(() => {
  const activeTab = route.params && route.params.activeTab
  if (activeTab) {
    selectedTab.value = activeTab
  }
  getUser()
})
</script>
