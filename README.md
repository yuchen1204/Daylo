# Daylo

Daylo is a **local-first, Progressive Web App (PWA)** for note-taking, drawing, and mind-mapping. It combines the speed of local storage with the convenience of cloud synchronization via Firebase.

## ✨ Features

- **Multi-Format Support**:
  - 📝 **Markdown**: Rich text editing with GFM support.
  - 🎨 **Canvas**: Freehand drawing and sketching.
  - 🧠 **MindMap**: Visual brainstorming and organizing ideas.
- **Local-First Architecture**: fast, offline-capable, using IndexedDB.
- **Cloud Sync**: Real-time synchronization across devices using Firebase.
- **Organization**: Nested notebooks, drag-and-drop reordering, and tagging system.
- **Version History**: Track changes and restore previous versions of your notes.
- **PWA**: Installable on desktop and mobile devices.
- **Theme**: Light and Dark mode support.

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6
- **Styling**: Tailwind CSS, Lucide React (Icons)
- **Routing**: React Router DOM v7
- **State/Storage**: IndexedDB (Local), Firebase (Cloud)
- **Deployment**: Vercel

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or pnpm

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/daylo.git
   cd daylo
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Firebase:
   - Create a Firebase project.
   - Enable Authentication (Google Provider) and Realtime Database.
   - Create a `.env` file (or hardcode in `services/firebase.ts` if for personal use) with your config.

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Build for production:
   ```bash
   npm run build
   ```

## 📱 PWA Support

This application is built as a PWA. You can install it on:
- **Chrome/Edge**: Click the install icon in the address bar.
- **iOS**: Share -> Add to Home Screen.
- **Android**: Add to Home Screen via Chrome menu.

## 📄 License

MIT
