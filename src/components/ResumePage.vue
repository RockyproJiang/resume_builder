<script setup>
/**
 * ResumePage —— 简历本体渲染器（纯展示，样式完全由数据驱动）
 *
 * 实现说明：所有主题颜色以【具体色值】动态注入 <style>（不用 CSS 变量），
 * 因为新版 Chrome 会把经 var() 解析的颜色计算值序列化为 color(srgb …)，
 * html2canvas 解析不了会导致导出失败；直接色值的计算值始终是 rgb()。
 *
 * 字号体系：.resume-page 上定一个基准 font-size = 10 * fontScale，
 * 所有后代字号用 em 表示（相对基准），因此：
 *   - 改「整体字号」→ 全篇等比缩放；
 *   - 改某板块 style.sizeScale → 该板块内所有文字等比缩放；
 *   - 改某板块字体 / 颜色 → 生成带 data-sec-id 的覆盖规则。
 */
import { computed, watchEffect, onBeforeUnmount } from 'vue'
import { THEMES, PAPERS, renderRich, avatarRadius, resolveFontStack, resolveSectionFontStack, fontStack } from '../presets.js'

const props = defineProps({
  resume: { type: Object, required: true },
  highlightSec: { type: String, default: '' },   // 编辑联动：悬停的板块 id
})

const theme = computed(() => {
  if (props.resume.theme === '__custom__' && props.resume.customTheme) {
    const c = props.resume.customTheme
    return { primary: c.primary, primary2: c.primary2, tint: c.tint, line: c.line }
  }
  return THEMES.find((t) => t.id === props.resume.theme) || THEMES[0]
})

const paper = computed(() => {
  const p = props.resume.paper
  if (p.size === '__custom__') return { w: +p.customW || 210, h: +p.customH || 297 }
  return PAPERS[p.size] || PAPERS.A4
})

/* 全篇字体栈：单套字体 / 中西文分开 */
const fontCss = computed(() => resolveFontStack(props.resume))

const MM = 3.7795
const pageStyle = computed(() => {
  const r = props.resume
  return {
    width: paper.value.w * MM + 'px',
    minHeight: paper.value.h * MM + 'px',
    padding: (r.paper.marginY * MM) + 'px ' + (r.paper.marginX * MM) + 'px',
    fontFamily: fontCss.value,
    fontSize: (10 * (r.fontScale || 1)) + 'px',
  }
})

const avatarFrameStyle = computed(() => {
  const b = props.resume.basics
  return {
    width: b.avatarSize + 'px',
    height: b.avatarSize + 'px',
    order: b.avatarPos === 'right' ? 2 : 0,
    borderRadius: avatarRadius(b.avatarShape),
    borderWidth: (b.avatarBorderWidth ?? 2) + 'px',
    borderStyle: b.avatarBorderStyle || 'solid',
    borderColor: b.avatarBorderColor || theme.value.primary,
  }
})

/* 头像图：裁切（object-position）+ 缩放 */
const avatarImgStyle = computed(() => {
  const b = props.resume.basics
  return {
    objectPosition: `${b.avatarObjectX ?? 50}% ${b.avatarObjectY ?? 30}%`,
    transform: `scale(${b.avatarZoom || 1})`,
  }
})

/* 双栏统一用 class="two-col"（具体规则见 cssText）。
   刻意不用 display:grid：
     - 旧版把 grid 加在 awards 的【外层 div】上，而里面只有一个 <ul>，
       唯一子项 = ul，8 条 <li> 全挤在单列里 → 选「双栏」毫无变化（用户看到的问题）。
     - html2canvas 1.4.1 只识别 display 值、没有 grid 排版引擎，
       父级 grid 时子项可能被当成块级竖排，导致「预览双栏、导出单栏」。
   float + width:50% + 奇数项 clear:left 在浏览器与 html2canvas 中结果一致。 */

