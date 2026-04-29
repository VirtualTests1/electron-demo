/**
 * This file is loaded via the <script> tag in the index.html file and will
 * be executed in the renderer process for that window. No Node.js APIs are
 * available in this process because `nodeIntegration` is turned off and
 * `contextIsolation` is turned on. Use the contextBridge API in `preload.js`
 * to expose Node.js functionality from the main process.
 */

// DOM 元素引用
const elements = {
  btnMenu: document.getElementById('btn-menu'),
  btnMinimize: document.getElementById('btn-minimize'),
  btnMaximize: document.getElementById('btn-maximize'),
  btnClose: document.getElementById('btn-close'),
  iconMaximize: document.getElementById('icon-maximize'),
  iconUnmaximize: document.getElementById('icon-unmaximize'),
  alwaysOnTop: document.getElementById('always-on-top'),
  opacitySlider: document.getElementById('opacity-slider'),
  opacityValue: document.getElementById('opacity-value'),
  themeLight: document.getElementById('theme-light'),
  themeDark: document.getElementById('theme-dark'),
  themeSystem: document.getElementById('theme-system'),
  btnScreenshot: document.getElementById('btn-screenshot'),
  btnToggleLog: document.getElementById('btn-toggle-log'),
  logPanel: document.getElementById('log-panel'),
  logContent: document.getElementById('log-content'),
  btnClearLog: document.getElementById('btn-clear-log'),
  btnCloseLog: document.getElementById('btn-close-log'),
  levelBtns: document.querySelectorAll('.level-btn')
}

// 状态管理
let currentFilter = 'all'
let logs = []

// 初始化
async function init() {
  await initWindowControls()
  await initTheme()
  initEventListeners()
  await initLogs()
  addLog('info', '渲染进程初始化完成')
}

// 初始化窗口控制
async function initWindowControls() {
  const isMaximized = await window.windowAPI.isMaximized()
  updateMaximizeButton(isMaximized)

  const isAlwaysOnTop = await window.windowAPI.isAlwaysOnTop()
  elements.alwaysOnTop.checked = isAlwaysOnTop

  const opacity = await window.windowAPI.getOpacity()
  elements.opacitySlider.value = Math.round(opacity * 100)
  elements.opacityValue.textContent = `${Math.round(opacity * 100)}%`
}

// 初始化主题
async function initTheme() {
  const isDark = await window.themeAPI.isDark()
  updateTheme(isDark)

  const mode = await window.themeAPI.getMode()
  updateThemeButton(mode)
}

// 初始化日志
async function initLogs() {
  logs = await window.logAPI.getAll()
  renderLogs()
}

// 更新最大化按钮状态
function updateMaximizeButton(isMaximized) {
  if (isMaximized) {
    elements.iconMaximize.classList.add('icon-hide')
    elements.iconMaximize.classList.remove('icon-show')
    elements.iconUnmaximize.classList.add('icon-show')
    elements.iconUnmaximize.classList.remove('icon-hide')
  } else {
    elements.iconMaximize.classList.remove('icon-hide')
    elements.iconMaximize.classList.add('icon-show')
    elements.iconUnmaximize.classList.remove('icon-show')
    elements.iconUnmaximize.classList.add('icon-hide')
  }
}

// 更新主题
function updateTheme(isDark) {
  if (isDark) {
    document.body.classList.add('dark-theme')
    document.body.classList.remove('light-theme')
  } else {
    document.body.classList.add('light-theme')
    document.body.classList.remove('dark-theme')
  }
}

// 更新主题按钮状态
function updateThemeButton(mode) {
  const themeButtons = [elements.themeLight, elements.themeDark, elements.themeSystem]
  themeButtons.forEach(btn => {
    if (btn.dataset.theme === mode) {
      btn.classList.add('active')
    } else {
      btn.classList.remove('active')
    }
  })
}

// 渲染日志
function renderLogs() {
  const filteredLogs = currentFilter === 'all' 
    ? logs 
    : logs.filter(log => log.level === currentFilter)

  elements.logContent.innerHTML = filteredLogs.map(log => {
    const time = new Date(log.timestamp).toLocaleTimeString()
    return `<div class="log-entry log-${log.level}">
      <span class="log-time">${time}</span>
      <span class="log-level">[${log.level.toUpperCase()}]</span>
      <span class="log-message">${escapeHtml(log.message)}</span>
    </div>`
  }).join('')

  elements.logContent.scrollTop = elements.logContent.scrollHeight
}

