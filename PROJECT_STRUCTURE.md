# Project Structure

## Directory Overview

```
time-operating-system/
├── electron/               # Electron main process
│   ├── main.js            # Main process (DB, IPC handlers)
│   └── preload.js         # Preload script (IPC bridge)
│
├── src/                   # React frontend
│   ├── components/        # UI components
│   │   ├── SessionTimer.tsx
│   │   ├── TaskBar.tsx
│   │   ├── TaskManager.tsx
│   │   ├── WeekClosureModal.tsx
│   │   └── WeekHeader.tsx
│   │
│   ├── hooks/            # Custom React hooks
│   │   ├── useSession.ts  # Session management
│   │   ├── useTasks.ts    # Task CRUD operations
│   │   └── useWeek.ts     # Week lifecycle
│   │
│   ├── services/         # Business logic
│   │   └── timeEngine.ts  # Time calculations
│   │
│   ├── types/            # TypeScript definitions
│   │   └── index.ts
│   │
│   ├── App.tsx           # Main app component
│   ├── main.tsx          # React entry point
│   ├── index.css         # Global styles
│   └── vite-env.d.ts     # Vite type definitions
│
├── index.html            # HTML entry point
├── package.json          # Dependencies & scripts
├── tsconfig.json         # TypeScript config
├── vite.config.ts        # Vite config
├── tailwind.config.js    # TailwindCSS config
├── postcss.config.js     # PostCSS config
├── README.md             # Full documentation
├── QUICKSTART.md         # Quick start guide
└── PROJECT_STRUCTURE.md  # This file
```

## Component Architecture

### Layer 1: Electron Main Process (`electron/main.js`)

**Responsibilities:**
- SQLite database initialization
- IPC handler registration
- Window management
- Database operations

**Key Functions:**
- `createDatabase()` - Initialize SQLite with schema
- `createWindow()` - Create Electron window
- IPC Handlers:
  - `tasks:*` - Task CRUD
  - `weeks:*` - Week management
  - `sessions:*` - Session tracking
  - `analytics:*` - Data aggregation

### Layer 2: IPC Bridge (`electron/preload.js`)

**Responsibilities:**
- Expose safe IPC methods to renderer
- Type-safe API surface
- Context isolation

**Exposed API:**
```typescript
window.electronAPI = {
  tasks: { getAll, create, update, delete },
  weeks: { getCurrent, close, getAll },
  sessions: { start, stop, getByWeek, getByTask },
  analytics: { lifetime, weekly }
}
```

### Layer 3: React Application (`src/`)

#### A. Main App (`App.tsx`)
- Orchestrates all components
- Manages global state
- Handles week lifecycle
- Coordinates session tracking

#### B. Components

**SessionTimer.tsx**
- Floating timer widget
- Pomodoro countdown
- Pause/Resume/Stop controls
- Focus rating modal
- Session notes

**TaskBar.tsx**
- Vertical progress bar visualization
- Min/target/stretch markers
- Task activation button
- Real-time progress updates

**TaskManager.tsx**
- Task creation modal
- Form validation
- Color picker
- Target configuration

**WeekHeader.tsx**
- Week info display
- Progress indicators
- Remaining capacity
- Close week button

**WeekClosureModal.tsx**
- Weekly summary display
- Task-by-task breakdown
- Deviation calculations
- Confirmation flow

#### C. Custom Hooks

**useTasks.ts**
- Task data fetching
- CRUD operations
- Local state management
- Refresh mechanism

**useWeek.ts**
- Current week tracking
- Week closure logic
- Auto-refresh on updates

**useSession.ts**
- Active session state
- Timer management
- Start/Stop/Pause logic
- Audio notifications

#### D. Services

**timeEngine.ts**
- Pure utility functions
- Time calculations
- Week boundary logic
- Format conversions
- Deviation math

#### E. Types

**index.ts**
- TypeScript interfaces
- Type definitions
- ElectronAPI declarations
- Global type extensions

## Data Flow

### Creating a Task
```
User → TaskManager
     → useTasks.createTask()
     → window.electronAPI.tasks.create()
     → IPC: 'tasks:create'
     → electron/main.js handler
     → SQLite INSERT
     → Response
     → UI refresh
```

### Starting a Session
```
User clicks Task
     → App.handleStartSession()
     → useSession.startSession()
     → window.electronAPI.sessions.start()
     → IPC: 'sessions:start'
     → SQLite INSERT
     → Timer starts
     → UI updates
```

### Completing a Session
```
Timer ends OR User stops
     → SessionTimer.handleStop()
     → Focus rating modal
     → useSession.stopSession()
     → window.electronAPI.sessions.stop()
     → IPC: 'sessions:stop'
     → Calculate duration
     → SQLite UPDATE (session + week)
     → UI refresh
```

