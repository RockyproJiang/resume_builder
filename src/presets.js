/* =========================================================
   简历工坊 · 数据模型与预设
   ========================================================= */

/* ---------- 22 套主题预设（primary=主色 primary2=亮强调 tint=浅底 line=细线） ---------- */
export const THEMES = [
  { id: 'navy',     name: '藏青·经典',   primary: '#0B2447', primary2: '#3E6DA8', tint: '#EEF3FA', line: '#DBE3ED' },
  { id: 'pine',     name: '松墨绿',      primary: '#14453A', primary2: '#4E7A63', tint: '#E7EFEA', line: '#D6E2DC' },
  { id: 'ochre',    name: '赭石',        primary: '#8C4A2F', primary2: '#B96A44', tint: '#F7EFE8', line: '#EADCD0' },
  { id: 'indigo2',  name: '黛蓝',        primary: '#2C3E6B', primary2: '#5A78B5', tint: '#EDF1F8', line: '#D8DFEC' },
  { id: 'wine',     name: '酒红',        primary: '#6E1E2B', primary2: '#A04554', tint: '#F8ECED', line: '#EBD8DB' },
  { id: 'ink',      name: '墨黑',        primary: '#1F2328', primary2: '#4A5560', tint: '#EEF0F2', line: '#DDE0E3' },
  { id: 'violet',   name: '深紫',        primary: '#4A2C6B', primary2: '#7C5AA6', tint: '#F1EBF8', line: '#E2D8EC' },
  { id: 'teal',     name: '青碧',        primary: '#14545C', primary2: '#3E8290', tint: '#E8F3F4', line: '#D3E5E7' },
  { id: 'amber',    name: '琥珀',        primary: '#7A5310', primary2: '#A87E2E', tint: '#F8F2E3', line: '#EAE0C6' },
  { id: 'slate',    name: '灰蓝',        primary: '#33415C', primary2: '#5D7290', tint: '#EDF0F5', line: '#D9DEE7' },
  { id: 'forest',   name: '森林',        primary: '#1E4620', primary2: '#3F7A44', tint: '#E9F3EA', line: '#D4E4D6' },
  { id: 'cherry',   name: '樱桃',        primary: '#7B1E3A', primary2: '#A64B66', tint: '#F8EBEF', line: '#ECD4DB' },
  { id: 'indigo3',  name: '靛青',        primary: '#283593', primary2: '#5C6BC0', tint: '#E8EAF6', line: '#D6DAEE' },
  { id: 'olive',    name: '橄榄',        primary: '#4A5320', primary2: '#7A8340', tint: '#F1F3E4', line: '#E2E5CE' },
  { id: 'rust',     name: '锈红',        primary: '#8C3B1E', primary2: '#B8633C', tint: '#F8EFE8', line: '#EBDCD1' },
  { id: 'graphite', name: '石墨',        primary: '#263238', primary2: '#546E7A', tint: '#ECEFF1', line: '#DBE0E3' },
  { id: 'coffee',   name: '咖啡',        primary: '#3E2B23', primary2: '#6B4F42', tint: '#F4EEE9', line: '#E5DCD4' },
  { id: 'plum',     name: '李子',        primary: '#5B2A56', primary2: '#8E5390', tint: '#F4EBF4', line: '#E6D5E5' },
  { id: 'harbor',   name: '海湾青',      primary: '#0E5E6F', primary2: '#3D93A6', tint: '#E6F4F6', line: '#D1E7EB' },
  { id: 'royal',    name: '皇金',        primary: '#6E5A1E', primary2: '#9C8538', tint: '#F7F3E4', line: '#E9E2C8' },
  { id: 'coral',    name: '珊瑚',        primary: '#A0373C', primary2: '#C96562', tint: '#FCEFEF', line: '#F2D8D8' },
  { id: 'moss',     name: '苔原',        primary: '#3D5A3E', primary2: '#6E8B70', tint: '#EDF3EE', line: '#DBE5DC' },
]

