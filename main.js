// Modules to control application life and create native browser window
const { app, BrowserWindow, ipcMain, Menu, globalShortcut, nativeTheme, desktopCapturer, dialog } = require('electron')
const path = require('path')
const fs = require('fs')

let mainWindow = null

function createWindow () {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // and load the index.html of the app.
  mainWindow.loadFile('index.html')

  // Open the DevTools.
  // mainWindow.webContents.openDevTools()

  // 监听窗口状态变化
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window-state-changed', 'maximized')
  })

  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window-state-changed', 'unmaximized')
  })

  mainWindow.on('focus', () => {
    mainWindow.webContents.send('window-state-changed', 'focused')
  })

  mainWindow.on('blur', () => {
    mainWindow.webContents.send('window-state-changed', 'blurred')
  })

  // 监听主题变化
  nativeTheme.on('updated', () => {
    mainWindow.webContents.send('theme-changed', nativeTheme.shouldUseDarkColors)
  })
}

// 窗口控制 IPC 处理
ipcMain.handle('window-minimize', () => {
  if (mainWindow) {
    mainWindow.minimize()
  }
})

ipcMain.handle('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow.maximize()
    }
  }
})

ipcMain.handle('window-close', () => {
  if (mainWindow) {
    mainWindow.close()
  }
})

ipcMain.handle('window-is-maximized', () => {
  if (mainWindow) {
    return mainWindow.isMaximized()
  }
  return false
})

ipcMain.handle('window-set-always-on-top', (event, flag) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(flag)
  }
})

ipcMain.handle('window-is-always-on-top', () => {
  if (mainWindow) {
    return mainWindow.isAlwaysOnTop()
  }
  return false
})

ipcMain.handle('window-set-opacity', (event, opacity) => {
  if (mainWindow) {
    mainWindow.setOpacity(opacity)
  }
})

ipcMain.handle('window-get-opacity', () => {
  if (mainWindow) {
    return mainWindow.getOpacity()
  }
  return 1
})

// 系统主题相关
ipcMain.handle('theme-is-dark', () => {
  return nativeTheme.shouldUseDarkColors
})

ipcMain.handle('theme-set-mode', (event, mode) => {
  nativeTheme.themeSource = mode
  return nativeTheme.shouldUseDarkColors
})

ipcMain.handle('theme-get-mode', () => {
  return nativeTheme.themeSource
})

// 截图功能
ipcMain.handle('screenshot-capture', async () => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 }
    })

    if (sources.length === 0) {
      return { success: false, error: 'No screen sources found' }
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const screenshotPath = path.join(app.getPath('pictures'), `screenshot-${timestamp}.png`)
    
    const thumbnail = sources[0].thumbnail
    const imageBuffer = thumbnail.toPNG()
    
    fs.writeFileSync(screenshotPath, imageBuffer)
    
    return { success: true, path: screenshotPath }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 日志功能
const logs = []
const MAX_LOGS = 1000

function addLog(level, message) {
  const timestamp = new Date().toISOString()
  const logEntry = { timestamp, level, message }
  logs.push(logEntry)
  
  if (logs.length > MAX_LOGS) {
    logs.shift()
  }
  
  if (mainWindow) {
    mainWindow.webContents.send('new-log', logEntry)
  }
}

ipcMain.handle('log-get-all', () => {
  return [...logs]
})

ipcMain.handle('log-clear', () => {
  logs.length = 0
  return true
})

ipcMain.handle('log-add', (event, level, message) => {
  addLog(level, message)
  return true
})

// 创建应用菜单
function createMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '新建窗口',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            addLog('info', '新建窗口')
            createWindow()
          }
        },
        { type: 'separator' },
        {
          label: '退出',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            addLog('info', '退出应用')
            app.quit()
          }
        }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'delete', label: '删除' },
        { type: 'separator' },
        { role: 'selectAll', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '刷新' },
        { role: 'forceReload', label: '强制刷新' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '重置缩放' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' }
      ]
    },
    {
      label: '窗口',
      submenu: [
        { role: 'minimize', label: '最小化' },
        { role: 'zoom', label: '缩放' },
        { role: 'close', label: '关闭' }
      ]
    },
    {
      label: '主题',
      submenu: [
        {
          label: '浅色主题',
          accelerator: 'CmdOrCtrl+Shift+L',
          click: () => {
            nativeTheme.themeSource = 'light'
            addLog('info', '切换到浅色主题')
            mainWindow.webContents.send('theme-changed', false)
          }
        },
        {
          label: '深色主题',
          accelerator: 'CmdOrCtrl+Shift+D',
          click: () => {
            nativeTheme.themeSource = 'dark'
            addLog('info', '切换到深色主题')
            mainWindow.webContents.send('theme-changed', true)
          }
        },
        {
          label: '跟随系统',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => {
            nativeTheme.themeSource = 'system'
            addLog('info', '切换到跟随系统主题')
            mainWindow.webContents.send('theme-changed', nativeTheme.shouldUseDarkColors)
          }
        }
      ]
    },
    {
      label: '工具',
      submenu: [
        {
          label: '截图',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: async () => {
            addLog('info', '开始截图')
            const result = await desktopCapturer.getSources({
              types: ['screen'],
              thumbnailSize: { width: 1920, height: 1080 }
            })
            
            if (result.length > 0) {
              const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
              const screenshotPath = path.join(app.getPath('pictures'), `screenshot-${timestamp}.png`)
              const imageBuffer = result[0].thumbnail.toPNG()
              fs.writeFileSync(screenshotPath, imageBuffer)
              addLog('info', `截图已保存: ${screenshotPath}`)
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: '截图完成',
                message: `截图已保存至:\n${screenshotPath}`
              })
            }
          }
        },
        {
          label: '显示日志面板',
          accelerator: 'CmdOrCtrl+Shift+L',
          click: () => {
            addLog('info', '显示日志面板')
            mainWindow.webContents.send('toggle-log-panel')
          }
        }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// 执行编辑操作的辅助函数
