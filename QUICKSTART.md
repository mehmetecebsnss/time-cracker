# Quick Start Guide

## Running the Application

### Development Mode

Start the development server with hot reload:

```bash
npm run dev
```

This will:
1. Start Vite dev server on http://localhost:5173
2. Launch Electron window automatically
3. Enable hot reload for all changes

### First Run

When you first run the application:

1. **Database Initialization**: SQLite database will be created automatically at:
   - Windows: `%APPDATA%/time-operating-system/time-os.db`
   - macOS: `~/Library/Application Support/time-operating-system/time-os.db`
   - Linux: `~/.config/time-operating-system/time-os.db`

2. **Week Creation**: Current week (Monday-Sunday) will be created automatically

3. **Create Your First Task**: Click "+ New Task" button

## Basic Workflow

### 1. Create a Task

- Click "+ New Task"
- Enter task name (e.g., "Deep Work", "Learning", "Exercise")
- Choose category (e.g., "Work", "Personal", "Study")
- Set weekly target hours (e.g., 10 hours)
- Set minimum required hours (e.g., 5 hours)
- Optional: Set stretch target (e.g., 15 hours)
- Choose a color for visual identification
- Set Pomodoro length (default: 25 minutes)
- Click "Create Task"

### 2. Start a Session

- Click on the task name
- Timer starts automatically
- Work until timer completes
- Sound notification plays when complete

### 3. Stop a Session

- Click "Stop" button
- Rate your focus (1-5 scale)
- Add optional notes
- Click "Save Session"
- Progress bar updates automatically

### 4. Monitor Progress

- **Vertical bars**: Fill up as you complete sessions
- **Yellow line**: Minimum required threshold
- **Green line**: Stretch target
- **Color coding**:
  - Red: Below minimum
  - Your chosen color: On track
  - Green: Stretch goal achieved

### 5. Weekly Reset

At the end of the week (Sunday 23:59):

1. "Ready to Reset" badge appears
2. Click "Close Week" button
3. Review weekly summary modal:
   - Total productive time
   - Target achievement percentage
   - Task-by-task breakdown
   - Focus scores
4. Confirm to close week
5. All progress saved to history
6. New week starts automatically
7. Task counters reset to 0

## Features Overview

### Time Tracking
- Session-based tracking with start/stop
- Pomodoro timer with sound notification
- Focus rating system (1-5)
- Session notes

### Task Management
- Unlimited custom tasks
- Category organization
- Color coding
- Individual Pomodoro lengths
- Min/target/stretch goals

### Week Management
- Automatic Monday-Sunday cycles
- Weekly capacity tracking (168 hours total)
- Target productive hours (configurable)
- Remaining capacity indicator
- Week progress percentage

### Analytics
- Real-time progress bars
- Weekly summaries
- Deviation percentages
- Focus score averages
- Lifetime statistics (coming soon)

## Tips

1. **Set Realistic Targets**: Start with conservative weekly targets
2. **Use Categories**: Group similar tasks for better organization
3. **Rate Focus Honestly**: Use 1-5 scale consistently for meaningful data
4. **Review Weekly**: Check summary before closing week to adjust next week
5. **Don't Carry Over**: Each week is fresh - no tasks carried automatically
6. **No Streaks**: System is data-focused, not punishment-based

## Keyboard Shortcuts

Currently no keyboard shortcuts - use mouse/trackpad.

## Data Location

All data stored locally in SQLite:
- No cloud synchronization
- No external connections
- Complete privacy
- Backup `time-os.db` file to preserve data

## Troubleshooting

### App Won't Start
- Ensure Node.js is installed
- Run `npm install` again
- Delete `node_modules` and reinstall

### Timer Not Working
- Check browser console (Ctrl+Shift+I)
- Restart application

### Database Errors
- Close all instances of the app
- Check if database file is accessible
- Backup and delete database to start fresh

### Type Errors
- Run `npm run type-check` to verify
- Ensure all dependencies installed

## Building for Production

```bash
npm run build
npm run build:electron
```

Executable will be in `build/` directory.

## Need Help?

Check:
- README.md for architecture details
- Database schema in electron/main.js
- Type definitions in src/types/index.ts
