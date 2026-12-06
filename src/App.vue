<script setup>
/**
 * 简历工坊 Resume Studio
 * =======================
 * 布局：宽屏 左操作区 + 右画布（等比缩放）；窄屏 上预览 / 下操作区。
 * 数据：localStorage 自动保存（仅本机，不跨设备）。
 * 打印线：纸张上叠加 A4 边界 / 分页裁切线（导出时自动忽略，绝不进成品）。
 * 导出：所有格式整合到右上角「导出中心」，先预览再导出。
 */
import { ref, watch, onMounted, onBeforeUnmount, nextTick, computed } from 'vue'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import ResumePage from './components/ResumePage.vue'
import EditorPanel from './components/EditorPanel.vue'
import { blankResume, PAPERS, PRESETS, normalizeSecStyle, defaultHeaderStyle } from './presets.js'

const STORAGE_KEY = 'resume_studio_v1'
const PARAMS_KEY = 'resume_studio_params_v1'
const MM = 3.7795

/* ---------- 导出格式清单 ---------- */
const EXPORT_FORMATS = [
  { id: 'pdf',   name: 'PDF 文档',   icon: '📄', desc: '按纸张精确分页' },
  { id: 'png',   name: 'PNG 图片',   icon: '🖼️', desc: '无损高清长图' },
  { id: 'jpg',   name: 'JPG 图片',   icon: '📷', desc: '体积更小' },
  { id: 'html',  name: 'HTML 网页',  icon: '🌐', desc: '自包含单文件' },
  { id: 'print', name: '系统打印',   icon: '🖨️', desc: '调用打印对话框' },
  { id: 'json',  name: 'JSON 存档',  icon: '💾', desc: '完整设置可导回' },
]

/* ---------- 响应式状态 ---------- */
const resume = ref(load())
const activeSecId = ref('')
const hoverSec = ref('')
const exporting = ref(false)
const pageWrap = ref(null)
const canvasArea = ref(null)
const exportWrap = ref(null)
const toast = ref('')
const showPresets = ref(false)
const showExport = ref(false)
const savedAt = ref('')
let toastTimer = null

function notify(msg) {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 5000)
}

/* ---------- 数据：加载 / 归一化 / 自动保存 ---------- */
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* 损坏则重置 */ }
  return blankResume()          // 首次进入 = 真正的空文档
}

function normalize(r) {
  const b = r.basics || (r.basics = {})
  b.avatarBorderWidth ??= 2
  b.avatarBorderColor ??= ''
  b.avatarBorderStyle ??= 'solid'
  b.avatarObjectX ??= 50
  b.avatarObjectY ??= 30
  b.avatarZoom ??= 1
  b.pills ??= []
  b.contact ??= []
  b.headerStyle ??= defaultHeaderStyle()
  r.paper ??= { size: 'A4', customW: 210, customH: 297, marginX: 13, marginY: 11 }
  r.fontMode ??= 'single'
  r.fontFamily ??= 'sans'
  r.latinFont ??= 'arial'
  r.cjkFont ??= 'yahei'
  r.fontScale ??= 1
  r.textColor ??= ''
  r.titleColor ??= ''
  r.sections = Array.isArray(r.sections) ? r.sections : []
  r.sections.forEach(normalizeSecStyle)
  return r
}
resume.value = normalize(resume.value)

let saveTimer = null
watch(resume, () => {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resume.value))
      savedAt.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    } catch { /* 忽略配额错误 */ }
  }, 400)
}, { deep: true })

/* ---------- 预设 / 新建空白 ---------- */
function applyPreset(p) {
  resume.value = normalize(p.build())
  notify(`已载入预设：${p.name}`)
  showPresets.value = false
}
function clearAll() {
  const hasContent = (resume.value.basics.name || '').trim() || (resume.value.sections || []).some((s) => (s.items || []).length)
  const msg = hasContent
    ? '新建空白文档会清空当前编辑区（本机自动存档也会被覆盖）。\n\n如果这份简历还要用，请先点顶部「保存存档」，之后可在「载入预设 → 我的存档」里随时切回。\n\n确定继续新建？'
    : '确定新建空白文档？'
  if (!confirm(msg)) return
  resume.value = normalize(blankResume())
  notify('已新建空白文档（可点「保存存档」保留旧简历）')
  showPresets.value = false
}

/* ---------- 我的存档：把当前简历存起来，随时切回 / 并行做多份 ---------- */
const SAVED_KEY = 'resume_studio_saved_v1'
const savedList = ref([])
;(function loadSavedList() {
  try {
    const arr = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')
    savedList.value = Array.isArray(arr) ? arr : []
  } catch { savedList.value = [] }
})()
function persistSaved() {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(savedList.value))
  } catch {
    notify('本机存储空间不足：请删掉一些旧存档，或先导出 JSON 备份')
  }
}
function stampNow() {
  const d = new Date()
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function saveCurrentAsPreset() {
  const def = ((resume.value.basics.name || '未命名简历').trim() || '未命名简历') + ' · ' + stampNow()
  const name = (prompt('给这份简历存档起个名字（之后可在「载入预设 → 我的存档」里随时切回）：', def) || '').trim()
  if (!name) return
  savedList.value.unshift({
    id: 'sv-' + Date.now().toString(36),
    name,
    at: stampNow(),
    count: (resume.value.sections || []).length,
    data: JSON.parse(JSON.stringify(resume.value)),
  })
  persistSaved()
  showPresets.value = false
  notify(`已保存存档「${name}」，现在可以放心新建空白简历了`)
}
function openSaved(item) {
  resume.value = normalize(JSON.parse(JSON.stringify(item.data)))
  notify(`已打开存档：${item.name}`)
  showPresets.value = false
}
function deleteSaved(item) {
  if (!confirm(`删除存档「${item.name}」？删除后不可恢复。`)) return
  savedList.value = savedList.value.filter((x) => x.id !== item.id)
  persistSaved()
  notify('已删除存档')
}

/* ---------- 顶栏收起 ---------- */
const TOPBAR_KEY = 'resume_studio_topbar_v1'
const topbarCollapsed = ref(false)
;(function loadTopbar() {
  try { topbarCollapsed.value = localStorage.getItem(TOPBAR_KEY) === '1' } catch { /* 忽略 */ }
})()
function toggleTopbar() {
  topbarCollapsed.value = !topbarCollapsed.value
  try { localStorage.setItem(TOPBAR_KEY, topbarCollapsed.value ? '1' : '0') } catch { /* 忽略 */ }
  nextTick(updateFit)
}

/* ---------- 首次进入的提示：本地存储是临时的 ---------- */
const NOTICE_KEY = 'resume_studio_notice_v1'
const showNotice = ref(false)
onMounted(() => {
  try { if (!localStorage.getItem(NOTICE_KEY)) showNotice.value = true } catch { showNotice.value = true }
})
function dismissNotice() {
  showNotice.value = false
  try { localStorage.setItem(NOTICE_KEY, '1') } catch { /* 忽略 */ }
}

/* ---------- JSON ---------- */
function fileName() { return (resume.value.basics.name || '未命名简历').trim() || '未命名简历' }
function exportJSON() {
  downloadBlob(
    new Blob([JSON.stringify(resume.value, null, 2)], { type: 'application/json' }),
    fileName() + '.resume.json',
  )
  notify('已导出 JSON 存档')
}
function importJSON(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      resume.value = normalize(JSON.parse(reader.result))
      notify('已导入存档')
    } catch { notify('JSON 解析失败，请确认是本工具导出的存档') }
  }
  reader.readAsText(file)
  e.target.value = ''
}

