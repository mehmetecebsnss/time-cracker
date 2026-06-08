# Troubleshooting Guide

## Common Issues and Solutions

### 1. Electron Download Taking Forever

**Symptom:**
```
[1] Downloading Electron binary...
```
Stays on this message for a long time.

**Cause:** Electron binary is ~150MB, first-time download

**Solutions:**
- **Wait it out** - This is normal on first run (5-10 minutes)
- **Check internet** - Ensure stable connection
- **Check firewall** - Allow npm/electron through firewall
- **Manual download** - If stuck, try:
  ```bash
  npm cache clean --force
  npm install
  npm run dev
  ```

### 2. "Port 5173 Already in Use"

**Symptom:**
```
Error: Port 5173 is already in use
```

**Solutions:**

**Option 1 - Kill the process:**
```bash
# Find the process
netstat -ano | findstr :5173

# Kill it (replace <PID> with actual process ID)
taskkill /PID <PID> /F
```

**Option 2 - Change the port:**
Edit `vite.config.ts`:
```typescript
server: {
  port: 5174,  // Change to 5174 or any free port
}
```

Then update `package.json`:
```json
"dev:electron": "wait-on http://localhost:5174 && electron ."
```

### 3. TypeScript Errors

**Symptom:**
```
error TS2503: Cannot find namespace 'NodeJS'
```

**Solution:**
Already fixed in the code. If you see this:
```bash
npm run type-check
```
Should return `Exit Code: 0`

If not:
```bash
npm install --save-dev @types/node
```

### 4. CSS Not Loading / Blank Screen

**Symptom:**
- App opens but shows no styling
- Everything is white/unstyled

**Solution 1 - Verify Tailwind:**
```bash
npm install --save-dev @tailwindcss/postcss
```

**Solution 2 - Check postcss.config.js:**
Should contain:
```javascript
export default {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
}
```

**Solution 3 - Hard refresh:**
In Electron window: `Ctrl+Shift+R`

### 5. Database Errors

**Symptom:**
```
Error: SQLITE_ERROR: no such table: Tasks
```

**Solution:**
Database wasn't created properly.

```bash
# 1. Stop the app (Ctrl+C in terminal)
# 2. Find and delete the database file:
# Windows: %APPDATA%\time-operating-system\time-os.db
# 3. Restart the app
npm run dev
```

Database will be recreated automatically.

### 6. "Cannot Find Module" Errors

**Symptom:**
```
Error: Cannot find module 'better-sqlite3'
```

**Solution:**
```bash
# Remove and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### 7. Electron Window Won't Open

**Symptom:**
- Vite starts successfully
- Electron downloads
- But no window appears

**Solutions:**

**Check console output:**
Look for error messages after "Downloading Electron binary..."

**Try running Electron directly:**
```bash
.\node_modules\.bin\electron .
```

**Check main.js path:**
Verify `package.json` has:
```json
"main": "electron/main.js"
```

### 8. Hot Reload Not Working

**Symptom:**
- Make changes to React code
- App doesn't update

**Solution:**
This is normal - Electron needs manual refresh.

**Refresh the window:**
- `Ctrl+R` - Reload renderer process
- `Ctrl+Shift+R` - Hard reload
- Or close and restart: `npm run dev`

### 9. Build Errors

**Symptom:**
```
npm run build
# Errors during build
```

**Solution:**
```bash
# Type check first
npm run type-check

# If type check passes, try:
npm run build

