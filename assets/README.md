# Assets Folder

## Icon Files

For production build, you need to add icon files:

### Windows
- `icon.ico` (256x256 or larger)

### macOS
- `icon.icns`

### Linux
- `icon.png` (512x512)

## How to Create Icons

1. **Create a PNG image** (512x512 recommended)
   - Simple clock or timer icon
   - PersonalOS logo
   - Use any design tool

2. **Convert to required formats:**

### Online Tools:
- https://www.icoconverter.com/ (PNG to ICO)
- https://cloudconvert.com/png-to-icns (PNG to ICNS)

### Or use placeholder:
For now, electron-builder will use default Electron icon if these files are missing.

## Current Status

⚠️ **No custom icon yet** - Using default Electron icon

To add your own icon:
1. Create/download a 512x512 PNG icon
2. Convert to .ico (Windows) and .icns (macOS)
3. Place files in this assets folder
4. Rebuild: `npm run build:electron`
