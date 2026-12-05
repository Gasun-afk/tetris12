const { app, BrowserWindow, ipcMain } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
app.disableHardwareAcceleration();
let matchmakingServer = null;
const MATCHMAKING_PORT = 8787;
function ensureMatchmakingServer(){
  if(matchmakingServer && matchmakingServer.exitCode === null) return {ok:true,port:MATCHMAKING_PORT};
  const serverPath=path.join(__dirname,'server.js');
  matchmakingServer=spawn(process.execPath,[serverPath],{cwd:__dirname,windowsHide:true,stdio:'ignore',env:{...process.env,ELECTRON_RUN_AS_NODE:'1',PORT:String(MATCHMAKING_PORT),HOST:'127.0.0.1'}});
  matchmakingServer.on('error',err=>console.error('[matchmaking-server]',err));
  matchmakingServer.on('exit',code=>console.log('[matchmaking-server-exit]',code));
  return {ok:true,port:MATCHMAKING_PORT};
}
ipcMain.handle('online-server-start',()=>ensureMatchmakingServer());
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-gpu-compositing');
app.commandLine.appendSwitch('in-process-gpu');
function createWindow(){
  const win = new BrowserWindow({width: 1440, height: 900, minWidth: 1050, minHeight: 700, backgroundColor:'#08090c', webPreferences:{preload:path.join(__dirname,'preload.js'), contextIsolation:true, nodeIntegration:false}});
  win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    console.log(`[renderer:${level}] ${message} (${sourceId}:${line})`);
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('[renderer-gone]', details);
  });
  win.loadFile(path.join(__dirname,'index.html'));
}
app.whenReady().then(()=>{createWindow(); app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0) createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin') app.quit();});
app.on('will-quit',()=>{if(matchmakingServer && matchmakingServer.exitCode===null) matchmakingServer.kill();});
