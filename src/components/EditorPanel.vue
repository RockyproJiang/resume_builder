<script setup>
/**
 * EditorPanel —— 左侧编辑器
 * 直接修改传入的 resume 对象（Vue 响应式），配合 App.vue 的自动保存。
 */
import { ref, computed, watch } from 'vue'
import { THEMES, PAPERS, FONTS, FONT_GROUPS, AVATAR_SHAPES, defaultSecStyle, normalizeSecStyle, defaultHeaderStyle } from '../presets.js'

const props = defineProps({
  resume: { type: Object, required: true },
  activeSecId: { type: String, default: '' },
})

const emit = defineEmits(['select-section', 'hover-sec'])

/* ---------- 字体下拉分组 ---------- */
const latinFonts = computed(() => FONTS.filter((f) => f.group === 'latin'))
const cjkFonts = computed(() => FONTS.filter((f) => f.group === 'cjk' || f.group === 'both'))
function fontsOfGroup(g) { return FONTS.filter((f) => f.group === g) }
const DEFAULT_TEXT = '#1F2937'
const DEFAULT_TITLE = '#0B2447'

/* 头部排版：局部调整姓名 / 标签 / 联系方式（旧存档缺字段时归一化补默认） */
const hs = computed(() => props.resume.basics.headerStyle || (props.resume.basics.headerStyle = defaultHeaderStyle()))

/* 兜底：无论存档多旧，每个板块都有 style 对象 */
watch(() => props.resume.sections, (secs) => {
  if (Array.isArray(secs)) secs.forEach(normalizeSecStyle)
}, { immediate: true, deep: false })

/* ---------- 操作区板块卡片：每个板块用不同色，一眼区分 ----------
   注意：这是【操作器（左侧编辑器）】的视觉区分，简历页本身仍由「主题样式」
   统一控制颜色（用户要求）。这里只让左侧的板块列表卡片好认、好归类。 */
const SEC_UI_COLORS = [
  { line: '#3E6DA8', soft: '#EAF1F8', ink: '#234B78' }, // 蓝
  { line: '#2F7D72', soft: '#E7F3F0', ink: '#1F5750' }, // 青绿
  { line: '#C4693F', soft: '#FBEEE6', ink: '#9A4B27' }, // 赤陶
  { line: '#7B4B6B', soft: '#F3EBF0', ink: '#5A3450' }, // 紫
  { line: '#4B6B2F', soft: '#EEF3E7', ink: '#35501F' }, // 橄榄绿
  { line: '#9A6B2F', soft: '#F6EFE6', ink: '#6F4C1F' }, // 琥珀
  { line: '#3F5B7B', soft: '#E9EEF4', ink: '#2A4060' }, // 灰蓝
  { line: '#8A3B8A', soft: '#F4EBF4', ink: '#602060' }, // 品红
]
function secColor(i) {
  return SEC_UI_COLORS[((i % SEC_UI_COLORS.length) + SEC_UI_COLORS.length) % SEC_UI_COLORS.length]
}

/* ---------- 板块级字体模式 ---------- */
const openStyleId = ref('')
function secFontMode(sec) {
  const s = sec.style || {}
  if (s.latinFont && s.cjkFont) return 'split'
  if (s.font) return 'single'
  return 'global'
}
function setSecFontMode(sec, mode) {
  const s = sec.style || (sec.style = defaultSecStyle())
  if (mode === 'global') { s.font = ''; s.latinFont = ''; s.cjkFont = '' }
  else if (mode === 'single') { s.latinFont = ''; s.cjkFont = ''; s.font = s.font || 'yahei' }
  else { s.font = ''; s.latinFont = s.latinFont || 'arial'; s.cjkFont = s.cjkFont || 'yahei' }
}

const MARGIN_PRESETS = [
  { name: '紧凑', x: 8, y: 8 },
  { name: '标准', x: 13, y: 11 },
  { name: '宽松', x: 20, y: 18 },
  { name: '极简', x: 6, y: 6 },
]

const panel = ref('sections')   // sections | basics | style | paper
const TYPE_LABEL = {
  timeline: '时间线条目',
  awards: '荣誉列表',
  cards: '卡片组',
  quote: '语录',
  bullets: '纯列表',
}

let _uid = 0
const uid = () => `sec-${Date.now().toString(36)}-${(_uid++).toString(36)}`

/* ---------- 板块管理 ---------- */
function moveSection(i, dir) {
  const s = props.resume.sections
  const j = i + dir
  if (j < 0 || j >= s.length) return
  ;[s[i], s[j]] = [s[j], s[i]]
}

function removeSection(i) {
  if (!confirm('确定删除该板块？')) return
  props.resume.sections.splice(i, 1)
}

function addSection(type) {
  props.resume.sections.push(newSection(type))
}

function newSection(type) {
  const base = { id: uid(), title: '新板块', type, columns: 1, items: [], style: defaultSecStyle() }
  if (type === 'timeline') base.items = [{ date: '2026.01 – 2026.06', title: '条目标题', sub: '', meta: '', bullets: ['要点描述……'], chips: [] }]
  if (type === 'awards') base.items = [{ strong: '奖项名称', detail: '级别 / 分数', role: '' }]
  if (type === 'cards') base.items = [{ title: '卡片标题', chips: ['标签'], bullets: ['描述……'] }]
  if (type === 'quote') base.items = [{ text: '一段展现个性的话。' }]
  if (type === 'bullets') base.items = [{ text: '列表项……' }]
  return base
}

function addItem(sec) {
  const t = sec.type
  if (t === 'timeline') sec.items.push({ date: '', title: '', sub: '', meta: '', bullets: [''], chips: [] })
  else if (t === 'awards') sec.items.push({ strong: '', detail: '', role: '' })
  else if (t === 'cards') sec.items.push({ title: '', chips: [], bullets: [''] })
  else if (t === 'quote') sec.items.push({ text: '' })
  else sec.items.push({ text: '' })
}