/* ---------- 标准纸张尺寸（真实毫米，绝不虚标） ---------- */
export const PAPERS = {
  A4:     { w: 210,   h: 297,   name: 'A4（210×297mm）' },
  A3:     { w: 297,   h: 420,   name: 'A3（297×420mm）' },
  A5:     { w: 148,   h: 210,   name: 'A5（148×210mm）' },
  B5:     { w: 176,   h: 250,   name: 'B5（176×250mm）' },
  Letter: { w: 215.9, h: 279.4, name: 'Letter（8.5×11in）' },
  Legal:  { w: 215.9, h: 355.6, name: 'Legal（8.5×14in）' },
}

/* ---------- 字体库：十余种经典中英文字体 ----------
   family = 主字体名（用于「中西文分开」时叠在最前，西文字形优先命中）
   css    = 完整回退栈（单独应用 / 中文回退时使用）
   group  = cjk 中文 / latin 西文 / both 混排或系统默认                     */
export const FONTS = [
  { id: 'sans',        name: '系统无衬线（默认）',        family: 'Inter',              css: "Inter, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif", group: 'both' },
  { id: 'serif',       name: '书卷宋体（旧版）',          family: "'Noto Serif SC'",    css: "'Noto Serif SC', 'Source Han Serif SC', 'STSong', SimSun, serif", group: 'both' },
  { id: 'mixed',       name: '宋黑混排（旧版）',          family: "'Noto Serif SC'",    css: "'Noto Serif SC', 'PingFang SC', 'Microsoft YaHei', serif", group: 'both' },
  { id: 'yahei',       name: '微软雅黑 Microsoft YaHei',  family: "'Microsoft YaHei'", css: "'Microsoft YaHei', 'PingFang SC', 'Heiti SC', sans-serif", group: 'cjk' },
  { id: 'songti',      name: '宋体 SimSun',               family: 'SimSun',             css: "SimSun, 'Songti SC', 'Noto Serif SC', 'Source Han Serif SC', serif", group: 'cjk' },
  { id: 'heiti',       name: '黑体 SimHei',               family: 'SimHei',             css: "SimHei, 'Heiti SC', 'Microsoft YaHei', sans-serif", group: 'cjk' },
  { id: 'kaiti',       name: '楷体 KaiTi',                family: 'KaiTi',              css: "KaiTi, 'Kaiti SC', STKaiti, serif", group: 'cjk' },
  { id: 'fangsong',    name: '仿宋 FangSong',             family: 'FangSong',           css: "FangSong, 'Fangsong SC', STFangsong, serif", group: 'cjk' },
  { id: 'sourcehans',  name: '思源黑体 Noto Sans SC',     family: "'Noto Sans SC'",     css: "'Noto Sans SC', 'Source Han Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif", group: 'cjk' },
  { id: 'sourceserif', name: '思源宋体 Noto Serif SC',    family: "'Noto Serif SC'",    css: "'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', SimSun, serif", group: 'cjk' },
  { id: 'pingfang',    name: '苹方 PingFang SC',          family: "'PingFang SC'",      css: "'PingFang SC', 'Microsoft YaHei', 'Heiti SC', sans-serif", group: 'cjk' },
  { id: 'arial',       name: 'Arial',                     family: 'Arial',              css: "Arial, Helvetica, sans-serif", group: 'latin' },
  { id: 'helvetica',   name: 'Helvetica',                 family: 'Helvetica',          css: "Helvetica, 'Helvetica Neue', Arial, sans-serif", group: 'latin' },
  { id: 'times',       name: 'Times New Roman',           family: "'Times New Roman'",  css: "'Times New Roman', Times, serif", group: 'latin' },
  { id: 'georgia',     name: 'Georgia',                   family: 'Georgia',            css: "Georgia, 'Times New Roman', serif", group: 'latin' },
  { id: 'calibri',     name: 'Calibri',                   family: 'Calibri',            css: "Calibri, 'Segoe UI', Arial, sans-serif", group: 'latin' },
  { id: 'verdana',     name: 'Verdana',                   family: 'Verdana',            css: "Verdana, Geneva, sans-serif", group: 'latin' },
  { id: 'courier',     name: 'Courier New（等宽）',       family: "'Courier New'",      css: "'Courier New', Courier, monospace", group: 'latin' },
  { id: 'roboto',      name: 'Roboto',                    family: 'Roboto',             css: "Roboto, 'Segoe UI', Arial, sans-serif", group: 'latin' },
]

