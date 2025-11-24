<template>
  <!-- 创建表 -->
  <t-dialog header="创建表" v-model:visible="visible" width="800px" top="5vh" :footer="false">
    <div style="margin-bottom: 10px;">创建表语句(支持多个建表语句)：</div>
    <t-textarea
      v-model="content"
      placeholder="请输入文本"
      :autosize="{ minRows: 10, maxRows: 10 }"
    />
    <div class="dialog-footer" style="text-align: right; margin-top: 20px;">
      <t-button theme="primary" @click="handleImportTable">确 定</t-button>
      <t-button theme="default" @click="visible = false">取 消</t-button>
    </div>
  </t-dialog>
</template>

<script setup>
import { createTable } from "@/api/tool/gen"
import { MessagePlugin } from 'tdesign-vue-next';

const visible = ref(false)
const content = ref("")
const { proxy } = getCurrentInstance()
const emit = defineEmits(["ok"])

/** 显示弹框 */
function show() {
  visible.value = true
}

/** 导入按钮操作 */
function handleImportTable() {
  if (content.value === "") {
    MessagePlugin.error("请输入建表语句")
    return
  }
  createTable({ sql: content.value }).then(res => {
    MessagePlugin.success(res.msg)
    if (res.code === 200) {
      visible.value = false
      emit("ok")
    }
  })
}

defineExpose({
  show,
})
</script>