/* ---------- 导出参数（本机持久化） ---------- */
const exportFmt = ref('pdf')
const expDpi = ref(300)
const expQuality = ref(0.95)
const showGuides = ref(true)

;(function loadParams() {
  try {
    const p = JSON.parse(localStorage.getItem(PARAMS_KEY) || '{}')
    if (p.exportFmt) exportFmt.value = p.exportFmt
    if (p.expDpi) expDpi.value = p.expDpi
    if (typeof p.expQuality === 'number') expQuality.value = p.expQuality
    if (typeof p.showGuides === 'boolean') showGuides.value = p.showGuides
  } catch { /* 忽略 */ }
})()
watch([exportFmt, expDpi, expQuality, showGuides], () => {
  try {
    localStorage.setItem(PARAMS_KEY, JSON.stringify({
      exportFmt: exportFmt.value, expDpi: expDpi.value,
      expQuality: expQuality.value, showGuides: showGuides.value,
    }))
  } catch { /* 忽略 */ }
})

const currentFormat = computed(() => EXPORT_FORMATS.find((f) => f.id === exportFmt.value) || EXPORT_FORMATS[0])
const hasDpi = computed(() => ['pdf', 'png', 'jpg'].includes(exportFmt.value))
const hasQuality = computed(() => ['pdf', 'jpg'].includes(exportFmt.value))
const hasPreview = computed(() => ['pdf', 'png', 'jpg', 'html', 'print'].includes(exportFmt.value))
function formatName(fmt) { return (EXPORT_FORMATS.find((f) => f.id === fmt) || EXPORT_FORMATS[0]).name }
function extOf(fmt) {
  return { pdf: 'pdf', png: 'png', jpg: 'jpg', html: 'html', json: 'resume.json', print: '打印' }[fmt] || ''
}

/* ---------- 布局：折叠 / 拖拽 / 等比缩放 ---------- */
const isNarrow = ref(window.innerWidth <= 900)
const editorOpen = ref(true)
const editorW = ref(390)
const editorH = ref(360)
let dragging = null

function onHandleDown(e, dir) {
  dragging = dir
  const startX = e.touches ? e.touches[0].clientX : e.clientX
  const startY = e.touches ? e.touches[0].clientY : e.clientY
  const w0 = editorW.value, h0 = editorH.value
  const move = (ev) => {
    if (dragging === 'w') {
      // 宽屏：编辑器在手柄右侧，手柄右移(dx>0)应让右侧编辑器变窄
      const dx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - startX
      editorW.value = Math.min(620, Math.max(300, w0 - dx))
    } else if (dragging === 'h') {
      const dy = (ev.touches ? ev.touches[0].clientY : ev.clientY) - startY
      const max = window.innerHeight * 0.78
      editorH.value = Math.min(max, Math.max(140, h0 - dy))
    }
  }
  const up = () => {
    dragging = null
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    updateFit()
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
}

function onResizeWindow() {
  isNarrow.value = window.innerWidth <= 900
  updateFit()
}

const fitScale = ref(1)
const holderH = ref(1120)
const pageNaturalH = ref(1120)
let wrapRO = null

function updateFit() {
  const area = canvasArea.value
  if (!area) return
  const availW = area.clientWidth - 28
  const pageW = paperSize().w * MM
  fitScale.value = Math.min(1, Math.max(0.3, availW / pageW))
  nextTick(() => { holderH.value = pageNaturalH.value * fitScale.value })
}

let areaRO = null
function onDocClick(e) {
  if (showExport.value && exportWrap.value && !exportWrap.value.contains(e.target)) showExport.value = false
}
function onKeydown(e) {
  if (e.key !== 'Escape') return
  if (previewOpen.value) { previewOpen.value = false; return }
  if (showExport.value) showExport.value = false
  else if (showPresets.value) showPresets.value = false
}

onMounted(() => {
  window.addEventListener('resize', onResizeWindow)
  window.addEventListener('beforeprint', onBeforePrint)
  window.addEventListener('afterprint', onAfterPrint)
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeydown)
  if (canvasArea.value && areaRO) areaRO.disconnect()
  areaRO = new ResizeObserver(() => updateFit())
  if (canvasArea.value) areaRO.observe(canvasArea.value)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResizeWindow)
  window.removeEventListener('beforeprint', onBeforePrint)
  window.removeEventListener('afterprint', onAfterPrint)
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeydown)
  areaRO?.disconnect()
})
watch(() => resume.value.paper, () => nextTick(updateFit), { deep: true })
watch(editorOpen, () => nextTick(updateFit))
watch(editorW, () => nextTick(updateFit))
watch(editorH, () => nextTick(updateFit))

/* 页面实际高度（内容可能超出纸张）通过 ResizeObserver 采集 */
watch(pageWrap, (el) => {
  if (wrapRO) wrapRO.disconnect()
  if (el) {
    wrapRO = new ResizeObserver(() => {
      pageNaturalH.value = el.offsetHeight
      holderH.value = pageNaturalH.value * fitScale.value
    })
    wrapRO.observe(el)
  }
})

/* ---------- 纸张 ---------- */
function paperSize() {
  const p = resume.value.paper
  if (p.size === '__custom__') return { w: +p.customW || 210, h: +p.customH || 297 }
  return PAPERS[p.size] || PAPERS.A4
}
function paperLabel() {
  const p = resume.value.paper
  if (p.size === '__custom__') return '自定义'
  return (PAPERS[p.size] || PAPERS.A4).name.split('（')[0]
}

/* 打印线：每张纸的下边界 / 分页裁切线 */
const pageLines = computed(() => {
  const { h } = paperSize()
  const one = h * MM
  const total = Math.max(pageNaturalH.value || one, one)
  const n = Math.min(8, Math.max(1, Math.ceil((total + 2) / one)))
  const lines = []
  for (let i = 1; i <= n; i++) lines.push({ y: i * one, page: i })
  return lines
})
const previewPageCount = computed(() =>
  Math.max(1, Math.ceil((pageNaturalH.value || paperSize().h * MM) / (paperSize().h * MM))),
)
const marginPx = computed(() => (resume.value.paper.marginX || 13) * MM)