export const FONT_GROUPS = [
  { label: '中文字体（宋体 / 黑体 / 雅黑…）', group: 'cjk' },
  { label: '西文字体（Arial / Times…）',      group: 'latin' },
  { label: '混排 / 系统默认',                  group: 'both' },
]

/* 全篇字体栈：single = 一套字体；split = 西文字体在前、中文字体在后（按字形自动命中） */
export function resolveFontStack(r) {
  const find = (id) => FONTS.find((f) => f.id === id)
  if (r && r.fontMode === 'split') {
    const l = find(r.latinFont) || find('arial') || FONTS[0]
    const c = find(r.cjkFont) || find('yahei') || FONTS[0]
    return `${l.family}, ${c.css}`
  }
  return (find(r && r.fontFamily) || FONTS[0]).css
}

/* 单板块字体栈：null = 跟随全局；显式指定 latinFont+cjkFont 时走中西文分开 */
export function resolveSectionFontStack(r, st) {
  if (!st) return null
  const find = (id) => FONTS.find((f) => f.id === id)
  if (st.latinFont && st.cjkFont) {
    const l = find(st.latinFont), c = find(st.cjkFont)
    if (l && c) return `${l.family}, ${c.css}`
  }
  if (st.font) {
    const f = find(st.font)
    if (f) return f.css
  }
  return null
}

/* 单板块样式默认值（字号倍率 / 颜色 / 字体覆盖 / 排版）
   留空 = 跟随全局主题；填写后只作用于本板块内容区。
   简历页颜色统一由「主题样式」控制，板块之间不再单独染色。 */
export function defaultSecStyle() {
  return {
    font: '', latinFont: '', cjkFont: '', fontMode: '',
    sizeScale: 1, lineHeight: '', letterSpacing: '', textAlign: '',
    fontWeight: '', fontStyle: '', paddingX: '', paddingY: '',
    textColor: '', titleColor: '',
  }
}

/* 兼容旧存档：补齐缺失的板块样式字段（不覆盖已有自定义值） */
export function normalizeSecStyle(sec) {
  const d = defaultSecStyle()
  sec.style = { ...d, ...(sec.style || {}) }
  return sec
}

/* 头部（姓名 / 标签 / 联系方式）局部排版默认值
   数值型字段留空 = 跟随全局主题；填写后只在头部模块生效。
   *_Size 为相对基准的倍数（1 = 默认大小），*_Letter 为 px，*_Line 为倍数。 */
export function defaultHeaderStyle() {
  return {
    nameSize: '', nameColor: '', nameWeight: '', nameLetter: '', nameLine: '', nameFont: '',
    pillSize: '', pillColor: '',
    contactSize: '', contactColor: '', contactLine: '',
  }
}

/* 单个字体 id → CSS 字体栈（供头部「单套字体」覆盖使用） */
export function fontStack(id) {
  const f = FONTS.find((x) => x.id === id)
  return f ? f.css : ''
}

/* ---------- 真正的空文档（首次进入） ---------- */
export function emptyResume() {
  return {
    paper: { size: 'A4', customW: 210, customH: 297, marginX: 13, marginY: 11 },
    theme: 'navy',
    fontMode: 'single', fontFamily: 'sans', latinFont: 'arial', cjkFont: 'yahei',
    fontScale: 1, textColor: '', titleColor: '',
    basics: {
      name: '', avatar: '', avatarShape: 'circle', avatarSize: 60, avatarPos: 'left',
      avatarBorderWidth: 2, avatarBorderColor: '', avatarBorderStyle: 'solid',
      avatarObjectX: 50, avatarObjectY: 30, avatarZoom: 1,
      pills: [], contact: [],
    },
    sections: [],
  }
}


