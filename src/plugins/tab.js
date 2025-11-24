import { useTabsRouterStore } from '@/store/modules/tabs-router'
import router from '@/router'

export default {
  // 刷新当前tab页签
  refreshPage(obj) {
    const tabsRouterStore = useTabsRouterStore()
    const { path } = router.currentRoute.value
    const routeIdx = tabsRouterStore.tabRouters.findIndex(route => route.path === path)
    if (routeIdx !== -1) {
      tabsRouterStore.toggleTabRouterAlive(routeIdx)
    }
  },
  // 关闭当前tab页签，打开新页签
  closeOpenPage(obj) {
    const tabsRouterStore = useTabsRouterStore()
    const currentRoute = router.currentRoute.value
    const routeIdx = tabsRouterStore.tabRouters.findIndex(route => route.path === currentRoute.path)
    if (routeIdx !== -1) {
      tabsRouterStore.subtractCurrentTabRouter({ routeIdx, ...currentRoute })
    }
    if (obj !== undefined) {
      return router.push(obj)
    }
  },
  // 关闭指定tab页签
  closePage(obj) {
    const tabsRouterStore = useTabsRouterStore()
    if (obj === undefined) {
      const currentRoute = router.currentRoute.value
      const routeIdx = tabsRouterStore.tabRouters.findIndex(route => route.path === currentRoute.path)
      if (routeIdx !== -1) {
        tabsRouterStore.subtractCurrentTabRouter({ routeIdx, ...currentRoute })
        const latestView = tabsRouterStore.tabRouters.slice(-1)[0]
        if (latestView) {
          return router.push(latestView.path)
        }
        return router.push('/')
      }
    } else {
      const path = obj.path || obj
      const routeIdx = tabsRouterStore.tabRouters.findIndex(route => route.path === path)
      if (routeIdx !== -1) {
        tabsRouterStore.subtractCurrentTabRouter({ routeIdx, ...tabsRouterStore.tabRouters[routeIdx] })
      }
    }
  },
  // 关闭所有tab页签
  closeAllPage() {
    const tabsRouterStore = useTabsRouterStore()
    tabsRouterStore.removeTabRouterList()
    router.push('/')
  },
  // 关闭左侧tab页签
  closeLeftPage(obj) {
    const tabsRouterStore = useTabsRouterStore()
    const route = obj || router.currentRoute.value
    const routeIdx = tabsRouterStore.tabRouters.findIndex(r => r.path === route.path)
    if (routeIdx !== -1) {
      tabsRouterStore.subtractTabRouterAhead({ routeIdx, ...route })
    }
  },
  // 关闭右侧tab页签
  closeRightPage(obj) {
    const tabsRouterStore = useTabsRouterStore()
    const route = obj || router.currentRoute.value
    const routeIdx = tabsRouterStore.tabRouters.findIndex(r => r.path === route.path)
    if (routeIdx !== -1) {
      tabsRouterStore.subtractTabRouterBehind({ routeIdx, ...route })
    }
  },
  // 关闭其他tab页签
  closeOtherPage(obj) {
    const tabsRouterStore = useTabsRouterStore()
    const route = obj || router.currentRoute.value
    const routeIdx = tabsRouterStore.tabRouters.findIndex(r => r.path === route.path)
    if (routeIdx !== -1) {
      tabsRouterStore.subtractTabRouterOther({ routeIdx, ...route })
    }
  },
  // 打开tab页签
  openPage(title, url, params) {
    return router.push({ path: url, query: params })
  },
  // 修改tab页签
  updatePage(obj) {
    // Not supported
  }
}
