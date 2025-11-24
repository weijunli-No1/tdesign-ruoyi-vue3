<template>
   <t-form ref="userRef" :data="form" :rules="rules" label-width="80px" @submit="submit">
      <t-form-item label="用户昵称" name="nickName">
         <t-input v-model="form.nickName" maxlength="30" />
      </t-form-item>
      <t-form-item label="手机号码" name="phonenumber">
         <t-input v-model="form.phonenumber" maxlength="11" />
      </t-form-item>
      <t-form-item label="邮箱" name="email">
         <t-input v-model="form.email" maxlength="50" />
      </t-form-item>
      <t-form-item label="性别" name="sex">
         <t-radio-group v-model="form.sex">
            <t-radio value="0">男</t-radio>
            <t-radio value="1">女</t-radio>
         </t-radio-group>
      </t-form-item>
      <t-form-item>
      <t-button theme="primary" type="submit">保存</t-button>
      <t-button theme="danger" @click="close">关闭</t-button>
      </t-form-item>
   </t-form>
</template>

<script setup>
import { ref, watch, getCurrentInstance } from 'vue';
import { updateUserProfile } from "@/api/system/user"
import { MessagePlugin } from 'tdesign-vue-next';

const props = defineProps({
  user: {
    type: Object
  }
})

const { proxy } = getCurrentInstance()

const form = ref({})
const rules = ref({
  nickName: [{ required: true, message: "用户昵称不能为空", trigger: "blur" }],
  email: [{ required: true, message: "邮箱地址不能为空", trigger: "blur" }, { email: true, message: "请输入正确的邮箱地址", trigger: ["blur", "change"] }],
  phonenumber: [{ required: true, message: "手机号码不能为空", trigger: "blur" }, { pattern: /^1[3|4|5|6|7|8|9][0-9]\d{8}$/, message: "请输入正确的手机号码", trigger: "blur" }],
})

/** 提交按钮 */
function submit({ validateResult }) {
  if (validateResult === true) {
    updateUserProfile(form.value).then(response => {
      MessagePlugin.success("修改成功")
      props.user.phonenumber = form.value.phonenumber
      props.user.email = form.value.email
    })
  }
}

/** 关闭按钮 */
function close() {
  proxy.$tab.closePage()
}

// 回显当前登录用户信息
watch(() => props.user, user => {
  if (user) {
    form.value = { nickName: user.nickName, phonenumber: user.phonenumber, email: user.email, sex: user.sex }
  }
},{ immediate: true })
</script>