// HTML 转义
function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

// 添加日志
function addLog(level, message) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level,
    message
  }
  logs.push(logEntry)
  renderLogs()
}

// 切换日志面板
function toggleLogPanel() {
  elements.logPanel.classList.toggle('hidden')
  if (!elements.logPanel.classList.contains('hidden')) {
    renderLogs()
  }
}

// 事件监听器
function initEventListeners() {
  // 菜单按钮
  elements.btnMenu.addEventListener('click', () => {
    addLog('info', '点击菜单按钮')
    window.menuAPI.showApplicationMenu()
  })

  // Alt 键显示菜单
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Alt' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      addLog('info', '按下 Alt 键显示菜单')
      window.menuAPI.showApplicationMenu()
    }
  })

  // 窗口控制按钮
  elements.btnMinimize.addEventListener('click', () => {
    addLog('info', '点击最小化按钮')
    window.windowAPI.minimize()
  })

  elements.btnMaximize.addEventListener('click', async () => {
    addLog('info', '点击最大化/还原按钮')
    await window.windowAPI.maximize()
    const isMaximized = await window.windowAPI.isMaximized()
    updateMaximizeButton(isMaximized)
  })

  elements.btnClose.addEventListener('click', () => {
    addLog('info', '点击关闭按钮')
    window.windowAPI.close()
  })

  // 窗口状态变化监听
  window.windowAPI.onStateChanged(async (state) => {
    if (state === 'maximized' || state === 'unmaximized') {
      const isMaximized = await window.windowAPI.isMaximized()
      updateMaximizeButton(isMaximized)
    }
  })

  // 置顶开关
  elements.alwaysOnTop.addEventListener('change', (e) => {
    const isChecked = e.target.checked
    addLog('info', `窗口置顶: ${isChecked ? '开启' : '关闭'}`)
    window.windowAPI.setAlwaysOnTop(isChecked)
  })

  // 透明度滑块
  elements.opacitySlider.addEventListener('input', (e) => {
    const value = e.target.value
    const opacity = value / 100
    elements.opacityValue.textContent = `${value}%`
    window.windowAPI.setOpacity(opacity)
  })

  // 主题按钮
  elements.themeLight.addEventListener('click', () => {
    addLog('info', '切换到浅色主题')
    window.themeAPI.setMode('light')
    updateTheme(false)
    updateThemeButton('light')
  })

  elements.themeDark.addEventListener('click', () => {
    addLog('info', '切换到深色主题')
    window.themeAPI.setMode('dark')
    updateTheme(true)
    updateThemeButton('dark')
  })

  elements.themeSystem.addEventListener('click', async () => {
    addLog('info', '切换到跟随系统主题')
    const isDark = await window.themeAPI.setMode('system')
    updateTheme(isDark)
    updateThemeButton('system')
  })

  // 主题变化监听
  window.themeAPI.onThemeChanged((isDark) => {
    updateTheme(isDark)
  })

  // 截图按钮
  elements.btnScreenshot.addEventListener('click', async () => {
    addLog('info', '点击截图按钮')
    const result = await window.screenshotAPI.capture()
    if (result.success) {
      addLog('info', `截图成功: ${result.path}`)
    } else {
      addLog('error', `截图失败: ${result.error}`)
    }
  })

  // 日志面板切换
  elements.btnToggleLog.addEventListener('click', () => {
    addLog('info', '切换日志面板显示')
    toggleLogPanel()
  })

  elements.btnCloseLog.addEventListener('click', () => {
    elements.logPanel.classList.add('hidden')
  })

  elements.btnClearLog.addEventListener('click', async () => {
    addLog('info', '清空日志')
    await window.logAPI.clear()
    logs = []
    renderLogs()
  })

  // 日志级别过滤
  elements.levelBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      elements.levelBtns.forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      currentFilter = btn.dataset.level
      renderLogs()
    })
  })

  // 新日志监听
  window.logAPI.onNewLog((log) => {
    logs.push(log)
    renderLogs()
  })

  // 切换日志面板命令
  window.logAPI.onTogglePanel(() => {
    toggleLogPanel()
  })

  // 右键上下文菜单
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault()
    window.contextMenuAPI.show()
  })
}

// 启动应用
init()