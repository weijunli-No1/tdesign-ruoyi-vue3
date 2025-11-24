import { MessagePlugin, DialogPlugin, NotifyPlugin, LoadingPlugin } from 'tdesign-vue-next';

let loadingInstance

export default {
  // 消息提示
  msg(content) {
    MessagePlugin.info(content)
  },
  // 错误消息
  msgError(content) {
    MessagePlugin.error(content)
  },
  // 成功消息
  msgSuccess(content) {
    MessagePlugin.success(content)
  },
  // 警告消息
  msgWarning(content) {
    MessagePlugin.warning(content)
  },
  // 弹出提示
  alert(content) {
    DialogPlugin.alert({ header: "系统提示", body: content })
  },
  // 错误提示
  alertError(content) {
    DialogPlugin.alert({ header: "系统提示", body: content, theme: 'error' })
  },
  // 成功提示
  alertSuccess(content) {
    DialogPlugin.alert({ header: "系统提示", body: content, theme: 'success' })
  },
  // 警告提示
  alertWarning(content) {
    DialogPlugin.alert({ header: "系统提示", body: content, theme: 'warning' })
  },
  // 通知提示
  notify(content) {
    NotifyPlugin.info({ title: '系统提示', content: content })
  },
  // 错误通知
  notifyError(content) {
    NotifyPlugin.error({ title: '系统提示', content: content })
  },
  // 成功通知
  notifySuccess(content) {
    NotifyPlugin.success({ title: '系统提示', content: content })
  },
  // 警告通知
  notifyWarning(content) {
    NotifyPlugin.warning({ title: '系统提示', content: content })
  },
  // 确认窗体
  confirm(content) {
    return new Promise((resolve, reject) => {
      const confirmDia = DialogPlugin.confirm({
        header: "系统提示",
        body: content,
        theme: "warning",
        onConfirm: () => {
          resolve(true)
          confirmDia.hide()
        },
        onCancel: () => {
          reject(false)
          confirmDia.hide()
        }
      })
    })
  },
  // 提交内容
  prompt(content) {
    // TDesign doesn't have a built-in prompt dialog like Element Plus.
    // We can implement a custom dialog or use a simple window.prompt for now as fallback,
    // or construct a DialogPlugin with an input.
    // For better UX, let's try to use DialogPlugin with a render function or slot if possible,
    // but DialogPlugin is imperative.
    // Let's use a simple implementation for now or throw error if not critical.
    // Or better, return a promise that resolves with input value.
    // Since TDesign DialogPlugin doesn't support input easily in imperative call,
    // I will use a workaround or just window.prompt for now to avoid complex setup.
    // But window.prompt is ugly.
    // Let's try to use a custom component approach if I had time, but for now:
    return new Promise((resolve, reject) => {
       // Simplified prompt
       const val = window.prompt(content);
       if (val !== null) {
         resolve({ value: val, action: 'confirm' })
       } else {
         reject({ action: 'cancel' })
       }
    })
  },
  // 打开遮罩层
  loading(content) {
    loadingInstance = LoadingPlugin({
      fullscreen: true,
      attach: 'body',
      text: content,
      showOverlay: true
    })
  },
  // 关闭遮罩层
  closeLoading() {
    if (loadingInstance) {
      loadingInstance.hide()
    }
  }
}
