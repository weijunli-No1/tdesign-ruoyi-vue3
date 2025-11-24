# TDesign RuoYi Vue3

## 项目介绍

本项目是基于 [RuoYi-Vue3](https://gitee.com/y_project/RuoYi-Vue3) 的前端重构版本。核心工作是将原本的 **Element Plus** UI 组件库全面替换为腾讯开源的 **[TDesign Vue Next](https://tdesign.tencent.com/vue-next/overview)**，旨在提供更现代化的企业级后台管理系统 UI 体验。

## 已完成改造

### 1. UI 框架替换
- 全局引入 `tdesign-vue-next`。
- 替换了通用的布局组件、图标库 (`tdesign-icons-vue-next`)。
- 封装了适配 TDesign 的通用组件（如分页、字典标签等）。

### 2. 模块重构
已完成以下核心模块的 TDesign 风格化改造：

*   **系统管理 (System)**
    *   用户管理 (User) & 个人中心 (Profile)
    *   角色管理 (Role)
    *   菜单管理 (Menu)
    *   部门管理 (Dept)
    *   岗位管理 (Post)
    *   字典管理 (Dict)
    *   参数设置 (Config)
    *   通知公告 (Notice)
    *   日志管理 (操作日志、登录日志)

*   **系统监控 (Monitor)**
    *   在线用户 (Online)
    *   定时任务 (Job)
    *   服务监控 (Server) - 使用 `t-descriptions` 和 `t-card` 重构
    *   缓存监控 (Cache) - 包括缓存列表与详细信息
    *   Druid 监控 (集成 IFrame)

*   **系统工具 (Tool)**
    *   代码生成 (Gen) - 表格预览、编辑、导入等功能适配
    *   系统接口 (Swagger)

### 3. 组件映射
主要涉及以下组件的替换与适配：
- `el-table` -> `t-table` (支持树形数据、多选、自定义列)
- `el-form` -> `t-form` (表单验证、布局)
- `el-dialog` -> `t-dialog` (弹窗交互)
- `el-card` -> `t-card` (卡片布局)
- `el-pagination` -> `t-pagination`
- `el-upload` -> `t-upload`
- `el-date-picker` -> `t-date-range-picker` / `t-date-picker`

## 后端依赖

本项目仅包含前端代码，**必须配合 RuoYi-Vue3 后端服务使用**。

### 后端启动说明
1.  获取 [RuoYi-Vue3](https://gitee.com/y_project/RuoYi-Vue3) 后端代码。
2.  导入数据库脚本 (`ry_202xxxxx.sql` 和 `quartz.sql`)。
3.  修改 `application.yml` 中的数据库连接配置。
4.  启动后端服务（默认端口 `8080`）。

### 前端配置
在 `.env.development` 文件中配置后端接口地址：

```env
# 页面标题
VITE_APP_TITLE = TDesign RuoYi

# 开发环境配置
VITE_APP_ENV = 'development'

# RuoYi-Vue3 管理系统/开发环境
VITE_APP_BASE_API = '/dev-api'

# 路由懒加载
VITE_CLIPPATH = 
```

确保 `vite.config.ts` 中的代理配置指向正确的后端地址：

```ts
server: {
  proxy: {
    '/dev-api': {
      target: 'http://localhost:8080',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/dev-api/, '')
    }
  }
}
```

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发环境
npm run dev

# 构建生产环境
npm run build
```

## 贡献与反馈

欢迎提交 Issue 或 Pull Request 帮助完善 TDesign 版本的适配工作。