# Check output in dist/ folder
```

### 10. SQLite Native Module Error

**Symptom:**
```
Error: The module was compiled against a different Node.js version
```

**Solution:**
```bash
# Rebuild better-sqlite3
npm rebuild better-sqlite3
npm run dev
```

If still fails:
```bash
# Complete reinstall
rm -rf node_modules
npm install
```

### 11. "Module type not specified" Warning

**Symptom:**
```
Warning: Module type of postcss.config.js is not specified
```

**Solution:**
Already fixed - `package.json` has `"type": "module"`

If you see this, verify:
```json
{
  "type": "module",
  ...
}
```

### 12. Vite Build Fails

**Symptom:**
```
npm run build
# [vite] Rollup failed to resolve import
```

**Solution:**
Check import paths. Should be:
```typescript
import { Component } from './Component'  // .tsx extension omitted
```

Run type-check first:
```bash
npm run type-check  # Should be clean
```

### 13. Dev Tools Not Opening

**Symptom:**
Want to debug but dev tools don't open

**Solution:**
Edit `electron/main.js`:

The line is already there:
```javascript
mainWindow.webContents.openDevTools();
```

If removed, add it back after:
```javascript
mainWindow.loadURL('http://localhost:5173');
```

### 14. Timer Audio Not Playing

**Symptom:**
Timer completes but no sound

**Cause:**
Audio element uses data URI (embedded in code)

**Solution:**
This is expected in some browsers. The notification is visual (timer stops).

To add custom sound:
1. Add audio file to `public/` folder
2. Update `useSession.ts`:
```typescript
audioRef.current = new Audio('/notification.mp3');
```

### 15. Week Not Resetting

**Symptom:**
It's Monday but still showing last week

**Solution:**
Week resets happen automatically but require manual closure on Sunday.

**To manually close week:**
1. Click "Close Week" button (appears on Sunday)
2. Or call: `window.electronAPI.weeks.close(currentWeekId)`

### 16. Progress Bar Not Updating

**Symptom:**
Complete sessions but bar stays empty

**Check:**
1. Open Dev Tools (`Ctrl+Shift+I`)
2. Check Console for errors
3. Verify database:
```sql
-- Sessions should have duration_minutes
SELECT * FROM Sessions WHERE duration_minutes IS NOT NULL;
```

**Solution:**
Likely session didn't save. Try:
1. Stop session properly (not just close timer)
2. Rate focus and click "Save Session"

## Debugging Tips

### Enable Verbose Logging

Edit `electron/main.js`, add at top:
```javascript
console.log('Debug: Function called with:', args);
```

### Check Database Directly

Install SQLite browser:
```bash
# Install DB Browser for SQLite
# Open: %APPDATA%/time-operating-system/time-os.db
```

View all tables and data.

### Inspect IPC Communication

In `electron/preload.js`, add logging:
```javascript
tasks: {
  getAll: () => {
    console.log('IPC: tasks:getAll called');
    return ipcRenderer.invoke('tasks:getAll');
  }
}
```

### React DevTools

Install React DevTools Chrome extension, then:
```bash
# In dev mode, press F12
# Check React tab
```

## Performance Issues

### App Running Slow

**Check memory usage:**
- Task Manager → Find "time-operating-system"
- Should be ~150MB

**Solutions:**
- Close other Electron apps
- Restart the app
- Check for console errors

### Database Growing Large

Normal SQLite file should be <10MB for years of data.

If larger:
```sql
VACUUM;  -- Compact the database
```

## Still Having Issues?

### Collect Debug Info

1. **TypeScript status:**
```bash
npm run type-check
```

2. **Console errors:**
Open Dev Tools → Console tab

3. **Database location:**
Check if file exists at:
- Windows: `%APPDATA%\time-operating-system\time-os.db`

4. **Package versions:**
```bash
npm list --depth=0
```

### Nuclear Option - Full Reset

```bash
# 1. Stop the app
# 2. Delete everything
rm -rf node_modules package-lock.json dist build
# 3. Delete database (backup first!)
# 4. Reinstall
npm install
npm run dev
```

## Quick Reference

### Essential Commands
```bash
npm run dev          # Start development
npm run type-check   # Verify TypeScript
npm run build        # Build React app
npm run build:electron  # Package Electron

# Debugging
Ctrl+Shift+I         # Open Dev Tools
Ctrl+R               # Reload window
Ctrl+Shift+R         # Hard reload
```

### Key Files to Check
- `package.json` - Dependencies and scripts
- `electron/main.js` - Main process and database
- `src/App.tsx` - Application logic
- Database: `%APPDATA%\time-operating-system\time-os.db`

### Logs Location
- Dev console: In Electron Dev Tools
- Main process: Terminal where `npm run dev` runs

---

**Most issues resolve with:** `npm install` + restart

**For database issues:** Delete database file, restart app

**For build issues:** `npm run type-check` first
