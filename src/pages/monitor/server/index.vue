<template>
  <div class="app-container">
    <t-row :gutter="10">
      <t-col :span="6" class="card-box">
        <t-card title="CPU" :bordered="false">
          <template #header>
            <t-icon name="cpu" style="vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">CPU</span>
          </template>
          <t-table
            :data="cpuData"
            :columns="cpuColumns"
            :bordered="true"
            size="small"
            :show-header="true"
          />
        </t-card>
      </t-col>

      <t-col :span="6" class="card-box">
        <t-card title="内存" :bordered="false">
          <template #header>
            <t-icon name="chart-pie" style="vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">内存</span>
          </template>
          <t-table
            :data="memData"
            :columns="memColumns"
            :bordered="true"
            size="small"
            :show-header="true"
          >
            <template #mem="{ row }">
              <span :class="{'text-danger': row.mem > 80 && row.attribute === '使用率'}">{{ row.mem }}</span>
            </template>
            <template #jvm="{ row }">
              <span :class="{'text-danger': row.jvm > 80 && row.attribute === '使用率'}">{{ row.jvm }}</span>
            </template>
          </t-table>
        </t-card>
      </t-col>

      <t-col :span="12" class="card-box" style="margin-top: 10px;">
        <t-card title="服务器信息" :bordered="false">
          <template #header>
            <t-icon name="desktop" style="vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">服务器信息</span>
          </template>
          <t-descriptions :column="2" bordered>
            <t-descriptions-item label="服务器名称">{{ server.sys?.computerName }}</t-descriptions-item>
            <t-descriptions-item label="操作系统">{{ server.sys?.osName }}</t-descriptions-item>
            <t-descriptions-item label="服务器IP">{{ server.sys?.computerIp }}</t-descriptions-item>
            <t-descriptions-item label="系统架构">{{ server.sys?.osArch }}</t-descriptions-item>
          </t-descriptions>
        </t-card>
      </t-col>

      <t-col :span="12" class="card-box" style="margin-top: 10px;">
        <t-card title="Java虚拟机信息" :bordered="false">
          <template #header>
            <t-icon name="logo-java" style="vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">Java虚拟机信息</span>
          </template>
          <t-descriptions :column="2" bordered>
            <t-descriptions-item label="Java名称">{{ server.jvm?.name }}</t-descriptions-item>
            <t-descriptions-item label="Java版本">{{ server.jvm?.version }}</t-descriptions-item>
            <t-descriptions-item label="启动时间">{{ server.jvm?.startTime }}</t-descriptions-item>
            <t-descriptions-item label="运行时长">{{ server.jvm?.runTime }}</t-descriptions-item>
            <t-descriptions-item label="安装路径" :span="2">{{ server.jvm?.home }}</t-descriptions-item>
            <t-descriptions-item label="项目路径" :span="2">{{ server.sys?.userDir }}</t-descriptions-item>
            <t-descriptions-item label="运行参数" :span="2">{{ server.jvm?.inputArgs }}</t-descriptions-item>
          </t-descriptions>
        </t-card>
      </t-col>

      <t-col :span="12" class="card-box" style="margin-top: 10px;">
        <t-card title="磁盘状态" :bordered="false">
          <template #header>
            <t-icon name="save" style="vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">磁盘状态</span>
          </template>
          <t-table
            :data="server.sysFiles"
            :columns="diskColumns"
            :bordered="true"
            size="small"
            row-key="dirName"
          >
            <template #usage="{ row }">
              <span :class="{'text-danger': row.usage > 80}">{{ row.usage }}%</span>
            </template>
          </t-table>
        </t-card>
      </t-col>
    </t-row>
  </div>
</template>

<script setup>
import { ref, getCurrentInstance, computed } from 'vue';
import { getServer } from '@/api/monitor/server'
import { LoadingPlugin } from 'tdesign-vue-next';

const server = ref({})
const { proxy } = getCurrentInstance()

const cpuColumns = [
  { colKey: 'attribute', title: '属性', align: 'center' },
  { colKey: 'value', title: '值', align: 'center' }
]

const cpuData = computed(() => {
  if (!server.value.cpu) return []
  return [
    { attribute: '核心数', value: server.value.cpu.cpuNum },
    { attribute: '用户使用率', value: server.value.cpu.used + '%' },
    { attribute: '系统使用率', value: server.value.cpu.sys + '%' },
    { attribute: '当前空闲率', value: server.value.cpu.free + '%' }
  ]
})

const memColumns = [
  { colKey: 'attribute', title: '属性', align: 'center' },
  { colKey: 'mem', title: '内存', align: 'center', cell: 'mem' },
  { colKey: 'jvm', title: 'JVM', align: 'center', cell: 'jvm' }
]

const memData = computed(() => {
  if (!server.value.mem || !server.value.jvm) return []
  return [
    { attribute: '总内存', mem: server.value.mem.total + 'G', jvm: server.value.jvm.total + 'M' },
    { attribute: '已用内存', mem: server.value.mem.used + 'G', jvm: server.value.jvm.used + 'M' },
    { attribute: '剩余内存', mem: server.value.mem.free + 'G', jvm: server.value.jvm.free + 'M' },
    { attribute: '使用率', mem: server.value.mem.usage + '%', jvm: server.value.jvm.usage + '%' }
  ]
})

const diskColumns = [
  { colKey: 'dirName', title: '盘符路径', align: 'center', ellipsis: true },
  { colKey: 'sysTypeName', title: '文件系统', align: 'center', ellipsis: true },
  { colKey: 'typeName', title: '盘符类型', align: 'center', ellipsis: true },
  { colKey: 'total', title: '总大小', align: 'center' },
  { colKey: 'free', title: '可用大小', align: 'center' },
  { colKey: 'used', title: '已用大小', align: 'center' },
  { colKey: 'usage', title: '已用百分比', align: 'center', cell: 'usage' }
]

function getList() {
  const loadingAttachInstance = LoadingPlugin({ attach: 'body', fullscreen: true, text: '正在加载服务监控数据，请稍候！' });
  getServer().then(response => {
    server.value = response.data
    loadingAttachInstance.hide()
  }).catch(() => {
    loadingAttachInstance.hide()
  })
}

getList()
</script>

<style scoped>
.text-danger {
  color: #ff4d4f;
}
</style>