/* ---------- 深拷贝工具 ---------- */
export const clone = (o) => JSON.parse(JSON.stringify(o))

/* ---------- 预设内容：复刻《简历6》全部内容 ---------- */
export function defaultResume() {
  return clone({
    paper: { size: 'A4', customW: 210, customH: 297, marginX: 13, marginY: 11 },
    theme: 'navy',
    fontMode: 'single', fontFamily: 'sans', latinFont: 'arial', cjkFont: 'yahei',
    fontScale: 1, textColor: '', titleColor: '',
    basics: {
      name: '江乐瑜',
      avatar: '',
      avatarShape: 'circle',
      avatarSize: 60,
      avatarPos: 'left',
      avatarBorderWidth: 2,
      avatarBorderColor: '',      // 空 = 自动用主题色
      avatarBorderStyle: 'solid', // solid | dashed | double
      avatarObjectX: 50,          // 裁切水平位置 %
      avatarObjectY: 30,          // 裁切垂直位置 %
      avatarZoom: 1,              // 缩放 1-1.8
      pills: [
        '北京物资学院 · 金融科技',
        '大二（25级）· 20岁 · 男',
        'GPA 3.52 / 4.0',
        '求职意向：金融科技 / 数据分析 / AI 应用开发',
        '期望城市：北京',
      ],
      contact: [
        { label: '电话', value: '13146617300' },
        { label: '邮箱', value: '13146617300@163.com' },
        { label: 'GitHub', value: 'github.com/RockyproJiang' },
      ],
    },
    sections: [
      {
        id: 'sec-edu', title: '教育背景', type: 'timeline', columns: 1,
        items: [
          {
            date: '2025 – 至今',
            title: '北京物资学院 · 经济学部',
            sub: '金融科技专业 ｜ 全日制本科 · 大二',
            meta: '',
            bullets: [
              '核心课程：Python 程序设计、微观经济学、高等数学；{strong}GPA 3.52 / 4.0{/strong}',
              '自学拓展：数据结构、爬虫技术、AI 工程化，跨学科融合金融 + 科技思维。',
            ],
            chips: [],
          },
        ],
      },
      {
        id: 'sec-award', title: '获奖荣誉与证书', type: 'awards', columns: 1,
        items: [
          { strong: '2026 中国国际大学生创新大赛', detail: '省级二等奖', role: '项目负责人' },
          { strong: '北京大学生创新创业大赛', detail: '三等奖', role: '项目负责人' },
          { strong: '第三届"潮头杯"创新创业大赛', detail: '二等奖（校级）', role: '项目负责人' },
          { strong: '2026 全国大学生英语竞赛（NECCS）', detail: '三等奖', role: '' },
          { strong: '大学英语六级（CET-6）', detail: '538 分，可流畅阅读英文技术文档与 API 文档', role: '' },
          { strong: '全国计算机等级考试二级', detail: 'MS Office 证书', role: '' },
        ],
      },
      {
        id: 'sec-proj', title: '项目实践', type: 'timeline', columns: 1,
        items: [
          {
            date: '2026.09 – 2026.10', title: '财报智析 ｜ 上市公司年报财务分析工具', sub: '', meta: '核心开发',
            bullets: [
              '使用 Python 构建年报解析引擎，从上市公司 PDF 年报中自动抽取资产负债表、利润表、现金流量表三大报表数据。',
              '实现偿债、营运、盈利、成长与现金流质量等核心财务指标计算，执行会计勾稽校验，结合规则引擎识别异常并评估财务风险。',
              '接入 DeepSeek 大模型，对异常指标自动生成专项归因分析，输出可读性强的分析结论。',
            ],
            chips: ['Python', 'Pandas', 'PDF 解析', '规则引擎', 'DeepSeek API'],
          },
          {
            date: '2026.05 – 至今', title: '慧食健康食谱平台', sub: '软件著作权申请中', meta: '独立开发',
            bullets: [
              '独立完成 Flask 3.x + MySQL 全栈开发，实现用户注册登录、Session 认证、三餐智能推荐、AI 问答与签到打卡等完整业务闭环。',
              '集成 OpenAI 兼容接口（讯飞星火等）实现 AI 对话与个性化食谱推荐；前端基于 HTML / CSS / JavaScript + Vue 构建响应式界面。',
              '项目已提交软件著作权申请，当前处于审核阶段。',
            ],
            chips: ['Flask', 'MySQL', 'Vue', 'AI 大模型接口', 'PyMySQL'],
          },
          {
            date: '2025.11 – 2026.02', title: '12306 高铁票价查询工具', sub: '', meta: '独立开发',
            bullets: [
              '基于 Tkinter 开发图形界面，结合 Requests + XPath 解析 12306 公开余票及价格数据，实现车次筛选与票价对比。',
              '利用 Matplotlib 绘制不同车次价位散点图，集成异常处理与本地缓存，提升查询效率与用户体验。',
            ],
            chips: ['Tkinter', 'XPath', 'Matplotlib', '缓存机制'],
          },
          {
            date: '2025.12', title: '医智通 Medi_Info_Hub', sub: '', meta: '独立开发',
            bullets: [
              'Python + CustomTkinter 桌面端健康服务应用，集成讯飞星火 AI 医生，支持智能问诊与多轮对话记忆。',
              '聚合健康科普、医疗新闻与医院挂号入口，使用 SQLite 完成本地数据存储。',
            ],
            chips: ['Python', 'CustomTkinter', 'SQLite', '讯飞星火 API'],
          },
          {
            date: '2025.10 – 2025.12', title: '北京物资学院校园交互指南', sub: '', meta: '独立开发',
            bullets: [
              '基于 Vue 3 + Vite 构建响应式前端，实现交互式地图、建筑信息查询与校内路径导航。',
              '组件化开发 + 动态数据绑定，优化移动端浏览体验与页面加载性能。',
            ],
            chips: ['Vue 3', 'Vite', 'JavaScript'],
          },
        ],
      },
      {
        id: 'sec-practice', title: '实践经历', type: 'timeline', columns: 1,
        items: [
          {
            date: '2025.09 – 至今', title: '校学生会宣传部 · 推送运营负责人', sub: '', meta: '',
            bullets: [
              '独立运营官方公众号与官网平台，累计编辑发布原创及活动推文 {strong}50+ 篇{/strong}。',
              '熟练使用秀米 / 135 编辑器及 Canva 设计工具，协同多部门高效完成内容审核及发布，提升校园媒体影响力。',
            ],
            chips: [],
          },
        ],
      },
      {
        id: 'sec-skill', title: '技术栈 & AI 工程化', type: 'cards', columns: 2,
        items: [
          {
            title: '核心开发技能',
            chips: ['Python（精通）', 'Java（熟练）', 'MySQL', 'Flask', 'Vue', 'Pandas / NumPy', '网络爬虫', 'HTML5 / CSS3 / JS', 'Git'],
            bullets: [
              '精通 Python 及 Pandas / NumPy 数据生态；熟练使用 Java、Flask 与 Vue 进行全栈开发，掌握 MySQL 数据库设计与 SQL 优化。',
              '具备网络爬虫、数据清洗与可视化能力，可独立完成从数据采集、处理到前端展示的完整链路，熟悉 Git 协作流程。',
            ],
          },
          {
            title: 'AI 工作流 & 工具链',
            chips: ['LangChain', 'Prompt 工程', 'RAG', 'MCP', 'Harness Engineering', 'Codex', 'Claude Code', 'DeepSeek Harness', 'Cursor / Copilot'],
            bullets: [
              '深度使用 Claude、Claude Code、Codex 等主流模型与工具，擅长构建自动化 AI 工作流与智能体编排。',
              '具备 RAG 检索增强、MCP 工具调用协议与 Harness Engineering 的工程实践经验，持续提升模型输出精准度。',
            ],
          },
        ],
      },
      {
        id: 'sec-soft', title: '综合素质', type: 'timeline', columns: 1,
        items: [
          {
            date: '自学驱动', title: '', sub: '', meta: '',
            bullets: [
              '{strong}极强的自驱力{/strong} — 通过官方文档、开源项目与论文主动学习前沿框架，保持每日技术输入；对量化分析、AI + 金融方向抱有浓厚兴趣。',
              '熟练使用 Office / WPS，擅长制作高质量汇报文档与数据报表；GitHub 持续维护项目仓库，注重代码规范与文档撰写。',
            ],
            chips: [],
          },
          {
            date: '协作沟通', title: '', sub: '', meta: '',
            bullets: [
              '在学生会宣传部统筹跨部门合作，参与 3 场校级活动宣发；善于清晰表达技术思路，曾为部门成员培训排版与基础设计工具。',
            ],
            chips: [],
          },
        ],
      },
      {
        id: 'sec-quote', title: '自我驱动', type: 'quote', columns: 1,
        items: [
          { text: '"对不会的技术永远保持好奇，坚持通过项目实战自学新框架。相信技术赋能金融创新，渴望在金融科技领域持续深耕，成为复合型开发者。"' },
        ],
      },
    ],
  })
}

