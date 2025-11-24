<template>
  <div class="top-right-btn" :style="style">
    <t-row>
      <t-tooltip :content="showSearch ? '隐藏搜索' : '显示搜索'" placement="top" v-if="search">
        <t-button shape="circle" variant="text" @click="toggleSearch()">
          <template #icon><t-icon name="search" /></template>
        </t-button>
      </t-tooltip>
      <t-tooltip content="刷新" placement="top">
        <t-button shape="circle" variant="text" @click="refresh()">
          <template #icon><t-icon name="refresh" /></template>
        </t-button>
      </t-tooltip>
      <t-tooltip content="显隐列" placement="top" v-if="Object.keys(columns).length > 0">
        <t-dropdown :min-column-width="112" trigger="click" :hide-after-item-click="false">
          <t-button shape="circle" variant="text">
            <template #icon><t-icon name="menu" /></template>
          </t-button>
          <template #dropdown>
            <t-dropdown-menu>
              <t-dropdown-item>
                <t-checkbox :indeterminate="isIndeterminate" v-model="isChecked" @change="toggleCheckAll">列展示</t-checkbox>
              </t-dropdown-item>
              <t-divider style="margin: 4px 0" />
              <template v-for="(item, key) in columns" :key="key">
                <t-dropdown-item>
                  <t-checkbox v-model="item.visible" :label="item.label" />
                </t-dropdown-item>
              </template>
            </t-dropdown-menu>
          </template>
        </t-dropdown>
      </t-tooltip>
    </t-row>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps({
  /* 是否显示检索条件 */
  showSearch: {
    type: Boolean,
    default: true
  },
  /* 显隐列信息（数组格式、对象格式） */
  columns: {
    type: [Array, Object] as any,
    default: () => ({})
  },
  /* 是否显示检索图标 */
  search: {
    type: Boolean,
    default: true
  },
  /* 右外边距 */
  gutter: {
    type: Number,
    default: 10
  },
})

const emits = defineEmits(['update:showSearch', 'queryTable'])

const style = computed(() => {
  const ret: any = {}
  if (props.gutter) {
    ret.marginRight = `${props.gutter / 2}px`
  }
  return ret
})

// 是否全选/半选 状态
const isChecked = computed({
  get: () => Array.isArray(props.columns) ? props.columns.every(col => col.visible) : Object.values(props.columns).every((col: any) => col.visible),
  set: () => {}
})
const isIndeterminate = computed(() => Array.isArray(props.columns) ? props.columns.some((col) => col.visible) && !isChecked.value : Object.values(props.columns).some((col: any) => col.visible) && !isChecked.value)

// 搜索
function toggleSearch() {
  emits("update:showSearch", !props.showSearch)
}

// 刷新
function refresh() {
  emits("queryTable")
}

// 切换全选/反选
function toggleCheckAll() {
  const newValue = !isChecked.value
  if (Array.isArray(props.columns)) {
    props.columns.forEach((col) => (col.visible = newValue))
  } else {
    Object.values(props.columns).forEach((col: any) => (col.visible = newValue))
  }
}
</script>

<style lang='less' scoped>
.top-right-btn {
  margin-left: auto;
}
</style>
