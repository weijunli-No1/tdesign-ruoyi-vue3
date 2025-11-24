import { request } from '@/utils/request';

const Api = {
  Login: '/login',
  Logout: '/logout',
  GetInfo: '/getInfo',
  GetCodeImg: '/captchaImage',
};

export function login(data: any) {
  return request.post({
    url: Api.Login,
    data,
    headers: {
      isToken: false,
    },
  });
}

export function getInfo() {
  return request.get({
    url: Api.GetInfo,
  });
}

export function logout() {
  return request.post({
    url: Api.Logout,
  });
}

export function getCodeImg() {
  return request.get({
    url: Api.GetCodeImg,
    headers: {
      isToken: false,
    },
    timeout: 20000,
  });
}