/* 卡片底色：tint 与白色 55/45 混合（JS 混色，输出具体 rgb） */
const cardBgValue = computed(() => {
  const hex = (theme.value.tint || '#ffffff').replace('#', '')
  const n = hex.length === 3 ? hex.split('').map((x) => x + x).join('') : hex
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16)
  const mix = (v) => Math.round(v * 0.55 + 255 * 0.45)
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`
})

/* 颜色与白色混合，生成具体 rgb（用于自定义正文颜色的次级文字） */
function rgbOf(hex, whiteRatio = 0) {
  const h = (hex || '#000000').replace('#', '')
  const n = h.length === 3 ? h.split('').map((x) => x + x).join('') : (h + '000000').slice(0, 6)
  const r = parseInt(n.slice(0, 2), 16) || 0
  const g = parseInt(n.slice(2, 4), 16) || 0
  const b = parseInt(n.slice(4, 6), 16) || 0
  const m = (v) => Math.round(v * (1 - whiteRatio) + 255 * whiteRatio)
  return `rgb(${m(r)},${m(g)},${m(b)})`
}

function cssEscape(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

/* ---------- 动态样式：全部具体色值，无 var() ---------- */
const cssText = computed(() => {
  const c = theme.value
  const r = props.resume
  const fs = r.fontScale || 1
  const e = (base) => (base / 10).toFixed(3) + 'em'      // 相对 .resume-page 的 10*fs
  const basePx = (10 * fs).toFixed(2) + 'px'
  const tc = r.titleColor || c.primary                   // 标题/强调色
  const bc = r.textColor || '#1F2937'                    // 正文色
  const sc = r.textColor ? rgbOf(r.textColor, 0.38) : '#4B5563'  // 次级文字色
  const cardBg = cardBgValue.value

  /* 头部（姓名 / 标签 / 联系方式）局部排版覆盖：只在头部模块生效，
     留空 = 跟随全局主题。数值型字段均为「相对基准的倍数 / px」。 */
  const hs = r.basics?.headerStyle || {}
  const hov = []
  if (hs.nameSize) hov.push(`.resume-page .r-name { font-size:${(22 * fs * hs.nameSize).toFixed(2)}px; }`)
  if (hs.nameColor) hov.push(`.resume-page .r-name { color:${hs.nameColor}; }`)
  if (hs.nameWeight) hov.push(`.resume-page .r-name { font-weight:${hs.nameWeight}; }`)
  if (hs.nameLetter) hov.push(`.resume-page .r-name { letter-spacing:${hs.nameLetter}px; }`)
  if (hs.nameLine) hov.push(`.resume-page .r-name { line-height:${hs.nameLine}; }`)
  if (hs.nameFont) { const stk = fontStack(hs.nameFont); if (stk) hov.push(`.resume-page .r-name { font-family:${stk}; }`) }
  if (hs.pillSize) hov.push(`.resume-page .r-pill { font-size:${(9 * fs * hs.pillSize).toFixed(2)}px; }`)
  if (hs.pillColor) hov.push(`.resume-page .r-pill { color:${hs.pillColor}; border-color:${hs.pillColor}; }`)
  if (hs.contactSize) hov.push(`.resume-page .r-contact { font-size:${(10 * fs * hs.contactSize).toFixed(2)}px; }`)
  if (hs.contactColor) hov.push(`.resume-page .r-contact { color:${hs.contactColor}; }`)
  if (hs.contactLine) hov.push(`.resume-page .r-contact { line-height:${hs.contactLine}; }`)

  const base = `
.resume-page { background:#fff; color:${bc}; font-size:${basePx}; line-height:1.45; }
.resume-page * { box-sizing:border-box; margin:0; padding:0; }
.resume-page ul { list-style:none; }
/* 双栏：子项 float + 对称留白，父级 ::after 撑开高度
   用 margin 做栏间与左右空隙（不再用 padding-left:0 让左栏贴边），
   卡片自身 padding 保留，因此双栏时文字不再贴左边。
   宽度 = 50% - 12px，左右各 6px margin → 两栏之间 12px 间隙且左右对称。 */
.resume-page .two-col::after { content:""; display:block; clear:both; }
.resume-page .two-col > * { float:left; width:calc(50% - 12px); box-sizing:border-box; margin:0 6px 7px; break-inside:avoid; }
.resume-page .two-col > *:nth-child(odd) { clear:left; }
.resume-page .two-col > .r-awards { display:block; width:100%; float:none; margin:0; padding:0; }
.resume-page .two-col > .r-awards::after { content:""; display:block; clear:both; }
.resume-page .two-col > .r-awards li { float:left; width:calc(50% - 12px); box-sizing:border-box; margin:0 6px 1.5px; break-inside:avoid; }
.resume-page .two-col > .r-awards li:nth-child(odd) { clear:left; }
.resume-page .r-header { display:flex; align-items:center; gap:13px; padding-bottom:9px; border-bottom:2px solid ${c.primary}; margin-bottom:9px; }
.resume-page .r-avatar-frame { display:block; overflow:hidden; background:${c.tint}; flex:0 0 auto; box-sizing:border-box; }
.resume-page .r-avatar-frame img { width:100%; height:100%; object-fit:cover; display:block; }
.resume-page .r-header-main { flex:1; min-width:0; }
.resume-page .r-name { font-size:${e(22)}; font-weight:800; color:${tc}; letter-spacing:.06em; line-height:1.2; }
.resume-page .r-pills { display:flex; flex-wrap:wrap; gap:5px; margin-top:6px; }
.resume-page .r-pill { font-size:${e(9)}; font-weight:600; color:${c.primary2}; background:${c.tint}; border:1px solid ${c.line}; border-radius:3px; padding:2px 7px; white-space:nowrap; }
.resume-page .r-contact { text-align:right; font-size:${e(10)}; color:${sc}; line-height:1.75; flex:0 0 auto; }
.resume-page .r-section { margin-bottom:10px; }
.resume-page .r-section:last-child { margin-bottom:0; }
.resume-page .r-section-title { display:flex; align-items:center; gap:7px; font-size:${e(11.5)}; font-weight:800; color:${tc}; letter-spacing:.08em; padding-bottom:4px; border-bottom:1px solid ${c.line}; margin-bottom:7px; }
.resume-page .r-section-title::before { content:""; width:4px; height:11px; background:${c.primary2}; border-radius:1px; flex:0 0 4px; }
.resume-page .r-item { display:flex; gap:10px; margin-bottom:5px; break-inside:avoid; }
.resume-page .r-item:last-child { margin-bottom:0; }
.resume-page .r-item-date { flex:0 0 80px; font-size:${e(9.5)}; font-weight:700; color:${c.primary2}; padding-top:2px; }
.resume-page .r-item-body { flex:1; min-width:0; }
.resume-page .r-item-head { display:flex; flex-wrap:wrap; align-items:baseline; gap:7px; }
.resume-page .r-item-title { font-size:${e(11)}; font-weight:700; color:${bc}; }
.resume-page .r-item-sub { font-size:${e(9.5)}; color:${sc}; }
.resume-page .r-item-meta { font-size:${e(9)}; font-weight:700; color:${c.primary2}; background:${c.tint}; border-radius:3px; padding:1px 6px; }
.resume-page .r-dots li { position:relative; padding-left:10px; font-size:${e(10)}; line-height:1.42; color:${sc}; margin-bottom:1px; }
.resume-page .r-dots li:last-child { margin-bottom:0; }
.resume-page .r-dots li::before { content:""; position:absolute; left:0; top:5.5px; width:4px; height:4px; border-radius:50%; background:${c.primary2}; }
.resume-page .r-dots li strong { color:${tc}; font-weight:700; }
.resume-page .r-awards { margin:0; }
.resume-page .r-awards li { display:flex; flex-wrap:wrap; align-items:baseline; gap:6px; font-size:${e(10)}; line-height:1.45; color:${sc}; margin-bottom:1.5px; }
.resume-page .r-awards li strong { color:${tc}; font-weight:700; }
.resume-page .r-role { font-size:${e(8.5)}; font-weight:700; color:#fff; background:${c.primary2}; border-radius:3px; padding:1px 5px; white-space:nowrap; }
.resume-page .r-chips { display:flex; flex-wrap:wrap; gap:4px; margin-top:3px; }
.resume-page .r-chip { font-size:${e(9)}; font-weight:600; color:${c.primary2}; background:${c.tint}; border-radius:3px; padding:1px 6px; }
.resume-page .r-card { background:${cardBg}; border:1px solid ${c.line}; border-radius:5px; padding:7px 10px; break-inside:avoid; }
.resume-page .r-card h4 { font-size:${e(9.5)}; font-weight:800; color:${tc}; letter-spacing:.06em; margin-bottom:5px; }
.resume-page .r-card .r-chip { background:#fff; border:1px solid ${c.line}; }
.resume-page .r-card .r-dots li { font-size:${e(9.5)}; line-height:1.4; }
.resume-page .r-card .r-dots { margin-top:5px; }
.resume-page .r-quote { font-size:${e(10)}; line-height:1.55; color:${tc}; background:${c.tint}; border-left:3px solid ${c.primary2}; border-radius:0 4px 4px 0; padding:6px 10px; font-weight:600; }
.resume-page .r-section.sec-hl { outline:2px dashed ${c.primary2}; outline-offset:3px; border-radius:6px; background:rgba(0,0,0,0.015); }
/* 占位提示：空字段的浅灰引导文字（打印/导出时通常为白底，仍清晰可读） */
.resume-page .ph { color:#9AA6B2 !important; font-weight:600 !important; }
.resume-page .r-name.ph { letter-spacing:.06em; }
.resume-page .r-sec-empty { font-size:${e(10)}; color:#9AA6B2; font-style:italic; padding:4px 0 6px; }
.resume-page .r-empty-doc { text-align:center; padding:34px 16px; border:2px dashed ${c.line}; border-radius:10px; margin-top:10px; background:${c.tint}; }
.resume-page .r-empty-title { font-size:${e(15)}; font-weight:800; color:${tc}; letter-spacing:.06em; margin-bottom:8px; }
.resume-page .r-empty-sub { font-size:${e(10.5)}; color:${bc}; line-height:1.6; }
.resume-page .r-empty-sub b { color:${c.primary2}; }
`

  /* 每个板块：独立字号 / 字体 / 内容级排版（行高·字间距·对齐·粗细·斜体·空隙）
     以及可选的「本板块文字颜色」覆盖。
     简历页整页颜色统一由「主题样式」控制（见上方 base / hov），板块之间不再
     单独染色；局部颜色区分的需求放在「操作区（左侧编辑器）」—— secColor()
     给每个板块卡片不同的标识色，方便一眼归类。 */
  const perSection = (r.sections || []).map((sec) => {
    const st = sec.style || {}
    const sel = `.resume-page .r-section[data-sec-id="${cssEscape(sec.id)}"]`
    const out = []
    const scale = typeof st.sizeScale === 'number' ? st.sizeScale : 1
    if (Math.abs(scale - 1) > 0.001) {
      out.push(`${sel} { font-size:${(10 * fs * scale).toFixed(2)}px; }`)
    }
    const stack = resolveSectionFontStack(r, st)
    if (stack) out.push(`${sel} { font-family:${stack}; }`)

    /* ---- 内容级排版：行间距 / 字间距 / 对齐 / 粗体 / 斜体 / 左右空隙 ---- */
    const root = []
    if (st.lineHeight) root.push(`line-height:${st.lineHeight};`)
    if (st.letterSpacing) root.push(`letter-spacing:${st.letterSpacing}px;`)
    if (st.textAlign) root.push(`text-align:${st.textAlign};`)
    if (st.fontWeight) root.push(`font-weight:${st.fontWeight};`)
    if (st.fontStyle) root.push(`font-style:${st.fontStyle};`)
    const px = st.paddingX !== '' && st.paddingX != null ? st.paddingX : ''
    const py = st.paddingY !== '' && st.paddingY != null ? st.paddingY : ''
    if (px !== '' || py !== '') {
      root.push(`padding-left:${px !== '' ? px + 'px' : 'inherit'};`)
      root.push(`padding-right:${px !== '' ? px + 'px' : 'inherit'};`)
      root.push(`padding-top:${py !== '' ? py + 'px' : '0'};`)
      root.push(`padding-bottom:${py !== '' ? py + 'px' : '0'};`)
    }
    if (root.length) out.push(`${sel} { ${root.join(' ')} }`)

    /* 本板块单独设了颜色（「独立调整颜色」）才覆盖；否则整页统一用主题色，
       由「主题样式」统一控制，可一键换肤。 */
    const stc = st.titleColor || tc
    const sbc = st.textColor || bc
    const ssc = st.textColor ? rgbOf(st.textColor, 0.38) : sc
    if (st.titleColor) out.push(`${sel} .r-section-title { color:${st.titleColor}; }`)
    if (st.textColor || st.titleColor) {
      out.push(`${sel} { color:${sbc}; }`)
      out.push(`${sel} .r-item-title { color:${sbc}; }`)
      out.push(`${sel} .r-item-sub, ${sel} .r-dots li, ${sel} .r-awards li { color:${ssc}; }`)
      if (st.textColor) {
        out.push(`${sel} .r-dots li::before { background:${ssc}; }`)
        out.push(`${sel} .r-chip { color:${ssc}; }`)
      }
    }
    return out.join('\n')
  }).join('\n')

  return base + '\n' + hov.join('\n') + '\n' + perSection + '\n'
})

/* 动态样式注入：挂载/更新 <style id="resume-page-theme"> 到 document.head */
let styleEl = null
watchEffect(() => {
  if (!styleEl) {
    styleEl = document.createElement('style')
    styleEl.id = 'resume-page-theme'
    document.head.appendChild(styleEl)
  }
  styleEl.textContent = cssText.value
})
onBeforeUnmount(() => {
  styleEl?.remove()
  styleEl = null
})

function rich(text) {
  return renderRich(text)
}
</script>

<template>
  <div class="resume-page" :style="pageStyle">
    <!-- 头部（空字段显示占位提示，保证空白文档也是完整版式） -->
    <div class="r-header">
      <div
        v-if="resume.basics.avatar && resume.basics.avatarPos !== 'none'"
        class="r-avatar-frame" :style="avatarFrameStyle"
      >
        <img :src="resume.basics.avatar" alt="" :style="avatarImgStyle" />
      </div>
      <div class="r-header-main">
        <div class="r-name" :class="{ ph: !resume.basics.name }">{{ resume.basics.name || '请填写姓名' }}</div>
        <div class="r-pills">
          <span v-for="(p, i) in resume.basics.pills" :key="i" class="r-pill">{{ p }}</span>
          <span v-if="!resume.basics.pills.length" class="r-pill ph">标签 / 一句话简介</span>
        </div>
      </div>
      <div class="r-contact">
        <div v-for="(c, i) in resume.basics.contact" :key="i">{{ c.value }}</div>
        <template v-if="!resume.basics.contact.length">
          <div class="ph">手机 / 邮箱</div>
          <div class="ph">所在地 / 个人主页</div>
        </template>
      </div>
    </div>

    <!-- 板块（data-sec-id 支持编辑联动高亮 / 板块级样式覆盖） -->
    <div v-for="sec in resume.sections" :key="sec.id" class="r-section"
      :data-sec-id="sec.id" :class="{ 'sec-hl': highlightSec === sec.id }">
      <div class="r-section-title" :class="{ ph: !sec.title }">{{ sec.title || '未命名板块' }}</div>

      <template v-if="!sec.items || !sec.items.length">
        <div class="r-sec-empty">（暂无内容 · 在左侧该板块点「＋ 条目」添加，或直接在下方板块继续编辑）</div>
      </template>

      <div v-else-if="sec.type === 'timeline'" :class="{ 'two-col': sec.columns === 2 }">
        <div v-for="(it, i) in sec.items" :key="i" class="r-item">
          <div v-if="it.date" class="r-item-date">{{ it.date }}</div>
          <div class="r-item-body">
            <div v-if="it.title || it.sub || it.meta" class="r-item-head">
              <span v-if="it.title" class="r-item-title">{{ it.title }}</span>
              <span v-if="it.sub" class="r-item-sub">{{ it.sub }}</span>
              <span v-if="it.meta" class="r-item-meta">{{ it.meta }}</span>
            </div>
            <ul v-if="it.bullets?.length" class="r-dots">
              <li v-for="(b, j) in it.bullets" :key="j" v-html="rich(b)"></li>
            </ul>
            <div v-if="it.chips?.length" class="r-chips">
              <span v-for="(c, j) in it.chips" :key="j" class="r-chip">{{ c }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="sec.type === 'awards'" :class="{ 'two-col': sec.columns === 2 }">
        <ul class="r-awards">
          <li v-for="(it, i) in sec.items" :key="i">
            <strong>{{ it.strong }}</strong>
            <span v-if="it.detail"> · {{ it.detail }}</span>
            <span v-if="it.role" class="r-role">{{ it.role }}</span>
          </li>
        </ul>
      </div>

      <div v-else-if="sec.type === 'cards'" :class="{ 'two-col': sec.columns === 2 }">
        <div v-for="(it, i) in sec.items" :key="i" class="r-card">
          <h4>{{ it.title }}</h4>
          <div v-if="it.chips?.length" class="r-chips">
            <span v-for="(c, j) in it.chips" :key="j" class="r-chip">{{ c }}</span>
          </div>
          <ul v-if="it.bullets?.length" class="r-dots">
            <li v-for="(b, j) in it.bullets" :key="j" v-html="rich(b)"></li>
          </ul>
        </div>
      </div>

      <div v-else-if="sec.type === 'quote'">
        <div class="r-quote" :class="{ ph: !sec.items[0]?.text }">{{ sec.items[0]?.text || '（一句话简介 / 自我评价）' }}</div>
      </div>

      <div v-else-if="sec.type === 'bullets'">
        <ul class="r-dots">
          <li v-for="(b, j) in sec.items" :key="j" v-html="rich(b.text || b)"></li>
        </ul>
      </div>
    </div>

    <!-- 空白文档：提示如何开始，保证页面完整不空洞 -->
    <div v-if="!resume.sections.length" class="r-empty-doc">
      <div class="r-empty-title">开始制作你的简历</div>
      <div class="r-empty-sub">在左侧「板块」里点 <b>＋ 添加板块</b>（教育背景 / 获奖荣誉 / 项目经历…），或直接「载入预设」套用模板。</div>
    </div>
  </div>
</template>