/* ---------- 捕获（临时撤掉缩放 + 隐藏打印线，保证成品干净） ---------- */
async function capturePage(dpiScale = 300 / 96) {
  const el = pageWrap.value
  if (!el) throw new Error('页面未就绪')
  const savedTransform = el.style.transform
  el.style.transform = 'none'
  el.classList.add('capture-clean')
  try {
    return await html2canvas(el, {
      scale: dpiScale,
      useCORS: true,
      backgroundColor: '#ffffff',
      windowWidth: el.scrollWidth,
      ignoreElements: (node) => node.classList?.contains('print-guide') || node.classList?.contains('print-guides'),
    })
  } finally {
    el.style.transform = savedTransform
    el.classList.remove('capture-clean')
  }
}

/* ---------- 导出 PNG / JPG ---------- */
async function exportImage(type) {
  exporting.value = true
  try {
    const canvas = await capturePage(expDpi.value / 96)
    const mime = type === 'jpg' ? 'image/jpeg' : 'image/png'
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, expQuality.value))
    downloadBlob(blob, `${fileName()}.${type}`)
    notify(`已导出 ${type.toUpperCase()}（${expDpi.value} DPI）`)
  } catch (e) {
    window.__lastExportError = e.stack || e.message
    notify('导出失败：' + e.message)
  } finally {
    exporting.value = false
  }
}

/* ---------- 导出 PDF ---------- */
async function exportPDF() {
  exporting.value = true
  try {
    const canvas = await capturePage(expDpi.value / 96)
    const { w: wmm, h: hmm } = paperSize()
    const pxPerMm = canvas.width / wmm
    const pageHpx = Math.floor(hmm * pxPerMm)
    const pdf = new jsPDF({ unit: 'mm', format: [wmm, hmm], orientation: wmm > hmm ? 'landscape' : 'portrait' })
    let rendered = 0
    let pageIndex = 0
    while (rendered < canvas.height) {
      const slice = document.createElement('canvas')
      slice.width = canvas.width
      slice.height = pageHpx
      const ctx = slice.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, slice.width, slice.height)
      ctx.drawImage(canvas, 0, -rendered)
      if (pageIndex > 0) pdf.addPage([wmm, hmm], wmm > hmm ? 'landscape' : 'portrait')
      pdf.addImage(slice.toDataURL('image/jpeg', expQuality.value), 'JPEG', 0, 0, wmm, hmm)
      rendered += pageHpx
      pageIndex += 1
    }
    pdf.save(`${fileName()}_${wmm}x${hmm}mm.pdf`)
    notify(`已导出 PDF（${pageIndex} 页 · ${expDpi.value} DPI）`)
  } catch (e) {
    window.__lastExportError = e.stack || e.message
    notify('导出失败：' + e.message)
  } finally {
    exporting.value = false
  }
}