function removeItem(sec, i) { sec.items.splice(i, 1) }
function moveItem(sec, i, dir) {
  const j = i + dir
  if (j < 0 || j >= sec.items.length) return
  ;[sec.items[i], sec.items[j]] = [sec.items[j], sec.items[i]]
}
function addBullet(it) { it.bullets.push('') }
function removeBullet(it, i) { it.bullets.splice(i, 1) }
function addChip(it) { it.chips.push('') }
function removeChip(it, i) { it.chips.splice(i, 1) }
function moveItemUp(sec, i) { moveItem(sec, i, -1) }
function moveItemDown(sec, i) { moveItem(sec, i, 1) }

/* ---------- 基本信息编辑 ---------- */
function onAvatarFile(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => { props.resume.basics.avatar = reader.result }
  reader.readAsDataURL(file)
  e.target.value = ''
}

const emptyPill = computed(() => props.resume.basics.pills.filter((p) => !p.trim()).length)

/* ---------- 主题 ---------- */
function setTheme(id) {
  props.resume.theme = id
  if (id !== '__custom__') props.resume.customTheme = null
}

function applyPresetTheme(t) {
  props.resume.theme = '__custom__'
  props.resume.customTheme = { ...t }
}
</script>

<template>
  <aside class="editor">
    <!-- 顶部切换：四个板块各用一个颜色，当前项一眼可辨 -->
    <nav class="ed-tabs">
      <button class="tab-sections" :class="{ on: panel === 'sections' }" @click="panel = 'sections'">
        <span class="tab-ico">▦</span><span>板块</span>
      </button>
      <button class="tab-basics" :class="{ on: panel === 'basics' }" @click="panel = 'basics'">
        <span class="tab-ico">✎</span><span>基本信息</span>
      </button>
      <button class="tab-style" :class="{ on: panel === 'style' }" @click="panel = 'style'">
        <span class="tab-ico">◐</span><span>主题样式</span>
      </button>
      <button class="tab-paper" :class="{ on: panel === 'paper' }" @click="panel = 'paper'">
        <span class="tab-ico">▤</span><span>纸张</span>
      </button>
    </nav>

    <div class="ed-body">
      <!-- ============ 板块 ============ -->
      <div v-if="panel === 'sections'">
        <div class="panel-banner"><span class="tab-ico">▦</span> 板块内容 <small>增删 / 排序 / 单双栏 / 每板块独立样式</small></div>
        <div class="hint">点击板块名可展开编辑。所有内容均可增删改、上下移动，板块支持 1/2 栏排版。</div>

        <div v-for="(sec, si) in resume.sections" :key="sec.id" class="sec-box" :class="{ on: activeSecId === sec.id }"
          :style="{ borderLeftColor: secColor(si).ink }"
          @mouseenter="emit('hover-sec', sec.id)" @mouseleave="emit('hover-sec', '')">
          <div class="sec-head" @click="emit('select-section', sec.id)" :style="{ background: secColor(si).soft }">
            <span class="sec-arrow" @click.stop="moveSection(si, -1)" title="上移">▲</span>
            <span class="sec-dot" :style="{ background: secColor(si).ink }" :title="'操作区板块标识色（仅左侧列表区分，不影响简历页）'"></span>
            <span class="sec-name">{{ sec.title || '(未命名)' }}</span>
            <span class="sec-type">{{ TYPE_LABEL[sec.type] }}</span>
            <span class="sec-arrow" @click.stop="moveSection(si, 1)" title="下移">▼</span>
            <button class="icon-btn danger" title="删除板块" @click.stop="removeSection(si)">✕</button>
          </div>

          <div class="sec-tools">
            <label class="inline-label">
              标题 <input v-model="sec.title" class="mini-input" placeholder="板块标题" />
            </label>
            <label v-if="sec.type !== 'quote' && sec.type !== 'bullets'" class="inline-label">
              栏数
              <select v-model.number="sec.columns" class="mini-select">
                <option :value="1">单栏</option>
                <option :value="2">双栏</option>
              </select>
            </label>
            <button class="mini-btn" @click="addItem(sec)">＋ 条目</button>
            <button class="mini-btn" :class="{ on: openStyleId === sec.id }" @click="openStyleId = openStyleId === sec.id ? '' : sec.id">
              {{ openStyleId === sec.id ? '▾ 收起样式' : '▸ 本板块样式' }}
            </button>
          </div>

          <!-- 板块级样式：字号 / 字体 / 排版 / 颜色（覆盖全局，但随全局字号等比缩放） -->
          <div v-if="openStyleId === sec.id" class="sec-style">
            <div class="sec-group">
              <div class="sec-sub">字号与字体 <span class="lbl-en">Size &amp; Font</span></div>
            <div class="field">
              <label>板块字号 {{ Math.round((sec.style?.sizeScale || 1) * 100) }}%（相对正文）</label>
              <input v-model.number="sec.style.sizeScale" type="range" min="0.75" max="1.45" step="0.01" class="slider" />
            </div>
            <div class="field">
              <label>字体</label>
              <div class="seg-row">
                <button class="mini-btn tiny" :class="{ on: secFontMode(sec) === 'global' }" @click="setSecFontMode(sec, 'global')">跟随全局</button>
                <button class="mini-btn tiny" :class="{ on: secFontMode(sec) === 'single' }" @click="setSecFontMode(sec, 'single')">单套</button>
                <button class="mini-btn tiny" :class="{ on: secFontMode(sec) === 'split' }" @click="setSecFontMode(sec, 'split')">中西分开</button>
              </div>
            </div>
            <div v-if="secFontMode(sec) === 'single'" class="field">
              <select v-model="sec.style.font" class="mini-select full">
                <optgroup v-for="g in FONT_GROUPS" :key="g.group" :label="g.label">
                  <option v-for="f in fontsOfGroup(g.group)" :key="f.id" :value="f.id">{{ f.name }}</option>
                </optgroup>
              </select>
            </div>
            <div v-else-if="secFontMode(sec) === 'split'" class="row2">
              <div class="field">
                <label>西文</label>
                <select v-model="sec.style.latinFont" class="mini-select full">
                  <option v-for="f in latinFonts" :key="f.id" :value="f.id">{{ f.name }}</option>
                </select>
              </div>
              <div class="field">
                <label>中文</label>
                <select v-model="sec.style.cjkFont" class="mini-select full">
                  <option v-for="f in cjkFonts" :key="f.id" :value="f.id">{{ f.name }}</option>
                </select>
              </div>
            </div>

            <!-- 内容排版：行间距 / 字间距 / 对齐 / 粗体 / 斜体 / 左右空隙（每个板块独立） -->
              </div>
              <div class="sec-group">
                <div class="sec-sub">文字排版 <span class="lbl-en">Typography</span></div>
            <div class="field">
              <label>行间距 {{ sec.style.lineHeight || '跟随正文' }}<span class="lbl-en">Line height</span></label>
              <div class="row2">
                <input v-model="sec.style.lineHeight" class="mini-input" placeholder="如 1.6" />
                <button class="mini-btn tiny" @click="sec.style.lineHeight = ''">跟随</button>
              </div>
            </div>
            <div class="field">
              <label>字间距 {{ sec.style.letterSpacing ? sec.style.letterSpacing + 'px' : '0' }}<span class="lbl-en">Letter spacing</span></label>
              <div class="row2">
                <input v-model.number="sec.style.letterSpacing" type="number" step="0.1" min="0" max="5" class="mini-input" placeholder="px，如 0.4" />
                <button class="mini-btn tiny" @click="sec.style.letterSpacing = ''">默认</button>
              </div>
            </div>
            <div class="row2">
              <div class="field">
                <label>对齐</label>
                <select v-model="sec.style.textAlign" class="mini-select full">
                  <option value="">跟随</option>
                  <option value="left">左对齐</option>
                  <option value="center">居中</option>
                  <option value="right">右对齐</option>
                  <option value="justify">两端对齐</option>
                </select>
              </div>
              <div class="field">
                <label>粗细</label>
                <select v-model="sec.style.fontWeight" class="mini-select full">
                  <option value="">跟随</option>
                  <option value="400">常规</option>
                  <option value="600">中粗</option>
                  <option value="700">加粗</option>
                </select>
              </div>
            </div>
            <div class="row2">
              <div class="field">
                <label>斜体</label>
                <select v-model="sec.style.fontStyle" class="mini-select full">
                  <option value="">常规</option>
                  <option value="italic">斜体</option>
                </select>
              </div>
              <div class="field">
                <label>左右空隙(px)</label>
                <div class="row2">
                  <input v-model.number="sec.style.paddingX" type="number" step="1" min="0" max="40" class="mini-input" placeholder="左右" />
                  <input v-model.number="sec.style.paddingY" type="number" step="1" min="0" max="40" class="mini-input" placeholder="上下" />
                </div>
              </div>
            </div>
            <div class="hint">以上设置只作用于本板块的内容区；留空 = 跟随全局。改完左侧简历实时预览。</div>

            <!-- 本板块文字颜色：仅在用户显式设置时生效，否则整页统一用主题样式 -->
              </div>
              <div class="sec-group">
                <div class="sec-sub">本板块文字颜色 <span class="lbl-en">Colors</span></div>
            <div class="row2">
              <div class="field">
                <label>本板块正文色</label>
                <div class="color-row">
                  <input type="color" :model-value="sec.style.textColor || DEFAULT_TEXT" @input="sec.style.textColor = $event.target.value" />
                  <button class="mini-btn tiny" @click="sec.style.textColor = ''">继承</button>
                </div>
              </div>
              <div class="field">
                <label>本板块标题色</label>
                <div class="color-row">
                  <input type="color" :model-value="sec.style.titleColor || DEFAULT_TITLE" @input="sec.style.titleColor = $event.target.value" />
                  <button class="mini-btn tiny" @click="sec.style.titleColor = ''">继承</button>
                </div>
              </div>
              </div>
              <div class="hint">「继承」= 用全局 / 主题色；这里设置的色值只作用于本板块内容区。</div>
            </div>
            <div class="hint">以上设置只作用于本板块的内容区；留空 = 跟随全局。改完左侧简历实时预览。</div>
          </div>

          <!-- 条目编辑 -->
          <div v-for="(it, ii) in sec.items" :key="ii" class="item-box">
            <div class="item-head-row">
              <span class="mono dim">#{{ ii + 1 }}</span>
              <span class="grow"></span>
              <button class="icon-btn" title="上移" @click="moveItemUp(sec, ii)">▲</button>
              <button class="icon-btn" title="下移" @click="moveItemDown(sec, ii)">▼</button>
              <button class="icon-btn danger" title="删除" @click="removeItem(sec, ii)">✕</button>
            </div>

            <!-- timeline 条目 -->
            <template v-if="sec.type === 'timeline'">
              <div class="row2">
                <input v-model="it.date" class="mini-input" placeholder="时间，如 2025.09 – 至今" />
                <input v-model="it.meta" class="mini-input" placeholder="角色标签，如 独立开发" />
              </div>
              <input v-model="it.title" class="mini-input" placeholder="标题" />
              <input v-model="it.sub" class="mini-input" placeholder="副标题（可空）" />
              <div class="bullets">
                <div v-for="(b, bi) in it.bullets" :key="bi" class="bullet-row">
                  <textarea v-model="it.bullets[bi]" class="mini-input ta" rows="2" placeholder="要点（可用 {strong}…{/strong} 加粗）"></textarea>
                  <button class="icon-btn danger" @click="removeBullet(it, bi)">✕</button>
                </div>
                <button class="mini-btn tiny" @click="addBullet(it)">＋ 要点</button>
              </div>
              <div v-if="it.chips" class="chips-edit">
                <div class="chip-label">技术标签</div>
                <div v-for="(c, ci) in it.chips" :key="ci" class="bullet-row">
                  <input v-model="it.chips[ci]" class="mini-input" placeholder="标签" />
                  <button class="icon-btn danger" @click="removeChip(it, ci)">✕</button>
                </div>
                <button class="mini-btn tiny" @click="addChip(it)">＋ 标签</button>
              </div>
            </template>

            <!-- awards 条目 -->
            <template v-else-if="sec.type === 'awards'">
              <input v-model="it.strong" class="mini-input" placeholder="奖项 / 证书名（加粗部分）" />
              <input v-model="it.detail" class="mini-input" placeholder="级别 / 分数 / 说明" />
              <input v-model="it.role" class="mini-input" placeholder="角色徽章（可空，如 项目负责人）" />
            </template>

            <!-- cards 条目 -->
            <template v-else-if="sec.type === 'cards'">
              <input v-model="it.title" class="mini-input" placeholder="卡片标题" />
              <div class="bullets">
                <div v-for="(c, ci) in it.chips" :key="ci" class="bullet-row">
                  <input v-model="it.chips[ci]" class="mini-input" placeholder="标签" />
                  <button class="icon-btn danger" @click="removeChip(it, ci)">✕</button>
                </div>
                <button class="mini-btn tiny" @click="addChip(it)">＋ 标签</button>
              </div>
              <div class="bullets">
                <div v-for="(b, bi) in it.bullets" :key="bi" class="bullet-row">
                  <textarea v-model="it.bullets[bi]" class="mini-input ta" rows="2"></textarea>
                  <button class="icon-btn danger" @click="removeBullet(it, bi)">✕</button>
                </div>
                <button class="mini-btn tiny" @click="addBullet(it)">＋ 描述</button>
              </div>
            </template>

            <!-- quote / bullets -->
            <template v-else-if="sec.type === 'quote'">
              <textarea v-model="it.text" class="mini-input ta" rows="3"></textarea>
            </template>
            <template v-else>
              <textarea v-model="it.text" class="mini-input ta" rows="2"></textarea>
            </template>
          </div>
        </div>

        <div class="add-sec">
          <div class="chip-label">添加板块</div>
          <div class="add-grid">
            <button v-for="(label, t) in TYPE_LABEL" :key="t" class="mini-btn" @click="addSection(t)">＋ {{ label }}</button>
          </div>
        </div>
      </div>

      <!-- ============ 基本信息 ============ -->
      <div v-if="panel === 'basics'">
        <div class="panel-banner green"><span class="tab-ico">✎</span> 基本信息 <small>姓名 / 头像 / 标签 / 联系方式</small></div>
        <div class="field"><label>姓名</label><input v-model="resume.basics.name" class="mini-input" /></div>

        <div class="field">
          <label>头像</label>
          <input type="file" accept="image/*" @change="onAvatarFile" class="file-input" />
          <div v-if="resume.basics.avatar" class="avatar-preview-row">
            <img :src="resume.basics.avatar" class="avatar-preview" :style="{ borderRadius: resume.basics.avatarShape === 'circle' ? '50%' : '8px' }" />
            <button class="mini-btn" @click="resume.basics.avatar = ''">移除头像</button>
          </div>
        </div>

        <div class="row2">
          <div class="field">
            <label>头像形状</label>
            <select v-model="resume.basics.avatarShape" class="mini-select">
              <option v-for="sh in AVATAR_SHAPES" :key="sh.id" :value="sh.id">{{ sh.name }}</option>
            </select>
          </div>
          <div class="field">
            <label>头像位置</label>
            <select v-model="resume.basics.avatarPos" class="mini-select">
              <option value="left">左侧</option>
              <option value="right">右侧</option>
              <option value="none">不显示</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label>头像大小 {{ resume.basics.avatarSize }}px</label>
          <input v-model.number="resume.basics.avatarSize" type="range" min="40" max="110" class="slider" />
        </div>

        <div class="field">
          <label>边框</label>
          <div class="row2">
            <label class="sub-label">粗细 {{ resume.basics.avatarBorderWidth ?? 2 }}px
              <input v-model.number="resume.basics.avatarBorderWidth" type="range" min="0" max="8" class="slider" />
            </label>
            <label class="sub-label">样式
              <select v-model="resume.basics.avatarBorderStyle" class="mini-select">
                <option value="solid">实线</option>
                <option value="dashed">虚线</option>
                <option value="double">双线</option>
              </select>
            </label>
          </div>
          <label class="sub-label">颜色 <input type="color" class="color-input"
            :model-value="resume.basics.avatarBorderColor || '#3E5C76'"
            @input="resume.basics.avatarBorderColor = $event.target.value" />
            <button v-if="resume.basics.avatarBorderColor" class="mini-btn tiny" @click="resume.basics.avatarBorderColor = ''">跟随主题</button>
          </label>
        </div>

        <div class="field">
          <label>裁切 · 取景位置（水平 {{ resume.basics.avatarObjectX ?? 50 }}% / 垂直 {{ resume.basics.avatarObjectY ?? 30 }}%）</label>
          <input v-model.number="resume.basics.avatarObjectX" type="range" min="0" max="100" class="slider" />
          <input v-model.number="resume.basics.avatarObjectY" type="range" min="0" max="100" class="slider" />
        </div>
        <div class="field">
          <label>缩放 {{ Math.round((resume.basics.avatarZoom || 1) * 100) }}%</label>
          <input v-model.number="resume.basics.avatarZoom" type="range" min="1" max="1.8" step="0.02" class="slider" />
        </div>

        <div class="field">
          <label>信息标签（顶部胶囊）{{ emptyPill ? ` · ${emptyPill} 个空标签待填` : '' }}</label>
          <div v-for="(p, i) in resume.basics.pills" :key="i" class="bullet-row">
            <input v-model="resume.basics.pills[i]" class="mini-input" placeholder="如：北京物资学院 · 金融科技" />
            <button class="icon-btn" :disabled="i === 0" @click="resume.basics.pills.splice(i, 1)">✕</button>
          </div>
          <button class="mini-btn tiny" @click="resume.basics.pills.push('')">＋ 标签</button>
        </div>

        <div class="field">
          <label>联系方式（右上角，每行一条）</label>
          <div v-for="(c, i) in resume.basics.contact" :key="i" class="bullet-row">
            <input v-model="c.value" class="mini-input grow" :placeholder="c.label" />
            <input v-model="c.label" class="mini-input label-input" placeholder="标签" />
            <button class="icon-btn" @click="resume.basics.contact.splice(i, 1)">✕</button>
          </div>
          <button class="mini-btn tiny" @click="resume.basics.contact.push({ label: '备注', value: '' })">＋ 联系方式</button>
        </div>

        <div class="divider"></div>
        <div class="group-head">头部排版 <small>只作用于姓名 / 标签 / 联系方式，留空 = 跟随主题</small></div>

        <div class="field">
          <label>姓名大小 {{ hs.nameSize ? Math.round(hs.nameSize * 100) + '%' : '跟随' }}</label>
          <div class="row2">
            <input v-model.number="hs.nameSize" type="number" step="0.05" min="0.6" max="2" class="mini-input" placeholder="倍数，如 1.2" />
            <button class="mini-btn tiny" @click="hs.nameSize = ''">跟随</button>
          </div>
        </div>
        <div class="row2">
          <div class="field">
            <label>姓名颜色</label>
            <div class="color-row">
              <input type="color" :model-value="hs.nameColor || DEFAULT_TITLE" @input="hs.nameColor = $event.target.value" />
              <button class="mini-btn tiny" @click="hs.nameColor = ''">跟随</button>
            </div>
          </div>
          <div class="field">
            <label>姓名粗细</label>
            <select v-model="hs.nameWeight" class="mini-select full">
              <option value="">跟随</option>
              <option value="400">常规</option>
              <option value="600">中粗</option>
              <option value="800">加粗</option>
            </select>
          </div>
        </div>
        <div class="row2">
          <div class="field">
            <label>姓名字间距(px)</label>
            <input v-model.number="hs.nameLetter" type="number" step="0.1" min="-2" max="6" class="mini-input" placeholder="如 0.6" />
          </div>
          <div class="field">
            <label>姓名行高</label>
            <input v-model="hs.nameLine" class="mini-input" placeholder="如 1.2" />
          </div>
        </div>
        <div class="field">
          <label>姓名字体</label>
          <select v-model="hs.nameFont" class="mini-select full">
            <option value="">跟随全局</option>
            <optgroup v-for="g in FONT_GROUPS" :key="g.group" :label="g.label">
              <option v-for="f in fontsOfGroup(g.group)" :key="f.id" :value="f.id">{{ f.name }}</option>
            </optgroup>
          </select>
        </div>

        <div class="row2">
          <div class="field">
            <label>标签大小 {{ hs.pillSize ? Math.round(hs.pillSize * 100) + '%' : '跟随' }}</label>
            <input v-model.number="hs.pillSize" type="number" step="0.05" min="0.6" max="2" class="mini-input" placeholder="倍数" />
          </div>
          <div class="field">
            <label>标签颜色</label>
            <div class="color-row">
              <input type="color" :model-value="hs.pillColor || DEFAULT_TITLE" @input="hs.pillColor = $event.target.value" />
              <button class="mini-btn tiny" @click="hs.pillColor = ''">跟随</button>
            </div>
          </div>
        </div>

        <div class="row2">
          <div class="field">
            <label>联系方式大小 {{ hs.contactSize ? Math.round(hs.contactSize * 100) + '%' : '跟随' }}</label>
            <input v-model.number="hs.contactSize" type="number" step="0.05" min="0.6" max="2" class="mini-input" placeholder="倍数" />
          </div>
          <div class="field">
            <label>联系方式颜色</label>
            <div class="color-row">
              <input type="color" :model-value="hs.contactColor || DEFAULT_TEXT" @input="hs.contactColor = $event.target.value" />
              <button class="mini-btn tiny" @click="hs.contactColor = ''">跟随</button>
            </div>
          </div>
        </div>
        <div class="field">
          <label>联系方式行高</label>
          <input v-model="hs.contactLine" class="mini-input" placeholder="如 1.75" />
        </div>
        <div class="hint">这里调整的是【头部模块】（姓名 / 标签 / 联系方式）自身的字号、颜色、粗细、字间距、行高、字体；和「主题样式」里的全局设置互不冲突，局部优先。</div>
      </div>

      <!-- ============ 主题样式 ============ -->
      <div v-if="panel === 'style'">
        <div class="panel-banner purple"><span class="tab-ico">◐</span> 主题样式 <small>主题配色 / 字体 / 字号 / 文字颜色</small></div>
        <div class="hint">22 套预设主题，点击即用；下方可完全自定义三色（选自定义后生效）。</div>

        <div class="theme-grid">
          <button
            v-for="t in THEMES" :key="t.id"
            class="theme-card" :class="{ on: resume.theme === t.id }"
            @click="setTheme(t.id)"
          >
            <span class="swatch-row">
              <i :style="{ background: t.primary }"></i>
              <i :style="{ background: t.primary2 }"></i>
              <i :style="{ background: t.tint }"></i>
            </span>
            <span class="theme-name">{{ t.name }}</span>
          </button>
        </div>

        <div class="field" style="margin-top: 14px">
          <label>自定义主题（选「自定义」后用取色器微调）</label>
          <button class="mini-btn" :class="{ on: resume.theme === '__custom__' }" @click="setTheme('__custom__')">
            {{ resume.theme === '__custom__' ? '● 使用自定义主题中' : '启用自定义主题' }}
          </button>
          <div v-if="resume.theme === '__custom__'" class="color-row">
            <label>主色 <input type="color" :model-value="resume.customTheme?.primary || '#14453A'" @input="resume.customTheme = { primary: $event.target.value, primary2: resume.customTheme?.primary2 || '#4E7A63', tint: resume.customTheme?.tint || '#E7EFEA', line: resume.customTheme?.line || '#D6E2DC' }" /></label>
            <label>强调 <input type="color" :model-value="resume.customTheme?.primary2 || '#4E7A63'" @input="resume.customTheme = { primary: resume.customTheme?.primary || '#14453A', primary2: $event.target.value, tint: resume.customTheme?.tint || '#E7EFEA', line: resume.customTheme?.line || '#D6E2DC' }" /></label>
            <label>浅底 <input type="color" :model-value="resume.customTheme?.tint || '#E7EFEA'" @input="resume.customTheme = { primary: resume.customTheme?.primary || '#14453A', primary2: resume.customTheme?.primary2 || '#4E7A63', tint: $event.target.value, line: resume.customTheme?.line || '#D6E2DC' }" /></label>
          </div>
          <div class="preset-row">
            <button v-for="t in THEMES.slice(0, 8)" :key="'c' + t.id" class="mini-btn tiny" @click="applyPresetTheme(t)">以「{{ t.name }}」为底自定义</button>
          </div>
        </div>

        <!-- ===== 字体：全局 / 中西文分开 ===== -->
        <div class="subhead">字体 <span class="subhead-en">Typography</span></div>
        <div class="field">
          <label>字体应用方式</label>
          <div class="seg-row">
            <button class="mini-btn" :class="{ on: (resume.fontMode || 'single') === 'single' }" @click="resume.fontMode = 'single'">全篇统一</button>
            <button class="mini-btn" :class="{ on: resume.fontMode === 'split' }" @click="resume.fontMode = 'split'">中文 / 西文分开</button>
          </div>
        </div>

        <div v-if="(resume.fontMode || 'single') === 'split'" class="split-fonts">
          <div class="field">
            <label>西文字体（数字 / 英文）</label>
            <select v-model="resume.latinFont" class="mini-select full">
              <option v-for="f in latinFonts" :key="f.id" :value="f.id">{{ f.name }}</option>
            </select>
          </div>
          <div class="field">
            <label>中文字体</label>
            <select v-model="resume.cjkFont" class="mini-select full">
              <option v-for="f in cjkFonts" :key="f.id" :value="f.id">{{ f.name }}</option>
            </select>
          </div>
          <div class="hint">西文字体先命中数字与英文，中文自动回落到中文字体；各板块还可在「板块」页单独覆盖。</div>
        </div>

        <div v-else class="field">
          <label>全篇字体（19 款经典字体）</label>
          <select v-model="resume.fontFamily" class="mini-select full">
            <optgroup v-for="g in FONT_GROUPS" :key="g.group" :label="g.label">
              <option v-for="f in fontsOfGroup(g.group)" :key="f.id" :value="f.id">{{ f.name }}</option>
            </optgroup>
          </select>
        </div>

        <div class="field">
          <label>正文字号（整体等比缩放）{{ Math.round(resume.fontScale * 100) }}%</label>
          <input v-model.number="resume.fontScale" type="range" min="0.70" max="1.40" step="0.01" class="slider" />
          <div class="hint">标题、日期、标签等所有字号随正文等比放大缩小；单个板块还能再单独微调。</div>
        </div>

        <!-- ===== 文字颜色：全局 ===== -->
        <div class="subhead">文字颜色 <span class="subhead-en">Colors</span></div>
        <div class="row2">
          <div class="field">
            <label>正文字色</label>
            <div class="color-row">
              <input type="color" :model-value="resume.textColor || DEFAULT_TEXT" @input="resume.textColor = $event.target.value" />
              <button class="mini-btn tiny" @click="resume.textColor = ''">跟随主题</button>
            </div>
          </div>
          <div class="field">
            <label>标题 / 强调色</label>
            <div class="color-row">
              <input type="color" :model-value="resume.titleColor || DEFAULT_TITLE" @input="resume.titleColor = $event.target.value" />
              <button class="mini-btn tiny" @click="resume.titleColor = ''">跟随主题</button>
            </div>
          </div>
        </div>
      </div>

      <!-- ============ 纸张 ============ -->
      <div v-if="panel === 'paper'">
        <div class="panel-banner terra"><span class="tab-ico">▤</span> 纸张设置 <small>纸张尺寸 / 页边距 / 打印分页</small></div>
        <div class="field">
          <label>边距预设</label>
          <div class="margin-presets">
            <button v-for="mp in MARGIN_PRESETS" :key="mp.name" class="mini-btn"
              :class="{ on: resume.paper.marginX === mp.x && resume.paper.marginY === mp.y }"
              @click="resume.paper.marginX = mp.x; resume.paper.marginY = mp.y">
              {{ mp.name }}<span class="mp-val">{{ mp.x }}/{{ mp.y }}mm</span>
            </button>
          </div>
        </div>
        <div class="field">
          <label>纸张尺寸（真实标准尺寸，导出按毫米精确输出）</label>
          <select v-model="resume.paper.size" class="mini-select full">
            <option v-for="(p, id) in PAPERS" :key="id" :value="id">{{ p.name }}</option>
            <option value="__custom__">自定义尺寸</option>
          </select>
        </div>
        <div v-if="resume.paper.size === '__custom__'" class="row2">
          <div class="field"><label>宽 (mm)</label><input v-model.number="resume.paper.customW" type="number" min="80" max="500" class="mini-input" /></div>
          <div class="field"><label>高 (mm)</label><input v-model.number="resume.paper.customH" type="number" min="80" max="900" class="mini-input" /></div>
        </div>
        <div class="field">
          <label>左右页边距 {{ resume.paper.marginX }}mm</label>
          <input v-model.number="resume.paper.marginX" type="range" min="6" max="25" class="slider" />
        </div>
        <div class="field">
          <label>上下页边距 {{ resume.paper.marginY }}mm</label>
          <input v-model.number="resume.paper.marginY" type="range" min="6" max="25" class="slider" />
        </div>
        <div class="hint">打印提示：A4 单页建议内容控制在 297mm 内；超出会自动分页导出 PDF。</div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.editor {
  width: 380px;
  background: var(--panel);
  border-right: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  height: 100vh;
}

