<template>
  <div>
    <template v-for="(item, index) in options" :key="item.value">
      <template v-if="values.includes(String(item.value))">
        <span
          v-if="!item.elTagType && !item.elTagClass"
          :class="item.elTagClass"
        >{{ item.label + " " }}</span>
        <t-tag
          v-else
          :theme="getTheme(item.elTagType)"
          :class="item.elTagClass"
          variant="light"
        >{{ item.label + " " }}</t-tag>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, PropType } from 'vue';

const props = defineProps({
  options: {
    type: Array as PropType<any[]>,
    default: null,
  },
  value: [Number, String, Array],
  showValue: {
    type: Boolean,
    default: true,
  },
  separator: {
    type: String,
    default: ",",
  }
})

const values = computed(() => {
  if (props.value === null || typeof props.value === 'undefined' || props.value === '') return []
  return Array.isArray(props.value) ? props.value.map(item => '' + item) : String(props.value).split(props.separator)
})

function getTheme(type: string) {
  if (type === 'danger') return 'danger';
  if (type === 'success') return 'success';
  if (type === 'warning') return 'warning';
  if (type === 'info') return 'default';
  return 'primary';
}
</script>

<style scoped>
.t-tag + .t-tag {
  margin-left: 10px;
}
</style>
