
import React, { useState, useEffect, useMemo } from 'react';
import { Note, Notebook, AppSettings, NoteFormat, NoteHistoryEntry } from './types';
import { Sidebar } from './components/Sidebar';
import { Editor } from './components/Editor';
import { SettingsModal } from './components/SettingsModal';
import { 
  initializeData,
  saveNote, 
  deleteNote, 
  createNewNote, 
  getStoredSettings, 
  saveSettingsToStorage,
  saveNotebook,
  deleteNotebook,
  createNewNotebook,
  getNoteHistory,
  updateNoteOrder,
  updateNotebookOrder
} from './services/storage';

export const App: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile sidebar state
  const [isFocusMode, setIsFocusMode] = useState(false); // New Focus Mode state
  const [isLoaded, setIsLoaded] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(getStoredSettings());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // History State
  const [currentNoteHistory, setCurrentNoteHistory] = useState<NoteHistoryEntry[]>([]);
  
  // Key to force re-mounting editor when content is restored externally
  const [editorKey, setEditorKey] = useState(0);

  // Compute all unique tags for autocomplete
  const allTags = useMemo(() => {
    const tags = new Set<string>();
    notes.forEach(note => {
      if (note.tags) note.tags.forEach(t => tags.add(t));
    });
    return Array.from(tags).sort();
  }, [notes]);

  // Apply theme to document
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  // Load data from IndexedDB on mount
  useEffect(() => {
    const init = async () => {
      try {
        const data = await initializeData();
        setNotes(data.notes);
        setNotebooks(data.notebooks);
        
        // Select first note if available
        if (data.notes.length > 0) {
          setActiveNoteId(data.notes[0].id);
        }
      } catch (err) {
        console.error("Failed to initialize app data:", err);
      } finally {
        setIsLoaded(true);
      }
    };
    init();
  }, []);

  // Persist settings
  useEffect(() => {
    saveSettingsToStorage(settings);
  }, [settings]);

  // Load History when active note changes
  useEffect(() => {
    const fetchHistory = async () => {
      if (activeNoteId) {
        try {
          const history = await getNoteHistory(activeNoteId);
          setCurrentNoteHistory(history);
        } catch (e) {
          console.error("Failed to load history", e);
          setCurrentNoteHistory([]);
        }
      } else {
        setCurrentNoteHistory([]);
      }
    };
    fetchHistory();
  }, [activeNoteId, notes]); // Reload when notes change (which implies potential save/history update)

  // --- Actions ---

  const handleReorderNotebooks = async (newOrder: Notebook[]) => {
    setNotebooks(newOrder); // Optimistic
    await updateNotebookOrder(newOrder);
  };

  const handleReorderNotes = async (newOrder: Note[]) => {
    // newOrder contains only the reordered subset (notes of one notebook)
    // We need to merge this back into the main notes array
    setNotes(prev => {
      // Create a map of reordered notes for fast lookup
      const reorderedMap = new Map(newOrder.map(n => [n.id, n]));
      
      // Map over previous notes: if it's in the reordered set, use the new one (with updated order potentially implied by index in newOrder?)
      // Actually, the storage update function takes the array and assigns index as order.
      // We should respect the order of `newOrder` for those specific notes.
      
      // Better strategy:
      // 1. Filter out the notes that are in the reordered set from `prev`.
      // 2. Insert the reordered notes? No, that changes global order.
      // The global `notes` state is just a flat list.
      // We should update the objects in `prev` that match `newOrder` with their new state (if any changed).
      // But `updateNoteOrder` in storage assigns `order` property.
      
      // Let's trust the `newOrder` array has the correct objects.
      // We just need to replace the objects in `prev` with the ones from `newOrder`.
      
      return prev.map(n => reorderedMap.get(n.id) || n);
    });
    await updateNoteOrder(newOrder);
  };

  const handleCreateNotebook = async (name: string) => {
    const newNotebook = createNewNotebook(name);
    setNotebooks(prev => [...prev, newNotebook]);
    await saveNotebook(newNotebook);
  };

  const handleDeleteNotebook = async (id: string) => {
    // Optimistic Update
    setNotebooks(prev => prev.filter(nb => nb.id !== id));
    
    // Also remove notes in UI belonging to this notebook
    const notesToDelete = notes.filter(n => n.notebookId === id);
    setNotes(prev => prev.filter(n => n.notebookId !== id));

    if (notesToDelete.some(n => n.id === activeNoteId)) {
       setActiveNoteId(null);
    }

    // DB Update
    await deleteNotebook(id);
  };

  const handleCreateNote = async (notebookId: string, title?: string, format?: NoteFormat) => {
    // Ensure notebook exists (safety check)
    if (!notebooks.find(n => n.id === notebookId)) {
      if (notebooks.length > 0) notebookId = notebooks[0].id;
      else return; 
    }

    // Use passed format, or fallback to settings
    const finalFormat = format || settings.defaultNoteFormat;
    const newNote = createNewNote(notebookId, finalFormat, title);
    
    // Optimistic Update
    setNotes(prev => [newNote, ...prev]);
    setActiveNoteId(newNote.id);
    
    // Save to DB
    await saveNote(newNote);

    // On mobile, close sidebar after creating to go to editor
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleUpdateNote = async (updatedNote: Note) => {
    // Optimistic Update
    setNotes(prev => prev.map(n => n.id === updatedNote.id ? updatedNote : n));
    
    // Save to DB (this handles history internally in storage service)
    await saveNote(updatedNote);
  };

  const handleDeleteNote = async (id: string) => {
    // Optimistic Update
    const newNotes = notes.filter(n => n.id !== id);
    setNotes(newNotes);
    
    if (activeNoteId === id) {
      // Try to find another note in the same notebook, or just any note
      const deletedNote = notes.find(n => n.id === id);
      const siblings = newNotes.filter(n => n.notebookId === deletedNote?.notebookId);
      setActiveNoteId(siblings.length > 0 ? siblings[0].id : null);
    }

    // Delete from DB
    await deleteNote(id);
  };

  const handleRestoreHistory = async (content: string) => {
    if (!activeNoteId) return;
    
    const note = notes.find(n => n.id === activeNoteId);
    if (!note) return;

    const updatedNote = {
      ...note,
      content: content,
      updatedAt: Date.now()
    };

    await handleUpdateNote(updatedNote);
    // Force editor to re-render with new content by updating its key
    setEditorKey(prev => prev + 1);
  };

  const toggleTheme = () => {
    setSettings(prev => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light'
    }));
  };

  // Loading Screen (Data)
  if (!isLoaded) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white dark:bg-slate-950 text-slate-400">
        <div className="flex flex-col items-center gap-4">
           <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
           <span className="text-sm font-medium">Loading...</span>
        </div>
      </div>
    );
  }

  const activeNote = notes.find(n => n.id === activeNoteId);

  return (
    <div className="flex h-full w-full bg-white dark:bg-slate-950 relative">
      {!isFocusMode && (
        <Sidebar 
          notebooks={notebooks}
          notes={notes}
          activeNoteId={activeNoteId}
          onSelectNote={(id) => {
            setActiveNoteId(id);
            setIsSidebarOpen(false);
          }}
          onCreateNote={handleCreateNote}
          onDeleteNote={handleDeleteNote}
          onCreateNotebook={handleCreateNotebook}
          onDeleteNotebook={handleDeleteNotebook}
          onReorderNotebooks={handleReorderNotebooks}
          onReorderNotes={handleReorderNotes}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          isOpen={isSidebarOpen}
          onOpenSettings={() => setIsSettingsOpen(true)}
          theme={settings.theme}
          onToggleTheme={toggleTheme}
          history={currentNoteHistory}
          onRestoreHistory={handleRestoreHistory}
          currentContent={activeNote?.content || ""}
        />
      )}

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && !isFocusMode && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm md:hidden"
          style={{ zIndex: 9990 }}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {activeNote ? (
        <Editor 
          key={`${activeNote.id}-${editorKey}`}
          note={activeNote} 
          onUpdate={handleUpdateNote}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isFocusMode={isFocusMode}
          onToggleFocusMode={() => setIsFocusMode(!isFocusMode)}
          availableTags={allTags}
        />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-400 dark:text-slate-500 p-6 text-center transition-colors">
            {!isFocusMode && (
              <button 
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="absolute top-4 left-4 md:hidden text-slate-600 dark:text-slate-400"
              >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
            )}
            <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-2xl shadow-sm flex items-center justify-center mb-4 transition-colors">
                <svg className="w-8 h-8 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </div>
            <h2 className="text-lg font-medium text-slate-600 dark:text-slate-300">Select a page to view</h2>
            <p className="text-sm mt-2 max-w-xs">Select a notebook from the sidebar to create or view a page.</p>
        </div>
      )}

      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={setSettings}
      />
    </div>
  );
};