### Closing a Week
```
User clicks "Close Week"
     → App.handleCloseWeek()
     → Load analytics
     → Show WeekClosureModal
     → User confirms
     → useWeek.closeWeek()
     → window.electronAPI.weeks.close()
     → IPC: 'weeks:close'
     → For each task:
         Calculate actual vs target
         Calculate deviation
         Calculate avg focus
         INSERT WeeklyTaskSummary
     → New week auto-created
     → UI resets
```

## Database Schema

### Tasks Table
```sql
id                          TEXT PRIMARY KEY
name                        TEXT NOT NULL
category                    TEXT NOT NULL
weekly_target_minutes       INTEGER NOT NULL
min_required_minutes        INTEGER NOT NULL
stretch_target_minutes      INTEGER
color                       TEXT NOT NULL
pomodoro_length_minutes     INTEGER DEFAULT 25
is_active                   INTEGER DEFAULT 1
created_at                  TEXT DEFAULT CURRENT_TIMESTAMP
```

### Weeks Table
```sql
id                          TEXT PRIMARY KEY
start_date                  TEXT NOT NULL (Monday 00:00:00)
end_date                    TEXT NOT NULL (Sunday 23:59:59)
total_productive_minutes    INTEGER DEFAULT 0
created_at                  TEXT DEFAULT CURRENT_TIMESTAMP
```

### Sessions Table
```sql
id                  TEXT PRIMARY KEY
task_id             TEXT NOT NULL (FK → Tasks)
start_time          TEXT NOT NULL
end_time            TEXT
duration_minutes    INTEGER
focus_rating        INTEGER (1-5)
notes               TEXT
week_id             TEXT NOT NULL (FK → Weeks)
```

### WeeklyTaskSummary Table
```sql
id                      TEXT PRIMARY KEY
week_id                 TEXT NOT NULL (FK → Weeks)
task_id                 TEXT NOT NULL (FK → Tasks)
target_minutes          INTEGER NOT NULL
actual_minutes          INTEGER NOT NULL
deviation_percentage    REAL NOT NULL
avg_focus_score         REAL
```

## State Management

### Global State (App.tsx)
- `tasks` - All active tasks
- `currentWeek` - Current week data
- `activeSession` - Currently running session
- `taskMinutes` - Accumulated minutes per task
- `targetProductiveHours` - User setting

### Local Component State
- Form inputs (TaskManager)
- Modal visibility (WeekClosureModal, SessionTimer)
- UI interactions (buttons, dropdowns)

### Derived State
- Progress percentages (calculated)
- Remaining capacity (calculated)
- Deviation percentages (calculated)
- Status colors (computed from thresholds)

## Styling Architecture

### TailwindCSS Utilities
- Dark theme colors defined in `tailwind.config.js`
- Utility-first approach
- Responsive design ready

### Custom CSS
- Scrollbar styling in `index.css`
- Global resets
- Font smoothing

### Color Palette
```css
dark-bg:      #0a0a0a  (Main background)
dark-surface: #1a1a1a  (Cards, modals)
dark-border:  #2a2a2a  (Borders)
dark-text:    #e0e0e0  (Primary text)
dark-muted:   #888888  (Secondary text)
```

## Build & Development

### Development
```bash
npm run dev
# Starts Vite (port 5173) + Electron with hot reload
```

### Type Checking
```bash
npm run type-check
# Validates TypeScript without emitting
```

### Production Build
```bash
npm run build          # Build React app
npm run build:electron # Package Electron app
```

### Output
- React build → `dist/`
- Electron build → `build/`

## Extension Points

### Adding New Task Properties
1. Update `Tasks` table schema in `electron/main.js`
2. Add field to `Task` interface in `src/types/index.ts`
3. Update `TaskManager.tsx` form
4. Update IPC handlers

### Adding Analytics Views
1. Create analytics IPC handler in `electron/main.js`
2. Add method to `ElectronAPI` type
3. Expose in `electron/preload.js`
4. Create React component
5. Add to App.tsx

### Custom Pomodoro Modes
1. Add mode enum to `Task` type
2. Update timer logic in `useSession.ts`
3. Add UI controls in `SessionTimer.tsx`

## Security Considerations

- **Context Isolation**: Enabled (preload script only)
- **Node Integration**: Disabled in renderer
- **Remote Module**: Not used
- **Local Data**: SQLite file in user data directory
- **No Network**: No external API calls
- **SQL Injection**: Parameterized queries only

## Performance Optimizations

- React.memo candidates: TaskBar, WeekHeader
- Debounce: Session minute calculations
- Index: Database indexes on foreign keys
- Lazy loading: Analytics views (future)

## Future Enhancements

See README.md for roadmap and planned features.
