/**
 * The preload script runs before. It has access to web APIs
 * as well as Electron's renderer process modules and some
 * polyfilled Node.js functions.
 *
 * https://www.electronjs.org/docs/latest/tutorial/sandbox
 */
const { contextBridge, ipcRenderer } = require('electron')

window.addEventListener('DOMContentLoaded', () => {
  const replaceText = (selector, text) => {
    const element = document.getElementById(selector)
    if (element) element.innerText = text
  }

  for (const type of ['chrome', 'node', 'electron']) {
    replaceText(`${type}-version`, process.versions[type])
  }
})

// 窗口控制 API
contextBridge.exposeInMainWorld('windowAPI', {
  minimize: () => ipcRenderer.invoke('window-minimize'),
  maximize: () => ipcRenderer.invoke('window-maximize'),
  close: () => ipcRenderer.invoke('window-close'),
  isMaximized: () => ipcRenderer.invoke('window-is-maximized'),
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('window-set-always-on-top', flag),
  isAlwaysOnTop: () => ipcRenderer.invoke('window-is-always-on-top'),
  setOpacity: (opacity) => ipcRenderer.invoke('window-set-opacity', opacity),
  getOpacity: () => ipcRenderer.invoke('window-get-opacity'),
  onStateChanged: (callback) => ipcRenderer.on('window-state-changed', (event, state) => callback(state)),
  removeStateChangedListener: () => ipcRenderer.removeAllListeners('window-state-changed')
})

// 主题控制 API
contextBridge.exposeInMainWorld('themeAPI', {
  isDark: () => ipcRenderer.invoke('theme-is-dark'),
  setMode: (mode) => ipcRenderer.invoke('theme-set-mode', mode),
  getMode: () => ipcRenderer.invoke('theme-get-mode'),
  onThemeChanged: (callback) => ipcRenderer.on('theme-changed', (event, isDark) => callback(isDark)),
  removeThemeChangedListener: () => ipcRenderer.removeAllListeners('theme-changed')
})

// 截图 API
contextBridge.exposeInMainWorld('screenshotAPI', {
  capture: () => ipcRenderer.invoke('screenshot-capture')
})

// 日志 API
contextBridge.exposeInMainWorld('logAPI', {
  getAll: () => ipcRenderer.invoke('log-get-all'),
  clear: () => ipcRenderer.invoke('log-clear'),
  add: (level, message) => ipcRenderer.invoke('log-add', level, message),
  onNewLog: (callback) => ipcRenderer.on('new-log', (event, log) => callback(log)),
  removeNewLogListener: () => ipcRenderer.removeAllListeners('new-log'),
  onTogglePanel: (callback) => ipcRenderer.on('toggle-log-panel', (event) => callback())
})

// 上下文菜单 API
contextBridge.exposeInMainWorld('contextMenuAPI', {
  show: () => ipcRenderer.send('show-context-menu')
})

// 应用菜单 API
contextBridge.exposeInMainWorld('menuAPI', {
  showApplicationMenu: () => ipcRenderer.send('show-application-menu')
})
