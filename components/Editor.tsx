import React, { useState, useEffect, useRef, useLayoutEffect, useMemo } from 'react';
import { Note } from '../types';
import { 
  Download, 
  Eye, EyeOff, Star, AlignLeft, Columns, Tag, X, Maximize, Minimize, Network,
  File, Image, FileJson, Upload, Share2, Copy, Lock
} from 'lucide-react';
import { downloadNote } from '../services/storage';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { SlashMenu, SLASH_COMMANDS, SlashCommand } from './SlashMenu';
import { getTagColor } from '../constants';
import { CanvasEditor, CanvasEditorRef } from './CanvasEditor';
import { MindMapEditor } from './MindMapEditor';

import { auth, User } from '../services/firebase';

interface EditorProps {
  note: Note;
  onUpdate: (updatedNote: Note) => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
  availableTags?: string[];
  onNavigateToNote?: (title: string) => void;
  user?: User | null;
}

export const Editor: React.FC<EditorProps> = ({ 
  note, 
  onUpdate, 
  isSidebarOpen, 
  onToggleSidebar,
  isFocusMode,
  onToggleFocusMode,
  availableTags = [],
  onNavigateToNote,
  user
}) => {
  const [title, setTitle] = useState(note.title);
  // ... (rest of state)

  // ... (other effects)

  const getShareUrl = () => {
    return `${window.location.origin}/share/${note.id}`;
  };

  const handleShareToggle = () => {
    if (!user) {
      alert("Please sign in to share notes.");
      return;
    }
    const newStatus = !note.isShared;
    onUpdate({
      ...note,
      isShared: newStatus,
      updatedAt: Date.now()
    });
    if (newStatus) {
      navigator.clipboard.writeText(getShareUrl());
      setShowCopyFeedback(true);
      setTimeout(() => setShowCopyFeedback(false), 2000);
    }
  };

  // ... (rest of functions)

  return (
    <div className="flex-1 flex flex-col h-full relative bg-white dark:bg-slate-950 transition-colors">
      {/* Top Bar */}
      <div className={`h-16 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-6 bg-white dark:bg-slate-950 sticky top-0 z-20 transition-all ${isFocusMode ? 'shadow-sm opacity-80 hover:opacity-100' : ''}`}>
         {/* ... (left side) */}
         <div className="flex items-center gap-4">
             {/* ... */}
         </div>
         <div className="flex items-center gap-3">
             
             {/* Share Button */}
             <div className="relative">
                <button 
                  onClick={() => {
                    if (!user) {
                      alert("Please sign in to share notes.");
                      return;
                    }
                    note.isShared ? setIsShareMenuOpen(!isShareMenuOpen) : handleShareToggle();
                  }}
                  className={`p-2 rounded-md transition-all ${
                    !user 
                      ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' 
                      : note.isShared 
                        ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:text-indigo-400' 
                        : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  title={!user ? "Sign in to Share" : "Share Note"}
                >
                  <Share2 className={`w-4 h-4 ${note.isShared ? "fill-current" : ""}`} />
                </button>
                
                {/* Share Menu */}
                {/* ... */}
             </div>

             {/* ... (rest of buttons) */}
         </div>
      </div>
      {/* ... */}
    </div>
  );
};

      {/* Editor Area */}
      {isVisualEditor ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-none px-6 py-4 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800">
            {/* Visual Header (Title + Tags) */}
             <div className="max-w-4xl mx-auto">
               <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`${isCanvas ? 'Canvas' : 'MindMap'} Title`}
                  className="w-full text-2xl font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 border-none outline-none bg-transparent transition-colors mb-2"
                />
               
               {/* Minimal Tags */}
               <div className="flex flex-wrap items-center gap-2">
                  {tags.map(tag => (
                    <span key={tag} className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full border ${getTagColor(tag)} group`}>
                      #{tag}
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeTag(tag); }}
                        className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  
                   <div className="relative">
                     <input 
                       type="text"
                       value={tagInput}
                       onChange={handleTagInputChange}
                       onKeyDown={handleTagInputKeyDown}
                       onFocus={() => setShowTagSuggestions(true)}
                       onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                       placeholder={tags.length === 0 ? "Add tag..." : ""}
                       className="bg-transparent text-sm text-slate-600 dark:text-slate-300 placeholder:text-slate-400 outline-none min-w-[60px]"
                     />
                      {showTagSuggestions && tagSuggestions.length > 0 && (
                        <div className="absolute top-full left-0 mt-1 w-48 bg-white dark:bg-slate-900 rounded-md shadow-lg border border-slate-200 dark:border-slate-800 z-50 overflow-hidden">
                           {tagSuggestions.map((suggestion, idx) => (
                             <button
                               key={suggestion}
                               onClick={() => addTag(suggestion)}
                               className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between ${
                                 idx === selectedTagIndex 
                                   ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' 
                                   : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                               }`}
                             >
                                <span>#{suggestion}</span>
                                {idx === selectedTagIndex && <span className="text-[10px] text-indigo-400">Enter</span>}
                             </button>
                           ))}
                        </div>
                      )}
                   </div>
               </div>
             </div>
          </div>
          <div className="flex-1 bg-slate-100 dark:bg-slate-900 relative">
             {isCanvas ? (
               <CanvasEditor ref={canvasRef} content={content} onChange={setContent} theme={theme} />
             ) : (
               <MindMapEditor content={content} onChange={setContent} theme={theme} />
             )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto relative" onClick={() => textareaRef.current?.focus()}>
          <div className={`mx-auto py-10 px-8 min-h-full pb-20 ${isSplitView ? 'max-w-full' : 'max-w-3xl'}`}>

             <div 
               className="max-w-3xl mx-auto mb-6"
               onClick={(e) => e.stopPropagation()}
             >
               {/* Title Input */}
               <input
                 type="text"
                 value={title}
                 onChange={(e) => setTitle(e.target.value)}
                 placeholder="Note Title"
                 className="w-full text-4xl font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 border-none outline-none bg-transparent transition-colors"
               />
               
               {/* Tags Input */}
               <div className="relative flex flex-wrap items-center gap-2 mt-3">
                  <Tag className="w-4 h-4 text-slate-400" />
                  {tags.map(tag => (
                    <span key={tag} className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full border ${getTagColor(tag)} group`}>
                      #{tag}
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeTag(tag); }}
                        className="hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  
                  <div className="relative">
                    <input 
                      type="text"
                      value={tagInput}
                      onChange={handleTagInputChange}
                      onKeyDown={handleTagInputKeyDown}
                      onFocus={() => setShowTagSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                      placeholder={tags.length === 0 ? "Add tag..." : ""}
                      className="bg-transparent text-sm text-slate-600 dark:text-slate-300 placeholder:text-slate-400 outline-none min-w-[60px]"
                      autoComplete="off"
                    />
                    
                    {/* Tag Suggestions Dropdown */}
                    {showTagSuggestions && tagSuggestions.length > 0 && (
                      <div className="absolute top-full left-0 mt-1 w-48 bg-white dark:bg-slate-900 rounded-md shadow-lg border border-slate-200 dark:border-slate-800 z-50 overflow-hidden">
                         {tagSuggestions.map((suggestion, idx) => (
                           <button
                             key={suggestion}
                             onClick={() => addTag(suggestion)}
                             className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between ${
                               idx === selectedTagIndex 
                                 ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' 
                                 : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                             }`}
                           >
                              <span>#{suggestion}</span>
                              {idx === selectedTagIndex && <span className="text-[10px] text-indigo-400">Enter</span>}
                           </button>
                         ))}
                      </div>
                    )}
                  </div>
               </div>
             </div>
             
             {isSplitView && isMarkdown ? (
               <div className="grid grid-cols-2 gap-8 h-full">
                 <div className="relative border-r border-slate-100 dark:border-slate-800 pr-4">
                   <textarea
                     ref={textareaRef}
                     value={content}
                     onChange={handleChange}
                     onKeyDown={handleKeyDown}
                     placeholder="Start writing..."
                     className="w-full min-h-[50vh] overflow-hidden resize-none text-lg text-slate-600 dark:text-slate-300 leading-relaxed placeholder:text-slate-300 dark:placeholder:text-slate-600 border-none outline-none bg-transparent font-mono transition-colors"
                     spellCheck={false}
                   />
                   <SlashMenu isOpen={slashMenu.isOpen} position={{ top: slashMenu.top, left: slashMenu.left }} filter={slashMenu.filter} selectedIndex={slashMenu.selectedIndex} onSelect={applySlashCommand} onClose={() => setSlashMenu(prev => ({ ...prev, isOpen: false }))} />
                 </div>
                 <div className="markdown-preview text-lg leading-relaxed text-slate-700 dark:text-slate-300 h-full overflow-y-auto">
                   {content ? <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{processedContent}</ReactMarkdown> : <span className="text-slate-300 dark:text-slate-600 italic">Preview...</span>}
                 </div>
               </div>
             ) : isPreview && isMarkdown ? (
               <div className="max-w-3xl mx-auto markdown-preview text-lg leading-relaxed text-slate-700 dark:text-slate-300 min-h-[50vh]">
                 {content ? <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{processedContent}</ReactMarkdown> : <span className="text-slate-300 dark:text-slate-600 italic">No content to preview</span>}
               </div>
             ) : (
               <div className="relative max-w-3xl mx-auto">
                 <textarea
                   ref={textareaRef}
                   value={content}
                   onChange={handleChange}
                   onKeyDown={handleKeyDown}
                   placeholder={isMarkdown ? "Start writing or type '/' for commands..." : "Start writing..."}
                   className="w-full min-h-[50vh] overflow-hidden resize-none text-lg text-slate-600 dark:text-slate-300 leading-relaxed placeholder:text-slate-300 dark:placeholder:text-slate-600 border-none outline-none bg-transparent font-mono transition-colors"
                   spellCheck={false}
                 />
                 <SlashMenu isOpen={slashMenu.isOpen} position={{ top: slashMenu.top, left: slashMenu.left }} filter={slashMenu.filter} selectedIndex={slashMenu.selectedIndex} onSelect={applySlashCommand} onClose={() => setSlashMenu(prev => ({ ...prev, isOpen: false }))} />
               </div>
             )}
             
          </div>
        </div>
      )}

      {/* Status Bar */}
      <div className="h-8 bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end px-4 gap-4 text-[10px] text-slate-400 dark:text-slate-500 font-mono select-none">
          {!isVisualEditor && (
            <>
              <div className="flex items-center gap-1.5"><AlignLeft className="w-3 h-3" /><span>{stats.wordCount} words</span></div>
              <div className="w-px h-3 bg-slate-200 dark:bg-slate-800"></div>
              <div><span>{stats.charCount} chars</span></div>
              <div className="w-px h-3 bg-slate-200 dark:bg-slate-800"></div>
              <div><span>{stats.readingTime} min read</span></div>
            </>
          )}
          {isCanvas && (
             <div className="flex items-center gap-1.5">
               <span>Canvas Mode</span>
             </div>
          )}
          {isMindMap && (
             <div className="flex items-center gap-1.5">
               <span>MindMap Mode</span>
             </div>
          )}
      </div>
    </div>
  );
};