/* ---------- 导出 HTML ---------- */
function exportHTML() {
  try {
    const el = document.querySelector('.resume-page')
    if (!el) throw new Error('页面未就绪')
    const clone = el.cloneNode(true)
    clone.querySelectorAll('.sec-hl').forEach((n) => n.classList.remove('sec-hl'))
    clone.removeAttribute('style')
    const themeCss = document.getElementById('resume-page-theme')?.textContent || ''
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(fileName())}</title>
<style>
body { margin:0; background:#e9e5db; display:flex; justify-content:center; padding:24px 8px; }
.resume-page { box-shadow:0 6px 28px rgba(20,30,50,.16); background:#fff; }
@media print { body { background:#fff; padding:0; } .resume-page { box-shadow:none !important; margin:0 !important; width:auto !important; } }
@page { margin:0; }
</style>
<style>${themeCss}</style>
</head>
<body>
<div class="resume-page">${clone.innerHTML}</div>
</body>
</html>`
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${fileName()}.html`)
    notify('已导出 HTML（自包含单文件）')
  } catch (e) {
    window.__lastExportError = e.stack || e.message
    notify('导出失败：' + e.message)
  }
}
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/* ---------- 打印 ---------- */
function onBeforePrint() { document.body.classList.add('printing') }
function onAfterPrint() { document.body.classList.remove('printing') }
function printResume() { window.print() }

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/* ---------- 导出动作分发 ---------- */
function runExport(fmt) {
  showExport.value = false
  previewOpen.value = false
  if (fmt === 'json') return exportJSON()
  if (fmt === 'html') return exportHTML()
  if (fmt === 'print') return printResume()
  if (fmt === 'png' || fmt === 'jpg') return exportImage(fmt)
  if (fmt === 'pdf') return exportPDF()
}

/* ---------- 导出前预览（像浏览器打印预览一样，按纸张逐页展示） ---------- */
const previewOpen = ref(false)
const previewFmt = ref('pdf')
const previewImgs = ref([])
const previewLoading = ref(false)
const previewZoom = ref(1)
const sheetScale = computed(() => 0.72 * previewZoom.value)
const sheetW = computed(() => Math.round(paperSize().w * MM * sheetScale.value))
const sheetH = computed(() => Math.round(paperSize().h * MM * sheetScale.value))

async function buildPreview() {
  previewLoading.value = true
  try {
    const canvas = await capturePage(1.5)
    const { w: wmm, h: hmm } = paperSize()
    const pxPerMm = canvas.width / wmm
    const pageHpx = Math.floor(hmm * pxPerMm)
    const pages = []
    for (let y = 0, i = 1; y < canvas.height; y += pageHpx, i++) {
      const s = document.createElement('canvas')
      s.width = canvas.width
      s.height = pageHpx
      const ctx = s.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, s.width, s.height)
      ctx.drawImage(canvas, 0, -y)
      pages.push({ n: i, url: s.toDataURL('image/jpeg', 0.92) })
    }
    previewImgs.value = pages
  } catch (e) {
    window.__lastExportError = e.stack || e.message
    notify('预览生成失败：' + e.message)
  } finally {
    previewLoading.value = false
  }
}

async function openPreview(fmt) {
  showExport.value = false
  previewFmt.value = fmt
  previewOpen.value = true
  await nextTick()
  await buildPreview()
}

/* 编辑悬停联动 */
async function onHoverSec(id) {
  hoverSec.value = id
  if (id) {
    await nextTick()
    document.querySelector(`[data-sec-id="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
}
</script>

<template>
  <div class="studio">
    <!-- 顶栏 -->
    <header class="topbar" :class="{ collapsed: topbarCollapsed }">
      <div class="brand">
        <span class="brand-mark">✦</span>
        <span class="brand-text">简历工坊<em>Resume Studio</em></span>
      </div>
      <div class="actions">
        <div class="preset-menu-wrap">
          <button class="tool-btn has-menu" @click="showPresets = !showPresets">
            <span class="t-long">载入预设</span><span class="t-short">预设</span>
            <svg width="10" height="10" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <Transition name="pop">
            <div v-if="showPresets" class="preset-menu card">
              <div class="pm-group">我的存档 <span class="pm-count">{{ savedList.length }}</span></div>
              <div v-if="!savedList.length" class="pm-empty">还没有存档 · 点顶部「保存存档」把当前简历存下来</div>
              <div v-for="s in savedList" :key="s.id" class="pm-saved">
                <button class="preset-item grow" @click="openSaved(s)">
                  {{ s.name }}
                  <small>{{ s.count }} 个板块 · {{ s.at }}</small>
                </button>
                <button class="pm-del" title="删除这个存档" @click.stop="deleteSaved(s)">✕</button>
              </div>
              <div class="preset-divider"></div>
              <div class="pm-group">示例模板</div>
              <button v-for="p in PRESETS" :key="p.id" class="preset-item" @click="applyPreset(p)">{{ p.name }}</button>
              <div class="preset-divider"></div>
              <button class="preset-item muted" @click="clearAll">＋ 新建空白文档</button>
            </div>
          </Transition>
        </div>
        <button class="tool-btn save-preset" @click="saveCurrentAsPreset" title="把当前简历存成本机存档，之后可随时切回、并行做多份">
          ⬇ <span class="t-long">保存存档</span><span class="t-short">存档</span>
        </button>
        <label class="tool-btn file" title="从 JSON 存档导入">导入<span class="t-long"> JSON</span><input type="file" accept=".json" hidden @change="importJSON" /></label>
        <button class="tool-btn" @click="clearAll" title="清空当前内容，从零开始">新建<span class="t-long">空白</span></button>
        <span class="save-badge" :title="'所有操作自动保存在本机浏览器中'">● {{ savedAt ? '已保存 ' + savedAt : '本地自动保存' }}</span>
        <span class="sep"></span>
        <button class="tool-btn toggle-editor" :class="{ off: !editorOpen }" @click="editorOpen = !editorOpen; nextTick(updateFit)"
          :title="editorOpen ? '收起左侧操作区' : '展开左侧操作区'">
          {{ editorOpen ? '⇤' : '⇥' }}<span class="t-long">{{ editorOpen ? ' 收起操作区' : ' 展开操作区' }}</span>
        </button>

        <!-- 唯一的导出入口：右上角 -->
        <div class="export-wrap" ref="exportWrap">
          <button class="tool-btn export-main" @click="showExport = !showExport">
            <span class="exp-main-ico">⬆</span> <span class="t-long">导出中心</span><span class="t-short">导出</span>
            <svg width="10" height="10" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <Transition name="pop">
            <div v-if="showExport" class="export-card card" @click.stop>
              <div class="exp-head">
                <div><strong>导出中心</strong><small>选格式 · 调参数 · 先预览</small></div>
                <button class="exp-x" @click="showExport = false">✕</button>
              </div>

              <div class="exp-formats">
                <button v-for="f in EXPORT_FORMATS" :key="f.id" class="exp-fmt"
                  :class="{ on: exportFmt === f.id }" @click="exportFmt = f.id">
                  <span class="fmt-ico">{{ f.icon }}</span>
                  <span class="fmt-name">{{ f.name }}</span>
                  <span class="fmt-desc">{{ f.desc }}</span>
                </button>
              </div>

              <div class="exp-params">
                <div class="exp-sub">导出参数 · {{ currentFormat.name }}</div>
                <div v-if="hasDpi" class="exp-row">
                  <label>分辨率</label>
                  <select v-model.number="expDpi" class="mini-select">
                    <option :value="150">150 DPI（快速）</option>
                    <option :value="300">300 DPI（高清 / 打印）</option>
                    <option :value="450">450 DPI（超清）</option>
                    <option :value="600">600 DPI（出版级）</option>
                  </select>
                </div>
                <div v-if="hasQuality" class="exp-row col">
                  <label>{{ exportFmt === 'jpg' ? 'JPG 压缩质量' : 'PDF 图像质量' }} · {{ Math.round(expQuality * 100) }}%</label>
                  <input v-model.number="expQuality" type="range" min="0.5" max="1" step="0.01" class="slider" />
                </div>
                <div class="exp-row"><label>纸张</label><span class="exp-static">{{ paperLabel() }} · {{ paperSize().w }}×{{ paperSize().h }}mm</span></div>
                <div class="exp-row"><label>预计页数</label><span class="exp-static">{{ previewPageCount }} 页（按当前内容自动分页）</span></div>
                <div class="exp-row"><label>文件名</label><span class="exp-static">{{ fileName() }}.{{ extOf(exportFmt) }}</span></div>
                <p v-if="exportFmt === 'html'" class="exp-note">自包含单文件（含全部样式），浏览器打开即可打印；已内置 @page 打印样式。</p>
                <p v-if="exportFmt === 'print'" class="exp-note">调用系统打印对话框。建议纸张 {{ paperLabel() }}、缩放 100%、页边距「无」，效果与预览一致。</p>
                <p v-if="exportFmt === 'json'" class="exp-note">完整存档（含每个板块的字体 / 字号 / 颜色），可用「导入 JSON」随时恢复；仅存于本机。</p>
                <p v-if="exportFmt === 'pdf'" class="exp-note">每页精确输出为 {{ paperSize().w }}×{{ paperSize().h }}mm，与下方预览逐页一致。</p>
              </div>

              <div class="exp-actions">
                <button v-if="hasPreview" class="exp-preview" @click="openPreview(exportFmt)">🔍 导出前预览（{{ previewPageCount }} 页）</button>
                <button class="exp-go" :disabled="exporting" @click="runExport(exportFmt)">
                  {{ exportFmt === 'print' ? '🖨️ 打开打印' : '⬇ 导出 ' + currentFormat.name }}
                </button>
              </div>
              <label class="exp-guides"><input type="checkbox" v-model="showGuides" /> 在纸张预览上显示打印线 / 页边界</label>
            </div>
          </Transition>
        </div>
      </div>

      <!-- 右侧胶囊：收起 / 展开整条顶栏 -->
      <button class="topbar-capsule" :class="{ collapsed: topbarCollapsed }"
        :title="topbarCollapsed ? '展开工具栏' : '收起工具栏，多留出预览空间'"
        @click="toggleTopbar">
        <span class="cap-arrow">{{ topbarCollapsed ? '▾' : '▴' }}</span>
        <span class="cap-label">{{ topbarCollapsed ? '工具栏' : '收起' }}</span>
      </button>
    </header>

    <div v-if="exporting" class="exporting-mask">正在生成（{{ expDpi }}dpi）…</div>
    <div v-if="toast" class="toast">{{ toast }}</div>

    <!-- 首次进入：本地存储提醒 -->
    <Transition name="fade">
      <div v-if="showNotice" class="notice-mask" @click.self="dismissNotice">
        <div class="notice-card">
          <div class="notice-ico">⚠</div>
          <strong>简历保存在「本机浏览器」里，属于短期存储</strong>
          <p>
            这个网站不会把你的简历上传到任何服务器，所有内容只存在<b>这台设备的浏览器</b>中。
            清理浏览器缓存、换浏览器、换设备、或用无痕模式打开，内容都可能消失。
          </p>
          <p class="notice-strong">做完请尽快用右上角「导出中心」导出 PDF / 图片 / JSON 备份，以防丢失。</p>
          <div class="notice-actions">
            <button class="tool-btn" @click="dismissNotice">我知道了</button>
            <button class="tool-btn export-main" @click="dismissNotice(); showExport = true">马上导出</button>
          </div>
        </div>
      </div>
    </Transition>

    <div class="workspace" :class="{ narrow: isNarrow, 'editor-closed': !editorOpen }">
      <!-- 简历预览（等比缩放） -->
      <main class="canvas-area" ref="canvasArea">
        <div class="page-holder" :style="{ height: holderH + 'px' }">
          <div ref="pageWrap" class="page-wrap" :style="{ transform: `scale(${fitScale})` }">
            <ResumePage :resume="resume" :highlight-sec="hoverSec" />
            <!-- 打印线：纯视觉参考，导出/打印时自动隐藏 -->
            <div class="print-guides" :class="{ hidden: !showGuides }" aria-hidden="true">
              <div class="print-guide crop tl"></div>
              <div class="print-guide crop tr"></div>
              <div class="print-guide crop bl"></div>
              <div class="print-guide crop br"></div>
              <div class="print-guide margin-line" :style="{ left: marginPx + 'px' }"></div>
              <div class="print-guide margin-line" :style="{ right: marginPx + 'px' }"></div>
              <div class="print-guide guide-badge">{{ paperLabel() }} · {{ paperSize().w }}×{{ paperSize().h }}mm 打印线</div>
              <div v-for="ln in pageLines" :key="ln.y" class="print-guide page-cut" :style="{ top: ln.y + 'px' }">
                <span>{{ ln.page === 1 ? `第 1 页下边界 · 一张 ${paperLabel()} 到这里` : `第 ${ln.page} 页下边界 / 下一页起点` }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="fit-badge mono">缩放 {{ Math.round(fitScale * 100) }}% · {{ paperSize().w }}×{{ paperSize().h }}mm · {{ previewPageCount }} 页</div>
      </main>

      <!-- 拖拽手柄 -->
      <div v-if="editorOpen" class="drag-handle" :class="isNarrow ? 'drag-h' : 'drag-v'"
        @pointerdown="onHandleDown($event, isNarrow ? 'h' : 'w')"></div>

      <!-- 操作区（可整体收起） -->
      <EditorPanel v-show="editorOpen" class="editor-area" :resume="resume" :active-sec-id="activeSecId"
        :style="!isNarrow && editorOpen ? { width: editorW + 'px' } : (isNarrow && editorOpen ? { height: editorH + 'px' } : {})"
        @select-section="activeSecId = $event" @hover-sec="onHoverSec" />
    </div>

    <!-- ============ 导出前预览：像浏览器打印预览一样 ============ -->
    <div v-if="previewOpen" class="preview-overlay" @click.self="previewOpen = false">
      <div class="preview-modal">
        <header class="preview-head">
          <div class="preview-title">
            <strong>导出预览</strong>
            <span>· {{ formatName(previewFmt) }} · {{ paperLabel() }} {{ paperSize().w }}×{{ paperSize().h }}mm · {{ previewImgs.length }} 页</span>
          </div>
          <div class="preview-tools">
            <label class="zoom-ctl">缩放
              <select v-model.number="previewZoom" class="mini-select">
                <option :value="0.6">60%</option>
                <option :value="0.8">80%</option>
                <option :value="1">100%</option>
                <option :value="1.3">130%</option>
              </select>
            </label>
            <button class="tool-btn" :disabled="previewLoading" @click="buildPreview">↻ 刷新</button>
            <button class="tool-btn" @click="previewOpen = false">✕ 关闭</button>
          </div>
        </header>

        <div class="preview-scroll">
          <div v-if="previewLoading" class="preview-loading">正在生成逐页预览…</div>
          <template v-else>
            <div v-for="p in previewImgs" :key="p.n" class="preview-page-wrap">
              <div class="preview-sheet" :style="{ width: sheetW + 'px', height: sheetH + 'px' }">
                <img :src="p.url" :style="{ width: sheetW + 'px', height: sheetH + 'px' }" alt="" />
                <div class="sheet-crop tl"></div><div class="sheet-crop tr"></div>
                <div class="sheet-crop bl"></div><div class="sheet-crop br"></div>
              </div>
              <div class="preview-sheet-label">第 {{ p.n }} 页 / 共 {{ previewImgs.length }} 页 · {{ paperSize().w }}×{{ paperSize().h }}mm</div>
            </div>
          </template>
        </div>

        <footer class="preview-foot">
          <span>与浏览器打印预览一致：每页一张 {{ paperLabel() }} 纸，虚线角标为纸张裁切边界。</span>
          <div class="preview-foot-btns">
            <button class="tool-btn" @click="previewOpen = false">返回修改</button>
            <button v-if="previewFmt === 'print'" class="tool-btn export-main" @click="runExport('print')">🖨️ 打开打印</button>
            <button v-else class="tool-btn export-main" :disabled="exporting" @click="runExport(previewFmt)">⬇ 确认导出 {{ formatName(previewFmt) }}</button>
          </div>
        </footer>
      </div>
    </div>
    <footer class="site-beian">
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">京ICP备2026078608号</a>
      <span class="site-beian-sep">&middot;</span>
      <a href="https://beian.mps.gov.cn/#/query/webSearch?code=11010502064463" target="_blank" rel="noopener noreferrer"><img src="/beian-icon.png" alt="" class="site-beian-icon" />京公网安备11010502064463号</a>
    </footer>
  </div>
</template>

<style scoped>
.studio { height: 100dvh; display: flex; flex-direction: column; }

/* ---- 顶栏 ---- */
.topbar {
  min-height: 58px; flex: none;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  background: linear-gradient(180deg, #fffdf8, var(--panel));
  border-bottom: 1px solid var(--line); padding: 8px 16px;
  box-shadow: 0 1px 6px rgba(43,43,40,.06);
  flex-wrap: nowrap;              /* 永远一排，绝不折行 */
  position: relative; z-index: 40;
  transition: min-height .18s ease, padding .18s ease;
}
/* 收起态：只剩右侧胶囊 */
.topbar.collapsed { min-height: 30px; padding: 3px 12px; }
.topbar.collapsed .brand,
.topbar.collapsed .actions { display: none; }

/* 右侧胶囊按钮 */
.topbar-capsule {
  flex: none; display: inline-flex; align-items: center; gap: 4px;
  background: var(--panel-2); border: 1px solid var(--line-2);
  border-radius: 999px; padding: 3px 10px 3px 8px;
  font-size: 11px; color: var(--ink-3); font-family: inherit; cursor: pointer;
  transition: all .16s ease; box-shadow: var(--shadow-sm);
  white-space: nowrap;
}
.topbar-capsule:hover { color: var(--accent); border-color: var(--accent); background: var(--accent-soft); }
.topbar-capsule .cap-arrow { font-size: 9px; line-height: 1; }
.topbar-capsule.collapsed { color: var(--accent); border-color: var(--accent-soft); background: var(--accent-soft); }

.brand { display: flex; align-items: center; gap: 9px; flex: none; }
.brand-mark {
  width: 32px; height: 32px; display: grid; place-items: center;
  background: linear-gradient(135deg, var(--accent), #557a99); color: #fff;
  border-radius: 9px; font-size: 15px;
  box-shadow: 0 3px 10px rgba(62, 92, 118, 0.35);
}
.brand-text { font-weight: 700; color: var(--ink); font-size: 14.5px; }
.brand-text em { font-style: normal; font-size: 10px; color: var(--ink-3); margin-left: 6px; letter-spacing: 0.08em; }

/* 注意：这里绝不能设 overflow:hidden —— 导出中心/预设下拉是 .actions 内的
   position:absolute 子元素，一旦被裁剪就会整体不可见（下拉「点了没反应」）。 */
.actions { display: flex; align-items: center; gap: 7px; flex-wrap: nowrap; min-width: 0; overflow: visible; }
/* 宽屏用长文案，窄屏换短文案（靠媒体查询切换，不靠滚动） */
.t-short { display: none; }
.t-long { display: inline; }
.sep { width: 1px; height: 18px; background: var(--line-2); margin: 0 3px; }
.save-badge { font-size: 11px; color: var(--green); white-space: nowrap; padding: 0 4px; }

.tool-btn {
  background: var(--panel-2); border: 1px solid var(--line); border-radius: 9px;
  padding: 7px 13px; font-size: 12.5px; color: var(--ink-2);
  transition: all 0.16s ease; display: inline-flex; align-items: center; gap: 5px;
  font-family: inherit; box-shadow: var(--shadow-sm);
}
.tool-btn:hover { border-color: var(--accent); color: var(--accent); background: #fff; transform: translateY(-1px); }
.tool-btn:disabled { opacity: 0.5; cursor: wait; }
.tool-btn.file { cursor: pointer; }
.tool-btn.toggle-editor { color: var(--accent); border-color: var(--accent-soft); background: var(--accent-soft); }
.tool-btn.toggle-editor:hover { background: #dbe7f0; }
.tool-btn.toggle-editor.off { color: var(--ink-3); }

/* 预设下拉 */
.preset-menu-wrap { position: relative; }
.preset-menu {
  position: absolute; top: calc(100% + 6px); left: 0; z-index: 80;
  min-width: 210px; padding: 6px; display: flex; flex-direction: column; gap: 2px;
  background: var(--panel); border: 1px solid var(--line-2);
  box-shadow: var(--shadow-lg); border-radius: 12px;
}
.preset-item {
  background: none; border: 0; text-align: left; border-radius: 8px;
  padding: 10px 13px; font-size: 13px; color: var(--ink-2); font-family: inherit;
  transition: all 0.14s ease;
}
.preset-item:hover { background: var(--panel-2); color: var(--accent); transform: translateX(2px); }
.preset-item.muted { color: var(--ink-3); font-size: 12px; }
.preset-divider { height: 1px; background: var(--line); margin: 4px 2px; }

/* 我的存档 */
.save-preset { color: var(--accent); border-color: var(--accent-soft); background: var(--accent-soft); font-weight: 600; }
.save-preset:hover { background: #dbe7f0; }
.pm-group {
  display: flex; align-items: center; gap: 6px;
  font-size: 11px; font-weight: 700; color: var(--ink-3);
  letter-spacing: 0.06em; padding: 7px 13px 4px; text-transform: uppercase;
}
.pm-count {
  font-size: 10px; background: var(--accent-soft); color: var(--accent);
  border-radius: 999px; padding: 1px 7px; font-weight: 700; letter-spacing: 0;
}
.pm-empty { font-size: 11.5px; color: var(--ink-3); padding: 2px 13px 8px; line-height: 1.5; }
.pm-saved { display: flex; align-items: stretch; gap: 2px; }
.pm-saved .preset-item { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.pm-saved .preset-item small { font-size: 10.5px; color: var(--ink-3); font-weight: 400; }
.pm-saved .preset-item:hover small { color: var(--accent); }
.pm-del {
  flex: none; width: 26px; background: none; border: 0; border-radius: 8px;
  color: var(--ink-3); font-size: 11px; cursor: pointer; transition: all .14s;
}
.pm-del:hover { background: #f6e2da; color: var(--terra); }
.preset-menu { min-width: 268px; max-height: min(70vh, 520px); overflow: auto; }

/* 首次进入提醒弹窗 */
.notice-mask {
  position: fixed; inset: 0; z-index: 200; display: grid; place-items: center;
  background: rgba(30, 40, 55, 0.42); backdrop-filter: blur(2px); padding: 20px;
}
.notice-card {
  width: min(460px, calc(100vw - 32px));
  background: var(--panel); border: 1px solid var(--line-2); border-radius: 16px;
  box-shadow: 0 24px 60px rgba(30, 40, 55, 0.3);
  padding: 22px 20px 18px; display: flex; flex-direction: column; gap: 10px;
  border-top: 4px solid var(--terra);
}
.notice-ico {
  width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px;
  background: #fbeade; color: var(--terra); font-size: 17px; margin-bottom: 2px;
}
.notice-card strong { font-size: 15px; color: var(--ink); line-height: 1.45; }
.notice-card p { font-size: 12.5px; color: var(--ink-2); line-height: 1.65; margin: 0; }
.notice-card p b { color: var(--accent); }
.notice-strong {
  background: #fdf3ec; border: 1px solid #f2d7c6; border-radius: 9px;
  padding: 9px 11px; color: var(--terra) !important; font-weight: 600;
}
.notice-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px; }
.fade-enter-active, .fade-leave-active { transition: opacity .2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.pop-enter-active, .pop-leave-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(-4px); }

/* ---- 导出中心 ---- */
.export-wrap { position: relative; }
.export-main {
  background: linear-gradient(135deg, var(--terra), #a85430);
  color: #fff; border-color: transparent; font-weight: 600;
  box-shadow: 0 3px 10px rgba(196, 105, 63, 0.35);
}
.export-main:hover { color: #fff; border-color: transparent; background: linear-gradient(135deg, #cf7346, #b25c35); transform: translateY(-1px); box-shadow: 0 5px 14px rgba(196,105,63,.45); }
.exp-main-ico { font-size: 13px; }

.export-card {
  position: absolute; top: calc(100% + 10px); right: 0; z-index: 90;
  width: 380px; max-width: calc(100vw - 24px);
  padding: 14px; border-radius: 14px;
  background: var(--panel); border: 1px solid var(--line-2);
  box-shadow: 0 18px 44px rgba(30, 40, 55, 0.24);
  max-height: calc(100vh - 90px); overflow: auto;
}
.exp-head { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 12px; }
.exp-head strong { display: block; font-size: 15px; color: var(--ink); }
.exp-head small { display: block; font-size: 11px; color: var(--ink-3); margin-top: 2px; }
.exp-x { background: none; border: 0; color: var(--ink-3); font-size: 15px; padding: 2px 5px; }
.exp-x:hover { color: var(--terra); }

.exp-formats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
.exp-fmt {
  border: 1px solid var(--line); background: #fff; border-radius: 9px;
  padding: 9px 6px; display: flex; flex-direction: column; align-items: center; gap: 2px;
  font-family: inherit; transition: all .15s ease;
}
.exp-fmt:hover { border-color: var(--terra); transform: translateY(-1px); }
.exp-fmt.on { border-color: var(--terra); background: var(--terra-soft); box-shadow: 0 0 0 1px var(--terra); }
.fmt-ico { font-size: 17px; line-height: 1.3; }
.fmt-name { font-size: 12px; font-weight: 600; color: var(--ink); }
.fmt-desc { font-size: 10px; color: var(--ink-3); text-align: center; }

.exp-params { margin-top: 14px; border-top: 1px solid var(--line); padding-top: 11px; }
.exp-sub { font-size: 11.5px; font-weight: 700; color: var(--accent); letter-spacing: .04em; margin-bottom: 9px; }
.exp-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; font-size: 12px; }
.exp-row.col { flex-direction: column; align-items: stretch; gap: 4px; }
.exp-row label { color: var(--ink-2); flex: none; }
.exp-row .mini-select { width: 190px; font-size: 12px; padding: 5px 7px; }
.exp-static { color: var(--ink); font-size: 11.5px; text-align: right; word-break: break-all; }
.exp-note { font-size: 11px; color: var(--ink-2); background: var(--panel-2); border-left: 3px solid var(--accent); padding: 7px 9px; border-radius: 4px; line-height: 1.55; margin-top: 8px; }
.slider { width: 100%; accent-color: var(--terra); }

.exp-actions { display: flex; flex-direction: column; gap: 7px; margin-top: 12px; }
.exp-preview {
  background: var(--accent-soft); border: 1px solid #cdddea; color: var(--accent);
  border-radius: 9px; padding: 9px 12px; font-size: 12.5px; font-family: inherit;
}
.exp-preview:hover { background: #dbe7f0; }
.exp-go {
  background: linear-gradient(135deg, var(--terra), #a85430); color: #fff; border: 0;
  border-radius: 9px; padding: 10px 12px; font-size: 13px; font-weight: 600; font-family: inherit;
  box-shadow: 0 3px 10px rgba(196,105,63,.3);
}
.exp-go:hover { background: linear-gradient(135deg, #cf7346, #b25c35); }
.exp-go:disabled { opacity: .55; }
.exp-guides { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--ink-3); margin-top: 10px; }

/* ---- 工作区 ---- */
.workspace { flex: 1; display: flex; min-height: 0; }
.workspace.narrow { flex-direction: column; }

.drag-handle { flex: none; background: transparent; transition: background .2s; position: relative; z-index: 30; }
.drag-v { width: 7px; cursor: col-resize; margin: 0 -3px; }
.drag-h { height: 9px; cursor: row-resize; margin: -4px 0; }
.drag-handle:hover, .drag-handle:active { background: var(--accent-soft); }
.drag-handle::after { content: ''; position: absolute; border-radius: 3px; background: var(--line-2); }
.drag-v::after { top: 50%; left: 2px; transform: translateY(-50%); width: 2px; height: 44px; }
.drag-h::after { left: 50%; top: 3px; transform: translateX(-50%); height: 2px; width: 44px; }

.canvas-area {
  flex: 1; overflow: auto; padding: 30px;
  background:
    radial-gradient(circle at 18% 12%, rgba(62, 92, 118, 0.07), transparent 42%),
    radial-gradient(circle at 85% 80%, rgba(196, 105, 63, 0.05), transparent 40%),
    var(--bg);
  position: relative; min-height: 0;
}
.workspace.narrow .canvas-area { flex: 1; min-height: 0; }
.page-holder { display: flex; justify-content: center; }
.page-wrap { transform-origin: top center; flex: none; position: relative; }
.fit-badge {
  position: sticky; left: 12px; bottom: 10px; display: inline-block;
  font-size: 10px; color: var(--ink-3);
  background: rgba(255,253,248,.9); border: 1px solid var(--line);
  border-radius: 999px; padding: 3px 11px; font-family: var(--mono);
}
.editor-area { flex: none; }

/* ---- 打印线（纯视觉参考，不进成品） ---- */
.print-guides { position: absolute; inset: 0; pointer-events: none; z-index: 6; }
.print-guides.hidden { display: none; }
.capture-clean .print-guides { display: none !important; }
.print-guide { position: absolute; }
.crop { width: 16px; height: 16px; border: 0 solid rgba(196,105,63,.9); }
.crop.tl { top: -8px; left: -8px; border-top-width: 2px; border-left-width: 2px; }
.crop.tr { top: -8px; right: -8px; border-top-width: 2px; border-right-width: 2px; }
.crop.bl { bottom: -8px; left: -8px; border-bottom-width: 2px; border-left-width: 2px; }
.crop.br { bottom: -8px; right: -8px; border-bottom-width: 2px; border-right-width: 2px; }
.margin-line { top: 0; bottom: 0; border-left: 1px dashed rgba(62,92,118,.4); }
.guide-badge {
  top: -26px; left: -8px; font-size: 10px; color: #fff;
  background: rgba(62,92,118,.92); padding: 2px 9px; border-radius: 4px; white-space: nowrap;
}
.page-cut { left: -16px; right: -16px; border-top: 1.5px dashed rgba(196,105,63,.95); }
.page-cut span {
  position: absolute; right: -16px; top: -21px; font-size: 10px; color: #fff;
  background: rgba(196,105,63,.94); padding: 2px 9px; border-radius: 4px; white-space: nowrap;
}

.exporting-mask {
  position: fixed; inset: 0; z-index: 120;
  background: rgba(30, 28, 24, 0.55); color: #fff;
  display: grid; place-items: center; font-size: 15px; letter-spacing: 0.1em;
}
.toast {
  position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%);
  z-index: 130; background: #2c2a24; color: #f5f2ea;
  padding: 10px 18px; border-radius: 9px; font-size: 13px;
  box-shadow: 0 8px 24px rgba(0,0,0,.28); max-width: 80vw;
}

/* ---- 导出前预览（浏览器打印预览风格） ---- */
.preview-overlay {
  position: fixed; inset: 0; z-index: 110; background: rgba(38, 36, 31, .72);
  display: grid; place-items: center; padding: 18px;
}
.preview-modal {
  width: min(1080px, 96vw); height: min(92vh, 900px);
  background: var(--bg); border-radius: 14px; box-shadow: var(--shadow-lg);
  display: flex; flex-direction: column; overflow: hidden;
}
.preview-head {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 11px 16px; background: var(--panel); border-bottom: 1px solid var(--line);
}
.preview-title strong { font-size: 15px; color: var(--ink); }
.preview-title span { font-size: 11.5px; color: var(--ink-3); margin-left: 6px; }
.preview-tools { display: flex; align-items: center; gap: 7px; }
.zoom-ctl { display: flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--ink-2); }
.zoom-ctl .mini-select { width: 82px; padding: 5px 6px; font-size: 11.5px; }
.preview-scroll {
  flex: 1; overflow: auto; padding: 26px 20px 34px;
  display: flex; flex-direction: column; align-items: center; gap: 22px;
  background:
    radial-gradient(circle at 20% 10%, rgba(62,92,118,.08), transparent 45%),
    var(--bg-2, #e7e3d8);
}
.preview-loading { font-size: 13px; color: var(--ink-2); padding: 40px; }
.preview-page-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.preview-sheet { position: relative; background: #fff; box-shadow: 0 8px 26px rgba(30,40,55,.22); }
.preview-sheet img { display: block; object-fit: fill; }
.sheet-crop { position: absolute; width: 14px; height: 14px; border: 0 solid rgba(196,105,63,.85); }
.sheet-crop.tl { top: -7px; left: -7px; border-top-width: 2px; border-left-width: 2px; }
.sheet-crop.tr { top: -7px; right: -7px; border-top-width: 2px; border-right-width: 2px; }
.sheet-crop.bl { bottom: -7px; left: -7px; border-bottom-width: 2px; border-left-width: 2px; }
.sheet-crop.br { bottom: -7px; right: -7px; border-bottom-width: 2px; border-right-width: 2px; }
.preview-sheet-label { font-size: 11px; color: var(--ink-3); font-family: var(--mono); }
.preview-foot {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 16px; background: var(--panel); border-top: 1px solid var(--line); flex-wrap: wrap;
}
.preview-foot > span { font-size: 11.5px; color: var(--ink-3); }
.preview-foot-btns { display: flex; gap: 8px; }

/* ---- 手机 / 窄屏 ---- */
@media (max-width: 900px) {
  .studio { height: 100dvh; }
  .workspace { flex-direction: column; }
  .canvas-area { padding: 24px 12px 12px; overflow: auto; }
  .page-holder { align-items: flex-start; }
  .fit-badge { position: fixed; left: 10px; bottom: 10px; z-index: 50; }
  .drag-handle { pointer-events: auto; }
  .save-badge { display: none; }

  /* 窄屏下拉一律居中浮层，避免因按钮不在屏幕右侧而溢出屏幕 */
  .preset-menu,
  .export-card {
    position: fixed; left: 50%; right: auto; transform: translateX(-50%);
    top: 64px; width: calc(100vw - 20px); max-width: 480px;
    max-height: calc(100dvh - 84px); overflow: auto;
    margin: 0;
  }
  .pop-enter-from, .pop-leave-to { opacity: 0; transform: translateX(-50%) translateY(-6px); }
  .topbar { padding: 7px 8px; gap: 6px; }
  .topbar.collapsed { padding: 3px 8px; }
  .brand-text em { display: none; }
  .brand-mark { width: 26px; height: 26px; font-size: 13px; border-radius: 7px; }
  .brand-text { font-size: 12.5px; }
  /* 一排不折行：靠缩小按钮 + 换短文案，不滚动 */
  .actions {
    flex: 1 1 auto; gap: 4px; overflow: visible; min-width: 0;
  }
  .tool-btn {
    padding: 5px 7px; font-size: 11px; white-space: nowrap; flex: none;
    gap: 3px; border-radius: 7px;
  }
  .tool-btn svg { width: 8px; height: 8px; }
  .t-long { display: none; }
  .t-short { display: inline; }
  .sep { margin: 0 1px; height: 15px; }
  .brand { gap: 6px; flex: none; }
  .topbar-capsule { padding: 2px 7px 2px 6px; font-size: 10px; gap: 3px; }
  .topbar-capsule .cap-label { display: none; }
}

/* 超窄屏（<460px）：只留品牌图标，把宽度全让给按钮 */
@media (max-width: 460px) {
  .topbar { padding: 6px 5px; gap: 3px; }
  .brand-text { display: none; }
  .brand-mark { width: 24px; height: 24px; font-size: 12px; /* 再窄也不折行 */ }
  .tool-btn { padding: 4px 5px; font-size: 10.5px; gap: 2px; }
  .actions { gap: 2px; }
  .sep { display: none; }
  .topbar-capsule { padding: 2px 6px; }
}

/* 极窄屏（<380px）：品牌图标也让位，保证一排按钮完整不裁切 */
@media (max-width: 380px) {
  .brand { display: none; }
  .topbar { padding: 6px 4px; gap: 3px; }
  .actions { gap: 2px; }
  .tool-btn { padding: 4px 4px; font-size: 9.5px; gap: 1px; }
}

/* 顶栏收起后不再需要胶囊挤压 */
.topbar.collapsed .topbar-capsule { margin-left: auto; }

@media print {
  .topbar, .editor-area, .exporting-mask, .toast, .drag-handle, .fit-badge,
  .print-guides, .preview-overlay, .notice-mask { display: none !important; }
  .workspace, .canvas-area { display: block; overflow: visible; padding: 0; background: #fff; }
  .page-holder { display: block; height: auto !important; }
  .page-wrap { transform: none !important; box-shadow: none !important; }
  :global(.resume-page) { box-shadow: none !important; margin: 0 !important; width: auto !important; }
}

/* ===== 网站备案信息 ===== */
.site-beian {
  flex: 0 0 auto;
  padding: 10px 16px 14px;
  border-top: 1px solid rgba(0, 0, 0, 0.07);
  background: #fbfaf7;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px 10px;
  font-size: 11.5px;
  color: #8a8578;
}
.site-beian a {
  display: inline-flex;
  align-items: center;
  color: inherit;
  text-decoration: none;
  transition: color 0.2s;
}
.site-beian a:hover { color: #6b5f4d; }
.site-beian-sep { opacity: 0.45; }
.site-beian-icon {
  display: inline-block;
  width: 15px;
  height: 15px;
  max-width: none;
  flex: 0 0 auto;
  margin-right: 4px;
  vertical-align: -3px;
}
@media print {
  .site-beian { display: none !important; }
}
</style>