/* 每个面板顶部一条同色 banner，标题与副标题一眼可读 */
.panel-banner {
  --pb: var(--accent); --pb-soft: var(--accent-soft);
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  padding: 9px 12px; margin: -2px 0 14px;
  background: var(--pb-soft); border: 1px solid color-mix(in srgb, var(--pb) 25%, transparent);
  border-left: 4px solid var(--pb); border-radius: 8px;
  font-size: 13.5px; font-weight: 700; color: var(--pb);
}
.panel-banner .tab-ico { font-size: 15px; }
.panel-banner small { font-size: 11px; font-weight: 500; color: var(--ink-2); margin-left: auto; }
.panel-banner.green  { --pb: #2f7d72; --pb-soft: #e5f1ee; }
.panel-banner.purple { --pb: #7b4b6b; --pb-soft: #f2e9ef; }
.panel-banner.terra  { --pb: #c4693f; --pb-soft: var(--terra-soft); }

/* 四个 tab 各有专属强调色，选中项实心填充 + 顶部色条，一眼可辨 */
.ed-tabs {
  display: flex; gap: 5px; padding: 8px 8px 0;
  background: var(--panel-2); border-bottom: 1px solid var(--line-2);
}
.ed-tabs button {
  --tab: var(--accent);
  --tab-soft: var(--accent-soft);
  flex: 1; position: relative;
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: 9px 2px 10px;
  background: var(--panel); border: 1px solid var(--line); border-bottom: 0;
  border-radius: 8px 8px 0 0;
  font-size: 12.5px; color: var(--ink-2); font-weight: 500;
  transition: all .16s ease;
}
.ed-tabs button .tab-ico { font-size: 15px; line-height: 1.1; color: var(--tab); transition: color .16s ease; }
.ed-tabs button::before {
  content: ''; position: absolute; top: 0; left: 12px; right: 12px; height: 3px;
  background: var(--tab); border-radius: 0 0 3px 3px; opacity: .35;
  transition: opacity .16s ease;
}
.ed-tabs button:hover { color: var(--tab); background: var(--tab-soft); }
.ed-tabs button.on {
  background: var(--tab); border-color: var(--tab); color: #fff; font-weight: 700;
  box-shadow: 0 -2px 8px rgba(43,43,40,.1);
}
.ed-tabs button.on::before { opacity: 0; }
.ed-tabs button.on .tab-ico { color: #fff; }

.ed-tabs .tab-basics { --tab: #2f7d72; --tab-soft: #e5f1ee; }
.ed-tabs .tab-style  { --tab: #7b4b6b; --tab-soft: #f2e9ef; }
.ed-tabs .tab-paper  { --tab: #c4693f; --tab-soft: var(--terra-soft); }

.ed-body { flex: 1; overflow: auto; padding: 14px; }

.hint {
  font-size: 12px; color: var(--ink-2); background: var(--accent-soft);
  border: 1px solid #d6e3ed; border-left: 3px solid var(--accent);
  padding: 8px 10px; border-radius: 6px;
  margin-bottom: 12px; line-height: 1.6;
}

.sec-box {
  border: 1px solid var(--line);
  border-radius: var(--radius); margin-bottom: 10px; overflow: hidden;
  box-shadow: var(--shadow-sm);
}
.sec-box.on { box-shadow: 0 0 0 2px var(--accent-soft); }
.sec-head {
  display: flex; align-items: center; gap: 7px;
  padding: 8px 10px; cursor: pointer;
}
/* 板块色点：仅左侧操作区列表的标识色，让每个板块好认、好归类（不进简历页） */
.sec-dot { width: 12px; height: 12px; border-radius: 50%; flex: none; border: 2px solid #fff; box-shadow: 0 0 0 1px var(--line-2); }
.sec-name { font-weight: 600; font-size: 13px; flex: 1; }
.sec-type { font-size: 11px; color: var(--ink-3); }
.sec-arrow { cursor: pointer; font-size: 9px; color: var(--ink-3); padding: 2px; }
.sec-arrow:hover { color: var(--accent); }

.sec-tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 8px 10px; border-bottom: 1px dashed var(--line); }
.inline-label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ink-2); }

.item-box { padding: 9px 10px; border-bottom: 1px dashed var(--line); display: flex; flex-direction: column; gap: 6px; }
.item-head-row { display: flex; align-items: center; gap: 6px; }
.mono.dim { font-size: 11px; color: var(--ink-3); }
.grow { flex: 1; }

.bullets, .chips-edit { display: flex; flex-direction: column; gap: 5px; }
.chip-label { font-size: 11.5px; color: var(--ink-3); }
.bullet-row { display: flex; gap: 6px; align-items: flex-start; }

.icon-btn {
  background: none; border: 1px solid var(--line); border-radius: 5px;
  font-size: 10px; padding: 3px 7px; color: var(--ink-2);
}
.icon-btn.danger:hover { color: var(--accent-2); border-color: var(--accent-2); }
.icon-btn:disabled { opacity: 0.35; }

.mini-input, .mini-select, .ta {
  width: 100%; border: 1px solid var(--line); border-radius: 5px;
  padding: 6px 8px; font-size: 12.5px; background: #fff;
}
.mini-input:focus, .mini-select:focus, .ta:focus { outline: none; border-color: var(--accent); }
.ta { resize: vertical; line-height: 1.6; }
.mini-select.full { width: 100%; }
.label-input { width: 70px !important; flex: none !important; }

.mini-btn {
  background: #fff; border: 1px solid var(--line-2); border-radius: 6px;
  padding: 6px 12px; font-size: 12.5px; color: var(--ink-2);
  transition: all .14s ease;
}
.mini-btn:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
.mini-btn.tiny { padding: 4px 9px; font-size: 11.5px; }
.mini-btn.on {
  border-color: var(--accent); color: #fff; background: var(--accent);
  box-shadow: 0 2px 6px rgba(62,92,118,.25); font-weight: 600;
}

.add-sec { margin-top: 14px; }
.add-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 6px; }

.field { margin-bottom: 13px; }
.field > label {
  display: block; font-size: 12px; font-weight: 600; color: var(--accent);
  margin-bottom: 5px; letter-spacing: .01em;
}
.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.slider { width: 100%; accent-color: var(--accent); }
.file-input { font-size: 12px; }
.avatar-preview-row { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
.avatar-preview { width: 48px; height: 48px; object-fit: cover; border: 1px solid var(--line); }

.theme-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
.theme-card {
  border: 1px solid var(--line); border-radius: 6px; background: #fff;
  padding: 7px 5px; display: flex; flex-direction: column; align-items: center; gap: 5px;
}
.theme-card { transition: all .14s ease; }
.theme-card:hover { border-color: var(--accent); transform: translateY(-1px); }
.theme-card.on { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); background: var(--accent-soft); }
.theme-card.on .theme-name { color: var(--accent); font-weight: 700; }
.swatch-row { display: flex; gap: 3px; }
.swatch-row i { width: 14px; height: 14px; border-radius: 3px; border: 1px solid rgba(0,0,0,.08); }
.theme-name { font-size: 10.5px; color: var(--ink-2); }

.color-row { display: flex; gap: 14px; margin-top: 8px; }
.margin-presets { display: flex; gap: 7px; flex-wrap: wrap; }
.margin-presets .mini-btn.on { background: var(--accent); color: #fff; border-color: var(--accent); }
.mp-val { display: block; font-size: 10px; color: rgba(255,255,255,.85); font-family: var(--mono); font-size: 10px; }
.non-active .mp-val { color: var(--ink-3); }
.sub-label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--ink-2); margin-bottom: 8px; }
.color-input { width: 34px; height: 26px; border: 1px solid var(--line); border-radius: 4px; background: none; vertical-align: middle; }
.color-row label { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--ink-2); }
.color-row input[type=color] { width: 34px; height: 26px; border: 1px solid var(--line); border-radius: 4px; background: none; }
.preset-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }

/* 字体 / 板块级样式新增控件 */
.subhead {
  display: flex; align-items: baseline; gap: 8px;
  margin: 18px 0 11px; padding: 6px 10px;
  background: var(--accent-soft); border-left: 3px solid var(--accent); border-radius: 0 6px 6px 0;
  font-size: 13px; font-weight: 700; color: var(--accent);
}
.subhead-en { font-size: 10.5px; font-weight: 500; color: var(--ink-3); letter-spacing: .05em; }
.seg-row { display: flex; gap: 6px; flex-wrap: wrap; }
.seg-row .mini-btn { flex: 1; white-space: nowrap; }
.split-fonts, .sec-style {
  background: #fbf8f1; border: 1px solid var(--line-2);
  border-left: 3px solid var(--green);
  border-radius: 7px; padding: 10px 11px 2px; margin-bottom: 12px;
}
.sec-tools { align-items: center; }
.sec-style .field > label { font-size: 11.5px; }

/* 头部排版分组分隔与标题 */
.divider { height: 1px; background: var(--line-2); margin: 16px 0 12px; }
.group-head {
  display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;
  margin: 0 0 12px; padding: 7px 11px;
  background: var(--accent-soft); border-left: 3px solid var(--accent); border-radius: 0 6px 6px 0;
  font-size: 13px; font-weight: 700; color: var(--accent);
}
.group-head small { font-size: 10.5px; font-weight: 500; color: var(--ink-3); letter-spacing: .03em; }
.sec-style .color-row { margin-top: 4px; gap: 8px; }
.sec-style .row2 { gap: 8px; }

/* 板块样式内的分组小标题 */
.lbl-en { font-weight: 500; font-size: 10px; color: var(--ink-3); letter-spacing: .04em; }
.sec-group { padding: 10px 11px; margin-bottom: 10px; background: #fff; border: 1px solid var(--line); border-radius: 7px; }
.sec-sub {
  display: flex; align-items: baseline; gap: 6px;
  font-size: 12px; font-weight: 700; color: var(--accent);
  padding-bottom: 7px; margin-bottom: 9px;
  border-bottom: 1px dashed var(--line);
}

/* 手机 / 窄屏：编辑面板随文档流排在简历下方 */
@media (max-width: 900px) {
  .editor {
    width: 100%; height: auto; max-height: none;
    border-right: 0; border-top: 1px solid var(--line);
  }
  .ed-body { max-height: none; overflow: visible; }
  .wp-body { max-height: none; }
  .weight-panel, .calc-panel, .schema-aside { position: static !important; }
}
</style>