function executeEditCommand(webContents, command) {
  const commands = {
    undo: 'document.execCommand("undo")',
    redo: 'document.execCommand("redo")',
    cut: 'document.execCommand("cut")',
    copy: 'document.execCommand("copy")',
    paste: 'document.execCommand("paste")',
    delete: 'document.execCommand("delete")',
    selectAll: 'document.execCommand("selectAll")'
  }
  
  if (commands[command]) {
    webContents.executeJavaScript(commands[command])
    addLog('info', `执行编辑操作: ${command}`)
  }
}

// 创建上下文菜单
function createContextMenu() {
  ipcMain.on('show-context-menu', (event) => {
    const webContents = event.sender
    const template = [
      {
        label: '撤销',
        accelerator: 'CmdOrCtrl+Z',
        click: () => executeEditCommand(webContents, 'undo')
      },
      {
        label: '重做',
        accelerator: 'CmdOrCtrl+Y',
        click: () => executeEditCommand(webContents, 'redo')
      },
      { type: 'separator' },
      {
        label: '剪切',
        accelerator: 'CmdOrCtrl+X',
        click: () => executeEditCommand(webContents, 'cut')
      },
      {
        label: '复制',
        accelerator: 'CmdOrCtrl+C',
        click: () => executeEditCommand(webContents, 'copy')
      },
      {
        label: '粘贴',
        accelerator: 'CmdOrCtrl+V',
        click: () => executeEditCommand(webContents, 'paste')
      },
      {
        label: '删除',
        accelerator: 'Delete',
        click: () => executeEditCommand(webContents, 'delete')
      },
      { type: 'separator' },
      {
        label: '全选',
        accelerator: 'CmdOrCtrl+A',
        click: () => executeEditCommand(webContents, 'selectAll')
      }
    ]

    const menu = Menu.buildFromTemplate(template)
    menu.popup({ window: BrowserWindow.fromWebContents(webContents) })
  })
}

// 显示应用菜单
ipcMain.on('show-application-menu', (event) => {
  const menu = Menu.getApplicationMenu()
  if (menu && mainWindow) {
    menu.popup({ window: mainWindow })
    addLog('info', '显示应用菜单')
  }
})

// 注册全局快捷键
function registerGlobalShortcuts() {
  // 退出应用
  globalShortcut.register('CmdOrCtrl+Q', () => {
    addLog('info', '全局快捷键: 退出应用')
    app.quit()
  })

  // 刷新
  globalShortcut.register('CmdOrCtrl+R', () => {
    if (mainWindow) {
      addLog('info', '全局快捷键: 刷新页面')
      mainWindow.webContents.reload()
    }
  })

  // 强制刷新
  globalShortcut.register('CmdOrCtrl+Shift+R', () => {
    if (mainWindow) {
      addLog('info', '全局快捷键: 强制刷新页面')
      mainWindow.webContents.reloadIgnoringCache()
    }
  })

  // 截图
  globalShortcut.register('CmdOrCtrl+Shift+P', async () => {
    addLog('info', '全局快捷键: 截图')
    const result = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 }
    })
    
    if (result.length > 0) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const screenshotPath = path.join(app.getPath('pictures'), `screenshot-${timestamp}.png`)
      const imageBuffer = result[0].thumbnail.toPNG()
      fs.writeFileSync(screenshotPath, imageBuffer)
      addLog('info', `截图已保存: ${screenshotPath}`)
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: '截图完成',
        message: `截图已保存至:\n${screenshotPath}`
      })
    }
  })

  // 切换主题
  globalShortcut.register('CmdOrCtrl+Shift+D', () => {
    nativeTheme.themeSource = 'dark'
    addLog('info', '全局快捷键: 切换到深色主题')
    mainWindow.webContents.send('theme-changed', true)
  })

  globalShortcut.register('CmdOrCtrl+Shift+L', () => {
    nativeTheme.themeSource = 'light'
    addLog('info', '全局快捷键: 切换到浅色主题')
    mainWindow.webContents.send('theme-changed', false)
  })

  globalShortcut.register('CmdOrCtrl+Shift+S', () => {
    nativeTheme.themeSource = 'system'
    addLog('info', '全局快捷键: 切换到跟随系统主题')
    mainWindow.webContents.send('theme-changed', nativeTheme.shouldUseDarkColors)
  })
}

// 取消注册全局快捷键
function unregisterGlobalShortcuts() {
  globalShortcut.unregisterAll()
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  createWindow()
  createMenu()
  createContextMenu()
  registerGlobalShortcuts()
  addLog('info', '应用启动成功')

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', function () {
  unregisterGlobalShortcuts()
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  unregisterGlobalShortcuts()
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
