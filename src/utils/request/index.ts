// axios配置  可自行根据项目进行更改，只需更改该文件即可，其他文件可以不动
import type { AxiosInstance } from 'axios';
import isString from 'lodash/isString';
import merge from 'lodash/merge';
import { MessagePlugin, LoadingPlugin } from 'tdesign-vue-next';
import router from '@/router';
import { saveAs } from 'file-saver';
import { blobValidate } from '@/utils/ruoyi';

import { ContentTypeEnum } from '@/constants';
import { useUserStore } from '@/store';

import { VAxios } from './Axios';
import type { AxiosTransform, CreateAxiosOptions } from './AxiosTransform';
import { formatRequestDate, joinTimestamp, setObjToUrlParams } from './utils';

const env = import.meta.env.MODE || 'development';

// 如果是mock模式 或 启用直连代理 就不配置host 会走本地Mock拦截 或 Vite 代理
const host = env === 'mock' || import.meta.env.VITE_IS_REQUEST_PROXY === 'true' ? '' : import.meta.env.VITE_API_URL;

// 数据处理，方便区分多种处理方式
const transform: AxiosTransform = {
  // 处理请求数据。如果数据不是预期格式，可直接抛出错误
  transformRequestHook: (res, options) => {
    const { isTransformResponse, isReturnNativeResponse } = options;

    // 如果204无内容直接返回
    const method = res.config.method?.toLowerCase();
    if (res.status === 204 && ['put', 'patch', 'delete'].includes(method)) {
      return res as any;
    }

    // 是否返回原生响应头 比如：需要获取响应头时使用该属性
    if (isReturnNativeResponse) {
      return res as any;
    }
    // 不进行任何处理，直接返回
    // 用于页面代码可能需要直接获取code，data，message这些信息时开启
    if (!isTransformResponse) {
      return res.data as any;
    }

    // 错误的时候返回
    const { data } = res;
    if (!data) {
      // return null or throw specific error
      if (res.status === 200) {
        return res as any;
      }
      throw new Error('请求接口错误: 返回数据为空');
    }

    // Check if response is HTML (proxy error)
    if (typeof data === 'string' && (data as string).includes('<!DOCTYPE html>')) {
      console.error('Received HTML response:', data);
      throw new Error('请求失败: 收到HTML响应，可能是代理配置错误或后端未启动');
    }

    //  这里 code为 后台统一的字段，需要在 types.ts内修改为项目自己的接口返回格式
    const { code, msg } = data;

    // 这里逻辑可以根据项目进行修改
    const hasSuccess = data && code === 200;
    if (hasSuccess) {
      return data as any;
    }

    if (code === undefined) {
      // If code is missing but data seems valid (e.g. blob or other format)
      if (data instanceof Blob || data instanceof ArrayBuffer) {
        return data as any;
      }
      console.warn('Response missing code:', data);
      // Try to return data anyway if it looks like a valid object, otherwise throw
      // For RuoYi, we expect code.
      throw new Error('接口返回格式错误: 缺少code字段');
    }

    if (code === 401) {
      const userStore = useUserStore();
      userStore.logout();
      router.push('/login');
      throw new Error('无效的会话，或者会话已过期，请重新登录。');
    } else if (code === 500) {
      MessagePlugin.error(msg || '系统错误');
      throw new Error(msg || '系统错误');
    } else if (code === 601) {
      MessagePlugin.warning(msg || '警告');
      throw new Error(msg || '警告');
    } else if (code !== 200) {
      MessagePlugin.error(msg || '未知错误');
      throw new Error(msg || '未知错误');
    }

    return data as any;
  },

  // 请求前处理配置
  beforeRequestHook: (config, options) => {
    const { apiUrl, isJoinPrefix, urlPrefix, joinParamsToUrl, formatDate, joinTime = true } = options;

    // 添加接口前缀
    if (isJoinPrefix && urlPrefix && isString(urlPrefix)) {
      config.url = `${urlPrefix}${config.url}`;
    }

    // 将baseUrl拼接
    if (apiUrl && isString(apiUrl)) {
      config.url = `${apiUrl}${config.url}`;
    }
    const params = config.params || {};
    const data = config.data || false;

    if (formatDate && data && !isString(data)) {
      formatRequestDate(data);
    }
    if (config.method?.toUpperCase() === 'GET') {
      if (!isString(params)) {
        // 给 get 请求加上时间戳参数，避免从缓存中拿数据。
        config.params = Object.assign(params || {}, joinTimestamp(joinTime, false));
      } else {
        // 兼容restful风格
        config.url = `${config.url + params}${joinTimestamp(joinTime, true)}`;
        config.params = undefined;
      }
    } else if (!isString(params)) {
      if (formatDate) {
        formatRequestDate(params);
      }
      if (
        Reflect.has(config, 'data') &&
        config.data &&
        (Object.keys(config.data).length > 0 || data instanceof FormData)
      ) {
        config.data = data;
        config.params = params;
      } else {
        // 非GET请求如果没有提供data，则将params视为data
        config.data = params;
        config.params = undefined;
      }
      if (joinParamsToUrl) {
        config.url = setObjToUrlParams(config.url as string, { ...config.params, ...config.data });
      }
    } else {
      // 兼容restful风格
      config.url += params;
      config.params = undefined;
    }
    return config;
  },

    // 请求拦截器处理
    requestInterceptors: (config, options) => {
      // 请求之前处理config
      const userStore = useUserStore();
      const { token } = userStore;

      // Support RuoYi's isToken: false header
      // @ts-ignore
      const isTokenHeader = config.headers?.isToken === false;
      const withTokenOption = (config as Recordable)?.requestOptions?.withToken !== false;

      if (token && withTokenOption && !isTokenHeader) {
        // jwt token
        const authScheme = options.authenticationScheme;
        if (authScheme === 'Bearer' && token.startsWith('Bearer ')) {
          (config as Recordable).headers.Authorization = token;
        } else {
          (config as Recordable).headers.Authorization = authScheme ? `${authScheme} ${token}` : token;
        }
      }
      return config;
    },  // 响应拦截器处理
  responseInterceptors: (res) => {
    console.log('Response:', res.config.url, res);
    return res;
  },

  // 响应错误处理
  responseInterceptorsCatch: (error: any, instance: AxiosInstance) => {
    console.error('Request Error:', error);
    const { config } = error;
    if (!config || !config.requestOptions.retry) return Promise.reject(error);

    config.retryCount = config.retryCount || 0;

    if (config.retryCount >= config.requestOptions.retry.count) return Promise.reject(error);

    config.retryCount += 1;

    const backoff = new Promise((resolve) => {
      setTimeout(() => {
        resolve(config);
      }, config.requestOptions.retry.delay || 1);
    });
    config.headers = { ...config.headers, 'Content-Type': ContentTypeEnum.Json };
    return backoff.then((config) => instance.request(config));
  },
};

