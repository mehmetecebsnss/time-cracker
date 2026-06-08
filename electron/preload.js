const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Tasks
  tasks: {
    getAll: () => ipcRenderer.invoke('tasks:getAll'),
    create: (task) => ipcRenderer.invoke('tasks:create', task),
    update: (id, updates) => ipcRenderer.invoke('tasks:update', id, updates),
    delete: (id) => ipcRenderer.invoke('tasks:delete', id),
  },
  
  // Weeks
  weeks: {
    getCurrent: () => ipcRenderer.invoke('weeks:getCurrent'),
    close: (weekId) => ipcRenderer.invoke('weeks:close', weekId),
    getAll: () => ipcRenderer.invoke('weeks:getAll'),
  },
  
  // Sessions
  sessions: {
    start: (taskId, weekId) => ipcRenderer.invoke('sessions:start', taskId, weekId),
    stop: (sessionId, focusRating, notes, endTimeOverride) => ipcRenderer.invoke('sessions:stop', sessionId, focusRating, notes, endTimeOverride),
    getByWeek: (weekId) => ipcRenderer.invoke('sessions:getByWeek', weekId),
    getByTask: (taskId, weekId) => ipcRenderer.invoke('sessions:getByTask', taskId, weekId),
    createManual: (taskId, weekId, startTime, endTime, focusRating, notes) => 
      ipcRenderer.invoke('sessions:createManual', taskId, weekId, startTime, endTime, focusRating, notes),
    getLastByTask: (taskId, weekId) => ipcRenderer.invoke('sessions:getLastByTask', taskId, weekId),
    update: (sessionId, updates) => ipcRenderer.invoke('sessions:update', sessionId, updates),
    deleteLastByTask: (taskId, weekId) => ipcRenderer.invoke('sessions:deleteLastByTask', taskId, weekId),
    restoreLastDeleted: (taskId, weekId) => ipcRenderer.invoke('sessions:restoreLastDeleted', taskId, weekId),
  },
  
  // Analytics
  analytics: {
    lifetime: () => ipcRenderer.invoke('analytics:lifetime'),
    weekly: (weekId) => ipcRenderer.invoke('analytics:weekly', weekId),
  },
});
