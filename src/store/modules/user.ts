import { defineStore } from 'pinia';

import { usePermissionStore } from '@/store';
import type { UserInfo } from '@/types/interface';
import { login, getInfo, logout } from '@/api/login';

const InitUserInfo: UserInfo = {
  name: '', // 用户名，用于展示在页面右上角头像处
  roles: [], // 前端权限模型使用 如果使用请配置modules/permission-fe.ts使用
};

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '', // 默认token不走权限
    userInfo: { ...InitUserInfo },
  }),
  getters: {
    roles: (state) => {
      return state.userInfo?.roles;
    },
    permissions: (state) => {
      return (state.userInfo as any)?.permissions || [];
    },
  },
  actions: {
    async login(userInfo: Record<string, unknown>) {
      const res = await login(userInfo);
      if (res.code === 200) {
        this.token = res.token;
        localStorage.setItem('token', res.token);
      } else {
        throw res;
      }
    },
    async getUserInfo() {
      const res = await getInfo();
      const { user, roles, permissions } = res;
      this.userInfo = {
        name: user.userName,
        roles: roles && roles.length > 0 ? roles : ['ROLE_DEFAULT'],
        // @ts-ignore
        permissions,
        ...user,
      };
    },
    async logout() {
      await logout();
      this.token = '';
      this.userInfo = { ...InitUserInfo };
      localStorage.removeItem('token');
    },
  },
  persist: {
    afterRestore: () => {
      const permissionStore = usePermissionStore();
      permissionStore.initRoutes();
    },
    key: 'user',
    paths: ['token'],
  },
});

export default useUserStore;
