import cloneDeep from 'lodash/cloneDeep';

import type { RouteItem } from '@/api/model/permissionModel';
import {
  BLANK_LAYOUT,
  EXCEPTION_COMPONENT,
  IFRAME,
  LAYOUT,
  PAGE_NOT_FOUND_ROUTE,
  PARENT_LAYOUT,
} from '@/utils/route/constant';

// 动态从包内引入单个Icon,如果没有网络环境可以使用这种方式 但是会导致产物存在多个chunk
// const iconsPath = import.meta.glob('../../../node_modules/tdesign-icons-vue-next/esm/components/*.js');

// async function getMenuIcon(iconName: string): Promise<string> {
//   const RenderIcon = iconsPath[`../../../node_modules/tdesign-icons-vue-next/esm/components/${iconName}.js`];

//   const Icon = await RenderIcon();
//   return shallowRef(Icon.default);
// }

const LayoutMap = new Map<string, () => Promise<typeof import('*.vue')>>();

LayoutMap.set('LAYOUT', LAYOUT);
LayoutMap.set('BLANK', BLANK_LAYOUT);
LayoutMap.set('IFRAME', IFRAME);
LayoutMap.set('PARENTVIEW', PARENT_LAYOUT);
LayoutMap.set('INNERLINK', IFRAME);

let dynamicViewsModules: Record<string, () => Promise<Recordable>>;

// 动态引入路由组件
function asyncImportRoute(routes: RouteItem[] | undefined) {
  dynamicViewsModules = dynamicViewsModules || import.meta.glob('../../pages/**/*.vue');
  if (!routes) return;

  routes.forEach(async (item) => {
    const { component, name } = item;
    const { children } = item;

    if (component) {
      const layoutFound = LayoutMap.get(component.toUpperCase());
      if (layoutFound) {
        item.component = layoutFound;
      } else {
        item.component = dynamicImport(dynamicViewsModules, component);
      }
    } else if (name) {
      item.component = PARENT_LAYOUT;
    }

    // 动态从包内引入单个Icon,如果没有网络环境可以使用这种方式 但是会导致产物存在多个chunk
    // if (item.meta.icon) item.meta.icon = await getMenuIcon(item.meta.icon);

    children && asyncImportRoute(children);
  });
}

function dynamicImport(dynamicViewsModules: Record<string, () => Promise<Recordable>>, component: string) {
  const keys = Object.keys(dynamicViewsModules);
  const matchKeys = keys.filter((key) => {
    const k = key.replace('../../pages', '');
    const startFlag = component.startsWith('/');
    const endFlag = component.endsWith('.vue') || component.endsWith('.tsx');
    const startIndex = startFlag ? 0 : 1;
    const lastIndex = endFlag ? k.length : k.lastIndexOf('.');
    return k.substring(startIndex, lastIndex) === component;
  });
  if (matchKeys?.length === 1) {
    const matchKey = matchKeys[0];
    return dynamicViewsModules[matchKey];
  }
  if (matchKeys?.length > 1) {
    console.warn(
      'Please do not create `.vue` and `.TSX` files with the same file name in the same hierarchical directory under the views folder. This will cause dynamic introduction failure',
    );
  } else {
    console.warn(`Can't find ${component} in pages folder`);
    console.log('Available keys:', keys); // Debug log
  }
  return EXCEPTION_COMPONENT;
}

// 将背景对象变成路由对象
export function transformObjectToRoute<T = RouteItem>(routeList: RouteItem[]): T[] {
  if (!routeList) return [] as unknown as T[];
  // Initialize dynamicViewsModules if not already done
  dynamicViewsModules = dynamicViewsModules || import.meta.glob('../../pages/**/*.vue');

  routeList.forEach((route) => {
    const component = route.component as string;

    // Ensure root paths start with /
    if (route.path && !route.path.startsWith('/') && !isHttp(route.path)) {
      route.path = `/${route.path}`;
    }

    if (component) {
      const layoutFound = LayoutMap.get(component.toUpperCase());
      if (layoutFound) {
        route.component = layoutFound;
      } else {
        route.component = dynamicImport(dynamicViewsModules, component);
      }
    } else {
      // Instead of throwing, we can set a default or log a warning
      console.warn('Route component is undefined for route:', route.name);
      route.component = EXCEPTION_COMPONENT;
    }

    if (route.children) {
      asyncImportRoute(route.children);
    }
  });

  return [...routeList, PAGE_NOT_FOUND_ROUTE] as unknown as T[];
}

function isHttp(path: string) {
  return /^(http|https):/i.test(path);
}

export function filterHttpRoutes(routes: RouteItem[]): RouteItem[] {
  const res: RouteItem[] = [];
  routes.forEach((route) => {
    const tmp = { ...route };
    if (isHttp(tmp.path)) {
      return;
    }
    if (tmp.children) {
      tmp.children = filterHttpRoutes(tmp.children);
    }
    res.push(tmp);
  });
  return res;
}
