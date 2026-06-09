# Teleprompter Desktop

Desktop teleprompter app built with Electron, React, TypeScript, and Vite.

## Current MVP

- Two-tab layout with Transcript and Teleprompter views
- Script editor for pasted or typed copy
- Sentence splitting based on punctuation
- Parsed line preview with clickable cue selection
- In-app teleprompter tab with dark presentation view
- Manual next and previous controls
- Auto-advance playback
- Font size and mirror mode controls

## Development

```bash
npm install
npm run dev
```

The app opens on the Transcript tab. Switch to the Teleprompter tab when you're ready to present.

## Build

```bash
npm run build
```

To package the app:

```bash
npm run dist
```

## Keyboard shortcuts in teleprompter tab

- `Space`: play or pause auto-advance
- `Left` / `Up`: previous line
- `Right` / `Down`: next line
- `+`: increase font size
- `-`: decrease font size
