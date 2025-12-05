import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Note, Notebook, NoteHistoryEntry } from '../types';
import { 
  Plus, 
  Trash2, 
  Search, 
  FileText, 
  Settings, 
  Book, 
  ChevronRight, 
  ChevronDown, 
  FolderPlus, 
  FilePlus,
  Palette,
  X,
  Moon,
  Sun,
  History,
  Pin,
  Tag,
  Network
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { HistoryCompareModal } from './HistoryCompareModal';
import { getTagColor } from '../constants';

interface SidebarProps {
  notebooks: Notebook[];
  notes: Note[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: (notebookId: string, title: string, format?: 'markdown' | 'txt' | 'canvas' | 'mindmap') => void;
  onDeleteNote: (id: string) => void;
  onCreateNotebook: (name: string) => void;
  onDeleteNotebook: (id: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  isOpen: boolean;
  onOpenSettings: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  history: NoteHistoryEntry[];
  onRestoreHistory: (content: string) => void;
  currentContent: string;
}

interface DeleteState {
  type: 'notebook' | 'note';
  id: string;
  name: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  notebooks,
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onDeleteNote,
  onCreateNotebook,
  onDeleteNotebook,
  searchTerm,
  onSearchChange,
  isOpen,
  onOpenSettings,
  theme,
  onToggleTheme,
  history,
  onRestoreHistory,
  currentContent
}) => {
  const [expandedNotebooks, setExpandedNotebooks] = useState<Set<string>>(new Set(notebooks.map(n => n.id)));
  const [isTimelineExpanded, setIsTimelineExpanded] = useState(false);
  
  // Creation States
  const [isCreatingNotebook, setIsCreatingNotebook] = useState(false);
  const [creatingNoteInNotebookId, setCreatingNoteInNotebookId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Deletion State
  const [deleteState, setDeleteState] = useState<DeleteState | null>(null);

  // History Comparison State
  const [selectedHistory, setSelectedHistory] = useState<NoteHistoryEntry | null>(null);

  // Tag Filtering State
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isTagsExpanded, setIsTagsExpanded] = useState(true);

  // Compute Unique Tags with Counts
  const tagStats = useMemo(() => {
    const counts = new Map<string, number>();
    notes.forEach(note => {
      if (note.tags) {
        note.tags.forEach(t => {
          counts.set(t, (counts.get(t) || 0) + 1);
        });
      }
    });
    
    // Sort by count (desc), then alpha (asc)
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [notes]);

  useEffect(() => {
    if ((isCreatingNotebook || creatingNoteInNotebookId) && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCreatingNotebook, creatingNoteInNotebookId]);

  const toggleNotebook = (id: string) => {
    const newExpanded = new Set(expandedNotebooks);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedNotebooks(newExpanded);
  };

  const startCreateNotebook = () => {
    setIsCreatingNotebook(true);
    setCreatingNoteInNotebookId(null);
    setInputValue("");
  };

  const startCreateNote = (notebookId: string) => {
    setCreatingNoteInNotebookId(notebookId);
    setIsCreatingNotebook(false);
    setInputValue("");
    // Ensure notebook is expanded
    const newExpanded = new Set(expandedNotebooks);
    newExpanded.add(notebookId);
    setExpandedNotebooks(newExpanded);
  };

  const createSpecialNote = (notebookId: string, format: 'canvas' | 'mindmap', e: React.MouseEvent) => {
    e.stopPropagation();
    const title = format === 'canvas' ? "Untitled Canvas" : "Untitled MindMap";
    onCreateNote(notebookId, title, format);
    // Ensure notebook is expanded
    const newExpanded = new Set(expandedNotebooks);
    newExpanded.add(notebookId);
    setExpandedNotebooks(newExpanded);
  };

  const cancelCreation = () => {
    setIsCreatingNotebook(false);
    setCreatingNoteInNotebookId(null);
    setInputValue("");
  };

  const handleInputKeyDown = (e: React.KeyboardEvent, type: 'notebook' | 'note', notebookId?: string) => {
    if (e.key === 'Enter') {
      if (!inputValue.trim()) {
        cancelCreation();
        return;
      }

      if (type === 'notebook') {
        onCreateNotebook(inputValue.trim());
      } else if (type === 'note' && notebookId) {
        // Parse extension if present
        let title = inputValue.trim();
        let format: 'markdown' | 'txt' | 'canvas' | 'mindmap' | undefined = undefined;
        
        if (title.endsWith('.md')) {
          title = title.slice(0, -3);
          format = 'markdown';
        } else if (title.endsWith('.txt')) {
          title = title.slice(0, -4);
          format = 'txt';
        } else if (title.endsWith('.canvas')) {
          title = title.slice(0, -7);
          format = 'canvas';
        } else if (title.endsWith('.mm')) {
          title = title.slice(0, -3);
          format = 'mindmap';
        }
        
        onCreateNote(notebookId, title, format);
      }
      cancelCreation();
    } else if (e.key === 'Escape') {
      cancelCreation();
    }
  };

  const requestDeleteNotebook = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteState({ type: 'notebook', id, name });
  };

  const requestDeleteNote = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteState({ type: 'note', id, name: title || 'Untitled Note' });
  };

  const handleConfirmDelete = () => {
    if (!deleteState) return;
    
    if (deleteState.type === 'notebook') {
      onDeleteNotebook(deleteState.id);
    } else {
      onDeleteNote(deleteState.id);
    }
    setDeleteState(null);
  };

  // 1. First filter by Search Term
  const searchFilteredNotes = notes.filter(note => 
    (note.title && note.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (note.content && note.content.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // 2. Then filter by Selected Tag (if any)
  const finalFilteredNotes = selectedTag 
    ? searchFilteredNotes.filter(n => n.tags && n.tags.includes(selectedTag))
    : searchFilteredNotes;

  const filteredNotes = finalFilteredNotes.sort((a, b) => b.updatedAt - a.updatedAt);

  // Group notes by notebook
  const notebookGroups = notebooks.map(nb => ({
    ...nb,
    notes: filteredNotes.filter(n => n.notebookId === nb.id)
  }));

  // Get Pinned Notes (only if not searching and not filtering by tag)
  const isSearching = searchTerm.length > 0;
  const isFilteringTags = !!selectedTag;
  
  const pinnedNotes = (!isSearching && !isFilteringTags) ? notes.filter(n => n.isPinned) : [];

  // Determine if we should show history
  const activeNote = notes.find(n => n.id === activeNoteId);
  const showHistoryPanel = activeNote && activeNote.format !== 'canvas' && activeNote.format !== 'mindmap';

  return (
    <>
      <div 
        className={`
          fixed inset-y-0 left-0 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transform transition-transform duration-300 ease-in-out flex flex-col
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:relative md:translate-x-0
        `}
        style={{ zIndex: 9999 }}
      >
        {/* Header */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center justify-between">
            <h1 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5 pl-2">
               <Book className="w-3.5 h-3.5" />
               Library
            </h1>
            <button 
               onClick={startCreateNotebook}
               className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
               title="New Notebook"
             >
               <FolderPlus className="w-4 h-4" />
             </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-3 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search notes..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
            />
          </div>
        </div>

        {/* Content Area - Flex Grow */}
        <div className="flex-1 overflow-y-auto px-2 min-h-0">
          {isSearching ? (
            /* Search Results (Flat List) */
            <div>
               <h3 className="px-2 py-2 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Search Results</h3>
               {filteredNotes.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 text-sm">No matches found.</div>
               ) : (
                  <ul className="space-y-0.5">
                    {filteredNotes.map(note => (
                      <NoteItem 
                        key={note.id} 
                        note={note} 
                        isActive={activeNoteId === note.id} 
                        onSelect={() => onSelectNote(note.id)} 
                        onRequestDelete={(e) => requestDeleteNote(note.id, note.title, e)}
                      />
                    ))}
                  </ul>
               )}
            </div>
          ) : (
            /* Notebook Tree + Pinned + Tags */
            <div className="space-y-4 py-2">
               
               {/* Pinned Section */}
               {pinnedNotes.length > 0 && (
                 <div className="mb-4">
                   <div className="flex items-center gap-2 px-2 py-1 mb-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      <Pin className="w-3 h-3" />
                      <span>Pinned</span>
                   </div>
                   <ul className="ml-0 space-y-0.5">
                      {pinnedNotes.map(note => (
                        <NoteItem 
                          key={note.id} 
                          note={note} 
                          isActive={activeNoteId === note.id} 
                          onSelect={() => onSelectNote(note.id)} 
                          onRequestDelete={(e) => requestDeleteNote(note.id, note.title, e)}
                          showPinIcon
                        />
                      ))}
                   </ul>
                   <div className="my-2 border-b border-slate-100 dark:border-slate-800 mx-2"></div>
                 </div>
               )}

               {/* Notebooks Section */}
               <div>
                  <div className="flex items-center justify-between px-2 py-1 mb-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                     <span>Notebooks</span>
                     {selectedTag && (
                       <button onClick={() => setSelectedTag(null)} className="text-[10px] text-indigo-500 hover:text-indigo-600 flex items-center gap-1">
                          <X className="w-3 h-3" /> Clear Filter
                       </button>
                     )}
                  </div>

                  {notebookGroups.map(group => (
                    <div key={group.id} className="select-none">
                        {/* Notebook Header */}
                        <div className="group flex items-center justify-between py-1 px-2 rounded-md hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors">
                          <button 
                              className="flex items-center gap-2 flex-1 text-left overflow-hidden"
                              onClick={() => toggleNotebook(group.id)}
                          >
                              {expandedNotebooks.has(group.id) ? (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{group.name}</span>
                              <span className="text-xs text-slate-400">({group.notes.length})</span>
                          </button>
                          
                          {/* Action Buttons: Visible if expanded OR if hovered */}
                          <div className={`flex items-center transition-opacity ${expandedNotebooks.has(group.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                              <button 
                                onClick={(e) => createSpecialNote(group.id, 'mindmap', e)}
                                className="p-1 hover:bg-slate-300 dark:hover:bg-slate-700 rounded text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors mr-0.5"
                                title="New MindMap"
                              >
                                <Network className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={(e) => createSpecialNote(group.id, 'canvas', e)}
                                className="p-1 hover:bg-slate-300 dark:hover:bg-slate-700 rounded text-slate-400 dark:text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 transition-colors mr-0.5"
                                title="New Canvas"
                              >
                                <Palette className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={() => startCreateNote(group.id)}
                                className="p-1 hover:bg-slate-300 dark:hover:bg-slate-700 rounded text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                                title="New Text Note"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={(e) => requestDeleteNotebook(group.id, group.name, e)}
                                className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                                title="Delete Notebook"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                          </div>
                        </div>

                        {/* Notes List */}
                        {expandedNotebooks.has(group.id) && (
                          <div className="ml-2 mt-1 border-l border-slate-200 dark:border-slate-800 pl-1">
                             {/* Create Note Input */}
                             {creatingNoteInNotebookId === group.id && (
                               <div className="pl-3 py-1.5 pr-2 mb-1">
                                  <input
                                    ref={inputRef}
                                    type="text"
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    onKeyDown={(e) => handleInputKeyDown(e, 'note', group.id)}
                                    onBlur={() => !inputValue && cancelCreation()}
                                    placeholder="Note title..."
                                    className="w-full bg-transparent text-sm text-slate-700 dark:text-slate-200 border-b border-indigo-500 focus:outline-none placeholder:text-slate-400"
                                  />
                               </div>
                             )}

                             {group.notes.length === 0 && !creatingNoteInNotebookId ? (
                               <div className="pl-4 py-2 text-xs text-slate-400 italic">Empty notebook</div>
                             ) : (
                               <ul className="space-y-0.5">
                                 {group.notes.map(note => (
                                   <NoteItem 
                                     key={note.id} 
                                     note={note} 
                                     isActive={activeNoteId === note.id} 
                                     onSelect={() => onSelectNote(note.id)} 
                                     onRequestDelete={(e) => requestDeleteNote(note.id, note.title, e)}
                                   />
                                 ))}
                               </ul>
                             )}
                          </div>
                        )}
                    </div>
                  ))}

                  {/* New Notebook Input */}
                  {isCreatingNotebook ? (
                     <div className="mt-2 px-2">
                        <input
                          ref={inputRef}
                          type="text"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          onKeyDown={(e) => handleInputKeyDown(e, 'notebook')}
                          onBlur={() => !inputValue && cancelCreation()}
                          placeholder="Notebook Name..."
                          className="w-full bg-white dark:bg-slate-800 border border-indigo-500 rounded px-2 py-1.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-none"
                        />
                     </div>
                  ) : (
                     /* Ghost button for new notebook at bottom of list */
                     <button 
                       onClick={startCreateNotebook}
                       className="w-full mt-2 flex items-center gap-2 px-3 py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50 rounded-md transition-colors border border-dashed border-slate-200 dark:border-slate-800"
                     >
                        <Plus className="w-4 h-4" />
                        New Notebook
                     </button>
                  )}
               </div>

               {/* Tags Section */}
               <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button 
                    onClick={() => setIsTagsExpanded(!isTagsExpanded)}
                    className="flex items-center justify-between w-full px-2 py-1 mb-2 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                     <div className="flex items-center gap-2">
                       <Tag className="w-3 h-3" />
                       <span>Tags</span>
                     </div>
                     {isTagsExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </button>
                  
                  {isTagsExpanded && (
                    <div className="px-2 flex flex-wrap gap-2">
                       {tagStats.length === 0 ? (
                         <div className="text-xs text-slate-400 pl-1 italic">No tags yet</div>
                       ) : (
                         tagStats.map(({ tag, count }) => (
                           <button
                             key={tag}
                             onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                             className={`text-xs px-2 py-1 rounded-full border transition-all flex items-center gap-1.5 ${
                               selectedTag === tag 
                                 ? getTagColor(tag) + ' ring-2 ring-offset-1 dark:ring-offset-slate-900 ring-indigo-500/30'
                                 : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700'
                             }`}
                           >
                              <span>#{tag}</span>
                              <span className="opacity-50 text-[10px]">({count})</span>
                           </button>
                         ))
                       )}
                    </div>
                  )}
               </div>

            </div>
          )}
        </div>

        {/* History / Timeline Panel (Bottom of sidebar) - HIDDEN FOR CANVAS/MINDMAP */}
        {showHistoryPanel && (
          <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shrink-0">
             <button 
               onClick={() => setIsTimelineExpanded(!isTimelineExpanded)}
               className="w-full px-4 py-3 flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
             >
                <div className="flex items-center gap-2">
                   <History className="w-4 h-4" />
                   <span>History & Backups</span>
                </div>
                {isTimelineExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
             </button>

             {isTimelineExpanded && (
               <div className="max-h-48 overflow-y-auto px-2 pb-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                  {history.length === 0 ? (
                    <p className="p-3 text-xs text-slate-400 text-center italic">No history available for this note.</p>
                  ) : (
                    <ul className="space-y-1 pt-2">
                      {history.map((entry) => (
                        <li key={entry.id}>
                          <button
                            onClick={() => setSelectedHistory(entry)}
                            className="w-full text-left px-3 py-2 rounded-md hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 group transition-all"
                          >
                             <div className="flex items-center justify-between mb-1">
                               <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                 {new Date(entry.timestamp).toLocaleDateString()}
                               </span>
                               <span className="text-[10px] text-slate-400 font-mono">
                                 {new Date(entry.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                               </span>
                             </div>
                             <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 opacity-80 font-mono">
                               {entry.content.startsWith('[') ? '[Drawing Data]' : (entry.content.substring(0, 50) || "(Empty)")}
                             </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
               </div>
             )}
          </div>
        )}

        {/* Footer Settings */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shrink-0">
           <div className="flex items-center gap-1">
              <button 
                onClick={onToggleTheme}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              >
                 {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </button>
              <button 
                onClick={onOpenSettings}
                className="flex-1 flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              >
                 <Settings className="w-4 h-4" />
                 <span>Settings</span>
              </button>
           </div>
        </div>
      </div>

      <ConfirmModal 
        isOpen={!!deleteState}
        onClose={() => setDeleteState(null)}
        onConfirm={handleConfirmDelete}
        title={deleteState?.type === 'notebook' ? 'Delete Notebook' : 'Delete Note'}
        message={deleteState ? (deleteState.type === 'notebook' 
          ? `Are you sure you want to delete "${deleteState.name}"? All notes inside it will also be deleted. This action cannot be undone.` 
          : `Are you sure you want to delete "${deleteState.name}"? This action cannot be undone.`) : ""}
        confirmText="Delete"
        isDangerous
      />

      <HistoryCompareModal 
        isOpen={!!selectedHistory}
        onClose={() => setSelectedHistory(null)}
        historyEntry={selectedHistory}
        currentContent={currentContent}
        onRestore={onRestoreHistory}
      />
    </>
  );
};

// --- Note Item Component ---

interface NoteItemProps {
  note: Note;
  isActive: boolean;
  onSelect: () => void;
  onRequestDelete: (e: React.MouseEvent) => void;
  showPinIcon?: boolean;
}

const NoteItem: React.FC<NoteItemProps> = ({ note, isActive, onSelect, onRequestDelete, showPinIcon }) => {
  // Determine Icon
  let Icon = FileText;
  if (note.format === 'txt') Icon = FilePlus;
  if (note.format === 'canvas') Icon = Palette;
  if (note.format === 'mindmap') Icon = Network;

  return (
    <li>
      <button 
        onClick={onSelect}
        className={`group w-full text-left px-3 py-2 rounded-md flex items-start gap-2.5 transition-all relative ${
          isActive 
            ? 'bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700' 
            : 'hover:bg-slate-200/50 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700'
        }`}
      >
        <div className={`mt-0.5 shrink-0 ${isActive ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-400'}`}>
           <Icon className="w-4 h-4" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-0.5">
             <span className={`text-sm font-medium truncate pr-6 ${isActive ? 'text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}>
               {note.title || 'Untitled'}
             </span>
             {showPinIcon && <Pin className="w-3 h-3 text-amber-500 rotate-45 shrink-0" />}
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400 shrink-0">
               {new Date(note.updatedAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
            </span>
            {note.tags && note.tags.length > 0 && (
              <div className="flex gap-1 overflow-hidden">
                {note.tags.slice(0, 2).map(tag => (
                   <span key={tag} className={`inline-block w-1.5 h-1.5 rounded-full ${getTagColor(tag).split(' ')[0]}`}></span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Delete Button (Visible on Hover or Active) */}
        <div 
          role="button"
          onClick={onRequestDelete}
          className={`absolute right-2 top-2 p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-all ${
             isActive ? 'opacity-0 group-hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          title="Delete Note"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </div>
      </button>
    </li>
  );
};