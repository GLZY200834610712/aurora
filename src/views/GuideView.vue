<script setup lang="ts">

const sections = [
  {
    title: "操作步骤",
    items: [
      "在「配置 → 模型」里选好供应商与模型，填入 API 密钥并保存。只刷视频、音频和 PDF 可以跳过这一步。",
      "在右侧窗口登录学习通，进入目标课程章节、作业或受支持的考试答题页。",
      "阅读页面提示后点「是」启动，点「否」取消；运行中随时可用工具栏的刷新或首页停止。",
    ],
    note: "视频批注出现时会自动点击「继续学习」，无需额外配置。",
  },
  {
    title: "作业与考试",
    items: [
      "独立作业：自动填写整页并暂存，完成后请检查并自行提交。",
      "可整卷预览的考试：自动进入预览页，填写整卷后请自行检查、保存并交卷。",
      "不允许整卷预览的考试：从第一题启动，先逐题采集整卷，求解后回到首题逐题填写并暂存。运行时不要手动跳题。",
    ],
    note: "脚本不会自动交卷；平台的倒计时与到时自动提交仍按原规则运行。",
  },
  {
    title: "常见问题",
    items: [
      "倍速后任务不完成：部分课程按观看时长解锁，请把「锁定倍速」留空，以原速重试。",
      "最小化后视频暂停：部分机器会冻结课程页，可保持窗口不最小化，用 Alt+Tab 切换。",
      "答题等待较久：日志出现 429 表示服务限流，程序会自动等待并改为串行重试。",
      "考试大量题目未保存：把「等待时间」调到 1～2 秒，并在交卷前逐题确认答题卡已变蓝。",
    ],
  },
];

</script>

<template>
  <div class="guide rise">
    <article class="card guide__card">
      <div class="guide__scroll scroll">
        <header class="guide__hero">
          <h1 class="h1">开始使用</h1>
          <p class="muted">
            Aurora 保留了原版全部自动化能力，只重做了界面。答题逻辑、脚本注入与后端命令完全一致。
          </p>
        </header>

        <section v-for="section in sections" :key="section.title" class="guide__section">
          <h2 class="h2">{{ section.title }}</h2>
          <ol class="guide__list">
            <li v-for="(item, index) in section.items" :key="index">{{ item }}</li>
          </ol>
          <p v-if="section.note" class="guide__note">{{ section.note }}</p>
        </section>

        <section class="guide__section">
          <h2 class="h2">使用说明</h2>
          <p class="guide__para">
            本项目为开源非营利项目，仅供学习与技术交流。请遵守相关平台规则，使用风险与责任由使用者自行承担。
          </p>
          <p class="guide__para">
            程序仍在快速迭代，作者测试课程有限，部分特殊课程可能尚未充分验证。
          </p>
        </section>

        <section class="guide__section">
          <h2 class="h2">问题反馈</h2>
          <p class="guide__para">
            遇到问题时，先在上方「配置 → 课程」里把等待时间调长后重试；仍无法解决时，
            请在运行目录保留日志文件，便于定位页面结构变化。
          </p>
        </section>
      </div>
    </article>
  </div>
</template>

<style scoped>
.guide {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.guide__card {
  flex: 1;
  min-height: 0;
  display: flex;
}

.guide__scroll {
  flex: 1;
  min-height: 0;
  padding: 24px 26px 26px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.guide__hero {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--a-hairline);
}

.guide__section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.guide__list {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--a-ink-2);
  user-select: text;
}

.guide__list li::marker {
  color: var(--a-accent);
  font-weight: 600;
}

.guide__note {
  padding: 9px 12px;
  border-radius: var(--a-radius-sm);
  background: color-mix(in srgb, var(--a-accent) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--a-accent) 22%, transparent);
  font-size: 12px;
  color: var(--a-ink-2);
  user-select: text;
}

.guide__para {
  font-size: 13px;
  line-height: 1.6;
  color: var(--a-ink-2);
  user-select: text;
}
</style>