function createAxios(opt?: Partial<CreateAxiosOptions>) {
  return new VAxios(
    merge(
      <CreateAxiosOptions>{
        // https://developer.mozilla.org/en-US/docs/Web/HTTP/Authentication#authentication_schemes
        // 例如: authenticationScheme: 'Bearer'
        authenticationScheme: 'Bearer',
        // 超时
        timeout: 10 * 1000,
        // 携带Cookie
        withCredentials: true,
        // 头信息
        headers: { 'Content-Type': ContentTypeEnum.Json },
        // 数据处理方式
        transform,
        // 配置项，下面的选项都可以在独立的接口请求中覆盖
        requestOptions: {
          // 接口地址
          apiUrl: host,
          // 是否自动添加接口前缀
          isJoinPrefix: true,
          // 接口前缀
          // 例如: https://www.baidu.com/api
          // urlPrefix: '/api'
          urlPrefix: import.meta.env.VITE_API_URL_PREFIX,
          // 是否返回原生响应头 比如：需要获取响应头时使用该属性
          isReturnNativeResponse: false,
          // 需要对返回数据进行处理
          isTransformResponse: true,
          // post请求的时候添加参数到url
          joinParamsToUrl: false,
          // 格式化提交参数时间
          formatDate: true,
          // 是否加入时间戳
          joinTime: true,
          // 是否忽略请求取消令牌
          // 如果启用，则重复请求时不进行处理
          // 如果禁用，则重复请求时会取消当前请求
          ignoreCancelToken: true,
          // 是否携带token
          withToken: true,
          // 重试
          retry: {
            count: 0,
            delay: 1000,
          },
        },
      },
      opt || {},
    ),
  );
}

const vAxios = createAxios();

// Define request as a function that calls vAxios.request to support request({...}) usage
const request: any = (config: any, options?: any) => {
  return vAxios.request(config, options);
};

// Bind methods from vAxios to request function to maintain compatibility with request.get(...) usage
const methods = ['get', 'post', 'put', 'delete', 'patch', 'upload', 'request', 'configAxios', 'setHeader', 'getAxios'];
methods.forEach((method) => {
  if ((vAxios as any)[method]) {
    request[method] = (vAxios as any)[method].bind(vAxios);
  }
});

export { request };
export default request;

export function download(url: string, params: any, filename: string, config: any) {
  const downloadLoadingInstance = LoadingPlugin({ text: '正在下载数据，请稍候', fullscreen: true, attach: 'body' });
  return request
    .post({
      url,
      data: params,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      responseType: 'blob',
      ...config,
    })
    .then(async (data: any) => {
      const isBlob = blobValidate(data);
      if (isBlob) {
        const blob = new Blob([data]);
        saveAs(blob, filename);
      } else {
        const resText = await data.text();
        const rspObj = JSON.parse(resText);
        const errMsg = rspObj.msg || '下载失败';
        MessagePlugin.error(errMsg);
      }
      downloadLoadingInstance.hide();
    })
    .catch((r: any) => {
      console.error(r);
      MessagePlugin.error('下载文件出现错误，请联系管理员！');
      downloadLoadingInstance.hide();
    });
}
