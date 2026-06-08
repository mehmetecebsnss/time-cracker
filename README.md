# Time Cracker ⏱

A desktop time tracking application for managing your 168 hours per week.

## Features

- **Weekly time tracking** — Visualize your week across all tasks
- **Task management** — Create tasks with weekly targets, categories, and colors
- **Pomodoro support** — Set per-task pomodoro lengths
- **Session history** — Undo/redo last sessions without losing data
- **Manual session entry** — Log past sessions retroactively
- **Week closure** — Close the week with analytics and start fresh
- **Data export/import** — Backup and restore your data as JSON
- **Dark/light theme** — Persistent theme preference
- **Drag to reorder** — Arrange task bars by priority
- **Pi server sync** — Optional sync with a Raspberry Pi backend *(advanced)*

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- npm

### Install & Run

```bash
npm install
npm run dev
```

### Build for Production

```bash
# Build React app
npm run build

# Package as Windows installer
npm run build:electron
```

The installer will be at `build/Time Cracker Setup 1.0.0.exe`.

## Project Structure

```
├── electron/          # Electron main process
│   ├── main.js        # IPC handlers, app lifecycle
│   ├── database.js    # SQLite via sql.js
│   ├── preload.js     # Secure context bridge
│   └── syncService.js # Optional Pi sync
├── src/               # React frontend
│   ├── components/    # UI components
│   ├── hooks/         # Custom React hooks
│   ├── services/      # Mock API for browser dev
│   └── types/         # TypeScript types
└── assets/            # App icons
```

## Data Storage

Your data is stored locally and never sent anywhere without your explicit configuration:

- **Database:** `%APPDATA%/Time Cracker/time-cracker.db`
- **Settings:** `%APPDATA%/Time Cracker/settings.json`

## Privacy

- All data stays on your machine by default
- The optional Pi sync feature requires manual configuration with your own server
- No telemetry, no analytics, no external connections

## License

MIT
<img width="1488" height="893" alt="Screenshot 2026-06-08 133056" src="https://github.com/user-attachments/assets/ed4dcf9a-2577-4de2-a4bb-eec6d1af5761" />
<img width="1479" height="882" alt="Screenshot 2026-06-08 133039" src="https://github.com/user-attachments/assets/d2601c58-aae0-4cd4-a14d-c3aec7a147fa" />
<img width="1511" height="897" alt="Screenshot 2026-06-08 133017" src="https://github.com/user-attachments/assets/d019eaa8-946c-4304-b8fa-d322224bb06b" />
<img width="1491" height="907" alt="Screenshot 2026-06-08 132937" src="https://github.com/user-attachments/assets/a496a210-8996-47bc-a0a8-a3afde7263c4" />
<img width="1498" height="904" alt="Screenshot 2026-06-08 133030" src="https://github.com/user-attachments/assets/e2b41161-e92d-4e7f-ad04-f6b95004619c" />
<img width="1492" height="889" alt="Screenshot 2026-06-08 132913" src="https://github.com/user-attachments/assets/b1fd8e36-395d-422b-8634-a9190c23df96" />
<img width="1506" height="909" alt="Screenshot 2026-06-08 133009" src="https://github.com/user-attachments/assets/a87fa787-533e-48f8-95be-511f52c4d815" />
