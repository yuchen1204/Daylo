# Project Context: Daylo (Markdown Notes)

## Project Overview
Daylo is a local-first, React-based note-taking application designed for managing notes in various formats including Markdown, Plain Text, Canvas, and MindMap. It features a notebook organization system, history/version control, and AI integration via Google Gemini.

### Key Technologies
*   **Frontend:** React 19, TypeScript
*   **Build Tool:** Vite
*   **Styling:** Tailwind CSS
*   **State Management:** React Context / Local State (Centralized in `App.tsx`)
*   **Storage:** IndexedDB (via `services/storage.ts`)
*   **AI:** Google Gemini API (`services/gemini.ts`)

## Architecture & Core Components
*   **Entry Point:** `index.tsx` mounts `App.tsx`.
*   **Main Logic:** `App.tsx` handles global state (notes, notebooks, settings, theme) and routing (sidebar vs editor).
*   **Data Models (`types.ts`):**
    *   `Note`: Core entity with content, tags, and format (`markdown`, `txt`, `canvas`, `mindmap`).
    *   `Notebook`: Grouping entity for notes.
    *   `AppSettings`: User preferences (theme, default format).
*   **Services:**
    *   `services/storage.ts`: Abstraction layer for IndexedDB operations.
    *   `services/gemini.ts`: Interface for Gemini AI interactions.

## Building and Running

### Prerequisites
*   Node.js
*   Google Gemini API Key

### Setup
1.  **Install Dependencies:**
    ```bash
    npm install
    ```
2.  **Environment Configuration:**
    Create a `.env.local` file in the root directory:
    ```env
    GEMINI_API_KEY=your_api_key_here
    ```

### Development Commands
*   **Start Development Server:**
    ```bash
    npm run dev
    ```
*   **Build for Production:**
    ```bash
    npm run build
    ```
*   **Preview Production Build:**
    ```bash
    npm run preview
    ```

## Development Conventions
*   **Language:** TypeScript is strictly used. All interfaces and types should be defined in `types.ts` or colocated if component-specific.
*   **Styling:** Use Tailwind CSS utility classes for styling components. Support both Light and Dark modes (`dark:` modifiers).
*   **Components:** Use Functional Components with Hooks.
*   **State:** `App.tsx` serves as the source of truth for application data. Child components receive data and callbacks via props.
*   **Icons:** `lucide-react` is used for UI icons.
*   **Markdown:** `react-markdown` and `remark-gfm` are used for rendering Markdown content.