/* ---------- 空白模板：真正的空文档（从零开始，无任何示例内容） ---------- */
export function blankResume() {
  return emptyResume()
}

/* ---------- 富文本标记渲染：{strong}…{/strong} -> <strong> ---------- */
export function renderRich(text) {
  return (text || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\{strong\}([\s\S]*?)\{\/strong\}/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>')
}


/* ---------- 头像形状映射（border-radius 方案，导出兼容） ---------- */
export const AVATAR_SHAPES = [
  { id: 'circle',  name: '圆形',     radius: '50%' },
  { id: 'rounded', name: '圆弧矩形（默认）', radius: '28%' },
  { id: 'square',  name: '方形',     radius: '2px' },
  { id: 'arch',    name: '拱形（上圆下方）', radius: '50% 50% 6px 6px' },
  { id: 'leaf',    name: '叶片',     radius: '4px 50% 4px 50%' },
  { id: 'blob',    name: '鹅卵石',   radius: '62% 38% 46% 54% / 56% 40% 60% 44%' },
  { id: 'egg',     name: '蛋形',     radius: '50% 50% 50% 50% / 58% 58% 42% 42%' },
]
export function avatarRadius(shapeId) {
  return (AVATAR_SHAPES.find((s) => s.id === shapeId) || AVATAR_SHAPES[0]).radius
}

/* ---------- 预设清单：只保留「我的简历7」 ---------- */
export const PRESETS = [
  { id: 'resume7', name: '我的简历7 · 江乐瑜', build: () => resume7Resume() },
]

/* ---------- 简历7 预设（荣誉为两列网格，8 项） ---------- */
export function resume7Resume() {
  const r = clone(defaultResume())
  r.basics.avatar = './profile.png'
  r.basics.avatarShape = 'circle'
  r.basics.avatarPos = 'left'
  r.sections = r.sections.map((sec) => {
    if (sec.id === 'sec-award') {
      return {
        ...sec,
        title: '获奖荣誉与证书',
        columns: 2,
        items: [
          { strong: '2026 中国国际大学生创新大赛', detail: '省级二等奖', role: '负责人' },
          { strong: '大学英语六级（CET-6）', detail: '538 分', role: '' },
          { strong: '北京大学生创新创业大赛', detail: '三等奖', role: '负责人' },
          { strong: '2026 全国大学生英语竞赛（NECCS）', detail: '三等奖', role: '' },
          { strong: '第三届"潮头杯"创新创业大赛', detail: '校级二等奖', role: '负责人' },
          { strong: '全国计算机等级考试二级', detail: 'MS Office 证书 + Python 程序设计证书', role: '' },
          { strong: '2026 年挑战杯', detail: '三等奖', role: '' },
          { strong: '2026 年暑期社会实践', detail: '校级一等奖', role: '' },
        ],
      }
    }
    return sec
  })
  return r
}
