<template>
  <t-form
    ref="form"
    class="item-container"
    :class="[`login-${type}`]"
    :data="formData"
    :rules="FORM_RULES"
    label-width="0"
    @submit="onSubmit"
  >
    <template v-if="type === 'password'">
      <t-form-item name="username">
        <t-input v-model="formData.username" size="large" :placeholder="`${t('pages.login.input.account')}`">
          <template #prefix-icon>
            <t-icon name="user" />
          </template>
        </t-input>
      </t-form-item>

      <t-form-item name="password">
        <t-input
          v-model="formData.password"
          size="large"
          :type="showPsw ? 'text' : 'password'"
          clearable
          :placeholder="`${t('pages.login.input.password')}`"
        >
          <template #prefix-icon>
            <t-icon name="lock-on" />
          </template>
          <template #suffix-icon>
            <t-icon :name="showPsw ? 'browse' : 'browse-off'" @click="showPsw = !showPsw" />
          </template>
        </t-input>
      </t-form-item>

      <t-form-item name="code" v-if="captchaEnabled">
        <div class="verify-code-container">
          <t-input v-model="formData.code" size="large" placeholder="请输入验证码" style="width: 60%">
            <template #prefix-icon>
              <t-icon name="security" />
            </template>
          </t-input>
          <div class="login-code">
            <img :src="codeUrl" @click="getCode" class="login-code-img"/>
          </div>
        </div>
      </t-form-item>

      <div class="check-container remember-pwd">
        <t-checkbox v-model="formData.rememberMe">{{ t('pages.login.remember') }}</t-checkbox>
      </div>
    </template>

    <t-form-item class="btn-container">
      <t-button block size="large" type="submit"> {{ t('pages.login.signIn') }} </t-button>
    </t-form-item>
  </t-form>
</template>
<script setup lang="ts">
import type { FormInstanceFunctions, FormRule, SubmitContext } from 'tdesign-vue-next';
import { MessagePlugin } from 'tdesign-vue-next';
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { t } from '@/locales';
import { useUserStore } from '@/store';
import { getCodeImg } from '@/api/login';

const userStore = useUserStore();

const INITIAL_DATA = {
  username: '',
  password: '',
  code: '',
  uuid: '',
  rememberMe: false,
};

const FORM_RULES: Record<string, FormRule[]> = {
  username: [{ required: true, message: t('pages.login.required.account'), type: 'error' }],
  password: [{ required: true, message: t('pages.login.required.password'), type: 'error' }],
  code: [{ required: true, message: '请输入验证码', type: 'error' }],
};

const type = ref('password');

const form = ref<FormInstanceFunctions>();
const formData = ref({ ...INITIAL_DATA });
const showPsw = ref(false);
const codeUrl = ref('');
const captchaEnabled = ref(true);

const router = useRouter();
const route = useRoute();

const getCode = () => {
  getCodeImg().then((res: any) => {
    captchaEnabled.value = res.captchaEnabled === undefined ? true : res.captchaEnabled;
    if (captchaEnabled.value) {
      codeUrl.value = 'data:image/gif;base64,' + res.img;
      formData.value.uuid = res.uuid;
    }
  });
};

onMounted(() => {
  getCode();
});

const onSubmit = async (ctx: SubmitContext) => {
  if (ctx.validateResult === true) {
    try {
      await userStore.login(formData.value);

      MessagePlugin.success(t('pages.login.loginSuccess'));
      const redirect = route.query.redirect as string;
      const redirectUrl = redirect ? decodeURIComponent(redirect) : '/dashboard';
      router.push(redirectUrl);
    } catch (e: any) {
      console.log(e);
      MessagePlugin.error(e.msg || e.message || '登录失败');
      if (captchaEnabled.value) {
        getCode();
      }
    }
  }
};
</script>
<style lang="less" scoped>
@import '../index.less';
.verify-code-container {
  display: flex;
  justify-content: space-between;
  width: 100%;
  align-items: center;
}
.login-code {
  width: 38%;
  height: 40px;
  float: right;
  img {
    cursor: pointer;
    vertical-align: middle;
    width: 100%;
    height: 100%;
  }
}
</style>
