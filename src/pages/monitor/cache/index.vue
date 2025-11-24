<template>
  <div class="app-container">
    <t-row :gutter="10">
      <t-col :span="12" class="card-box">
        <t-card title="基本信息" class="box-card">
          <template #header>
            <desktop-icon style="width: 1em; height: 1em; vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">基本信息</span>
          </template>
          <t-descriptions :column="4" bordered>
            <t-descriptions-item label="Redis版本" v-if="cache.info">{{ cache.info.redis_version }}</t-descriptions-item>
            <t-descriptions-item label="运行模式" v-if="cache.info">{{ cache.info.redis_mode == "standalone" ? "单机" : "集群" }}</t-descriptions-item>
            <t-descriptions-item label="端口" v-if="cache.info">{{ cache.info.tcp_port }}</t-descriptions-item>
            <t-descriptions-item label="客户端数" v-if="cache.info">{{ cache.info.connected_clients }}</t-descriptions-item>
            <t-descriptions-item label="运行时间(天)" v-if="cache.info">{{ cache.info.uptime_in_days }}</t-descriptions-item>
            <t-descriptions-item label="使用内存" v-if="cache.info">{{ cache.info.used_memory_human }}</t-descriptions-item>
            <t-descriptions-item label="使用CPU" v-if="cache.info">{{ parseFloat(cache.info.used_cpu_user_children).toFixed(2) }}</t-descriptions-item>
            <t-descriptions-item label="内存配置" v-if="cache.info">{{ cache.info.maxmemory_human }}</t-descriptions-item>
            <t-descriptions-item label="AOF是否开启" v-if="cache.info">{{ cache.info.aof_enabled == "0" ? "否" : "是" }}</t-descriptions-item>
            <t-descriptions-item label="RDB是否成功" v-if="cache.info">{{ cache.info.rdb_last_bgsave_status }}</t-descriptions-item>
            <t-descriptions-item label="Key数量" v-if="cache.dbSize">{{ cache.dbSize }}</t-descriptions-item>
            <t-descriptions-item label="网络入口/出口" v-if="cache.info">{{ cache.info.instantaneous_input_kbps }}kps/{{cache.info.instantaneous_output_kbps}}kps</t-descriptions-item>
          </t-descriptions>
        </t-card>
      </t-col>

      <t-col :span="6" class="card-box">
        <t-card class="box-card">
          <template #header>
            <chart-pie-icon style="width: 1em; height: 1em; vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">命令统计</span>
          </template>
          <div ref="commandstats" style="height: 420px" />
        </t-card>
      </t-col>

      <t-col :span="6" class="card-box">
        <t-card class="box-card">
          <template #header>
            <dashboard-icon style="width: 1em; height: 1em; vertical-align: middle; margin-right: 8px;" />
            <span style="vertical-align: middle;">内存信息</span>
          </template>
          <div ref="usedmemory" style="height: 420px" />
        </t-card>
      </t-col>
    </t-row>
  </div>
</template>

<script setup name="Cache">
import { getCache } from '@/api/monitor/cache'
import * as echarts from 'echarts'
import { LoadingPlugin } from 'tdesign-vue-next';
import { DesktopIcon, ChartPieIcon, DashboardIcon } from 'tdesign-icons-vue-next';

const cache = ref([])
const commandstats = ref(null)
const usedmemory = ref(null)

function getList() {
  const loadingAttachInstance = LoadingPlugin({
    attach: 'body',
    fullscreen: true,
    text: '正在加载缓存监控数据，请稍候！',
  });
  getCache().then(response => {
    loadingAttachInstance.hide();
    cache.value = response.data

    const commandstatsIntance = echarts.init(commandstats.value, "macarons")
    commandstatsIntance.setOption({
      tooltip: {
        trigger: "item",
        formatter: "{a} <br/>{b} : {c} ({d}%)"
      },
      series: [
        {
          name: "命令",
          type: "pie",
          roseType: "radius",
          radius: [15, 95],
          center: ["50%", "38%"],
          data: response.data.commandStats,
          animationEasing: "cubicInOut",
          animationDuration: 1000
        }
      ]
    })
    const usedmemoryInstance = echarts.init(usedmemory.value, "macarons")
    usedmemoryInstance.setOption({
      tooltip: {
        formatter: "{b} <br/>{a} : " + cache.value.info.used_memory_human
      },
      series: [
        {
          name: "峰值",
          type: "gauge",
          min: 0,
          max: 1000,
          detail: {
            formatter: cache.value.info.used_memory_human
          },
          data: [
            {
              value: parseFloat(cache.value.info.used_memory_human),
              name: "内存消耗"
            }
          ]
        }
      ]
    })
    window.addEventListener("resize", () => {
      commandstatsIntance.resize()
      usedmemoryInstance.resize()
    })
  })
}

getList()
</script>

<style scoped>
.card-box {
  margin-bottom: 20px;
}
</style>
