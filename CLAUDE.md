# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Run

- **Dev Server**: `npm run dev` (Runs Vite)
- **Build**: `npm run build`
- **Preview**: `npm run preview`
- **Install Dependencies**: `npm install`

## Architecture

This is a local-first React PWA with Firebase sync for Markdown note-taking.

### Core Structure
- **Entry Point**: `App.tsx` handles global state, routing, and data synchronization logic (Firebase + Local Storage).
- **Routing**: `react-router-dom` v7 used in `App.tsx` (`/` for main app, `/share/:noteId` for public view).
- **State Management**:
  - React `useState`/`useEffect` for local UI state.
  - `services/storage.ts` for local persistence (IndexedDB/LocalStorage).
  - `services/sync.ts` & `services/firebase.ts` for cloud synchronization.

### Key Components (`src/components/`)
- `Sidebar.tsx`: Navigation, notebook/note management, and drag-and-drop organization.
- `Editor.tsx`: The main editing interface, likely switching between text/canvas/mindmap modes.
- `SlashMenu.tsx`: Handling slash commands within the editor.
- `SettingsModal.tsx`: User preferences (theme, etc.).

### Data Layer (`src/services/`)
- `storage.ts`: Local CRUD operations.
- `sync.ts`: Logic to sync local changes with Firebase.
- `firebase.ts`: Firebase configuration and auth services.

## Tech Stack
- **Framework**: React 19, Vite 6, TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Drag & Drop**: @dnd-kit
- **Backend**: Firebase (Auth, Realtime Database)

