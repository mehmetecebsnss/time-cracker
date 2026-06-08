# PersonalOS Server

Raspberry Pi backend server for PersonalOS with Telegram bot integration.

## Features

- REST API for task, session, and week management
- Telegram bot for remote time tracking
- Automatic sync with Electron desktop app
- Offline-first SQLite database
- Tailscale VPN integration for secure access

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/your-org/personalos-server/main/install.sh | bash
```

## Manual Installation

1. Clone the repository:
```bash
git clone https://github.com/your-org/personalos-server.git
cd personalos-server
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment:
```bash
cp .env.example .env
nano .env  # Edit with your bot token and settings
```

4. Create data and log directories:
```bash
mkdir -p data logs
```

5. Start the server:
```bash
npm start
```

## systemd Service Setup

```bash
sudo cp personalos-server.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable personalos-server
sudo systemctl start personalos-server
```

Check status:
```bash
sudo systemctl status personalos-server
sudo journalctl -u personalos-server -f
```

## API Endpoints

### Health
- `GET /health` - Server health check (no auth required)

### Tasks
- `GET /tasks` - List all active tasks
- `POST /tasks` - Create new task
- `PUT /tasks/:id` - Update task
- `DELETE /tasks/:id` - Soft delete task

### Weeks
- `GET /weeks/current` - Get or create current week
- `GET /weeks` - List all weeks
- `POST /weeks/:id/close` - Close week

### Sessions
- `GET /sessions` - List sessions (query: week_id)
- `POST /sessions/start` - Start new session
- `POST /sessions/stop` - Stop active session

### Sync
- `POST /sync/push` - Push changes from Electron
- `GET /sync/pull?since=<timestamp>` - Pull changes to Electron

## Telegram Bot Commands

- `/start` - List active tasks with inline keyboard
- `/stop` - Stop active session
- `/status` - Show current session status
- `/tasks` - Show weekly progress for all tasks
- `/help` - Show available commands

## Configuration

See `.env.example` for all available configuration options.

## Security

- Bearer token authentication for API requests
- Telegram user ID whitelist
- Tailscale VPN for network security
- No secrets logged to files

## License

MIT
