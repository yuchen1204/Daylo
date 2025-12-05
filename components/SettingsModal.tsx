import React, { useState, useEffect } from 'react';
import { AppSettings, NoteFormat } from '../types';
import { X, FileText, FileType, Clock, History, Palette, Network } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
}

type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'changes';

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  // Local state for history inputs to allow validation/formatting before saving
  const [snapshotValue, setSnapshotValue] = useState<number>(2);
  const [snapshotUnit, setSnapshotUnit] = useState<TimeUnit>('minutes');

  // Load settings into local state when modal opens
  useEffect(() => {
    if (isOpen) {
      const ms = settings.historySnapshotInterval;
      if (ms === 0) {
        setSnapshotUnit('changes');
        setSnapshotValue(1); // Placeholder value
      } else if (ms % 3600000 === 0) {
        setSnapshotUnit('hours');
        setSnapshotValue(ms / 3600000);
      } else if (ms % 60000 === 0) {
        setSnapshotUnit('minutes');
        setSnapshotValue(ms / 60000);
      } else {
        setSnapshotUnit('seconds');
        setSnapshotValue(Math.floor(ms / 1000));
      }
    }
  }, [isOpen, settings.historySnapshotInterval]);

  if (!isOpen) return null;

  const handleChangeFormat = (format: NoteFormat) => {
    onSave({ ...settings, defaultNoteFormat: format });
  };

  const handleSaveSettings = () => {
    let ms = 0;
    if (snapshotUnit === 'changes') {
      ms = 0;
    } else if (snapshotUnit === 'hours') {
      ms = snapshotValue * 3600000;
    } else if (snapshotUnit === 'minutes') {
      ms = snapshotValue * 60000;
    } else {
      ms = snapshotValue * 1000;
    }

    onSave({ ...settings, historySnapshotInterval: ms });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 animate-in fade-in zoom-in-95 duration-200 transition-colors">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Settings</h2>
          <button 
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-8">
          {/* Note Format Section */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              Default Format for New Notes
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => handleChangeFormat('markdown')}
                className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 text-sm font-medium transition-all gap-2 ${
                  settings.defaultNoteFormat === 'markdown'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-500'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <FileType className="w-5 h-5" />
                <span>Markdown</span>
              </button>
              <button
                onClick={() => handleChangeFormat('txt')}
                className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 text-sm font-medium transition-all gap-2 ${
                  settings.defaultNoteFormat === 'txt'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-500'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <FileText className="w-5 h-5" />
                <span>Text</span>
              </button>
              <button
                onClick={() => handleChangeFormat('canvas')}
                className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 text-sm font-medium transition-all gap-2 ${
                  settings.defaultNoteFormat === 'canvas'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-500'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <Palette className="w-5 h-5" />
                <span>Canvas</span>
              </button>
              <button
                onClick={() => handleChangeFormat('mindmap')}
                className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 text-sm font-medium transition-all gap-2 ${
                  settings.defaultNoteFormat === 'mindmap'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-500'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <Network className="w-5 h-5" />
                <span>MindMap</span>
              </button>
            </div>
          </div>

          {/* History Snapshot Section */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
               <History className="w-4 h-4 text-indigo-500" />
               History Snapshots
            </label>
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-100 dark:border-slate-700">
               <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                 How often should the app verify and save a new version of your note?
               </p>
               <div className="flex gap-3">
                  <input 
                    type="number" 
                    min="1"
                    disabled={snapshotUnit === 'changes'}
                    value={snapshotValue}
                    onChange={(e) => setSnapshotValue(Math.max(1, parseInt(e.target.value) || 1))}
                    className={`w-24 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none transition-opacity ${snapshotUnit === 'changes' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                  <select
                    value={snapshotUnit}
                    onChange={(e) => setSnapshotUnit(e.target.value as TimeUnit)}
                    className="flex-1 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="seconds">Seconds</option>
                    <option value="minutes">Minutes</option>
                    <option value="hours">Hours</option>
                    <option value="changes">Every Change (Instant)</option>
                  </select>
               </div>
               {snapshotUnit === 'changes' && (
                 <div className="mt-2 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                   <Clock className="w-3 h-3" />
                   Warning: This creates a large number of history entries.
                 </div>
               )}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={handleSaveSettings}
            className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm font-medium hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};