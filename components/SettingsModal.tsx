import React, { useState, useEffect } from 'react';
import { AppSettings, NoteFormat } from '../types';
import { X, FileText, FileType, Clock, History, Palette, Network, Settings, Type, Grid, GitGraph, Download } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  installPrompt?: any;
  onInstallPWA?: () => void;
}

type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'changes';
type SettingsTab = 'general' | 'markdown' | 'canvas' | 'mindmap';

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave, installPrompt, onInstallPWA }) => {
  // Local state for history inputs to allow validation/formatting before saving
  const [snapshotValue, setSnapshotValue] = useState<number>(2);
  const [snapshotUnit, setSnapshotUnit] = useState<TimeUnit>('minutes');
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);

  // Load settings into local state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLocalSettings(settings);
      const ms = settings.historySnapshotInterval;
      if (ms === 0) {
        setSnapshotUnit('changes');
        setSnapshotValue(1); 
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
  }, [isOpen, settings]);

  if (!isOpen) return null;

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

    onSave({ ...localSettings, historySnapshotInterval: ms });
    onClose();
  };

  const updateLocal = (key: keyof AppSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const updateNested = (section: 'markdown' | 'canvas' | 'mindmap', key: string, value: any) => {
    setLocalSettings(prev => ({
      ...prev,
      [section]: { ...prev[section], [key]: value }
    }));
  };

  const renderSidebar = () => (
    <div className="w-40 md:w-48 border-r border-slate-100 dark:border-slate-800 p-2 flex flex-col gap-1">
      <button 
        onClick={() => setActiveTab('general')}
        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'general' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
      >
        <Settings className="w-4 h-4" /> General
      </button>
      <button 
        onClick={() => setActiveTab('markdown')}
        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'markdown' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
      >
        <Type className="w-4 h-4" /> Markdown
      </button>
      <button 
        onClick={() => setActiveTab('canvas')}
        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'canvas' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
      >
        <Grid className="w-4 h-4" /> Canvas
      </button>
      <button 
        onClick={() => setActiveTab('mindmap')}
        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'mindmap' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
      >
        <GitGraph className="w-4 h-4" /> MindMap
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl h-[80vh] max-h-[600px] rounded-xl shadow-2xl border border-slate-100 dark:border-slate-800 flex flex-col animate-in fade-in zoom-in-95 duration-200 transition-colors overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Settings</h2>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          {renderSidebar()}

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {/* General Tab */}
            {activeTab === 'general' && (
              <div className="space-y-8">
                {/* PWA Install Button */}
                {installPrompt && onInstallPWA && (
                  <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 p-4 rounded-lg flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-indigo-900 dark:text-indigo-300 flex items-center gap-2">
                        <Download className="w-4 h-4" /> Install App
                      </h4>
                      <p className="text-xs text-indigo-700 dark:text-indigo-400 mt-1">
                        Install Daylo on your device for offline access.
                      </p>
                    </div>
                    <button 
                      onClick={onInstallPWA}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded shadow-sm transition-colors"
                    >
                      Install
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Default Format</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {(['markdown', 'txt', 'canvas', 'mindmap'] as NoteFormat[]).map(fmt => (
                      <button
                        key={fmt}
                        onClick={() => updateLocal('defaultNoteFormat', fmt)}
                        className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 text-sm font-medium transition-all gap-2 capitalize ${
                          localSettings.defaultNoteFormat === fmt
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-500'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        {fmt === 'markdown' && <FileType className="w-5 h-5" />}
                        {fmt === 'txt' && <FileText className="w-5 h-5" />}
                        {fmt === 'canvas' && <Palette className="w-5 h-5" />}
                        {fmt === 'mindmap' && <Network className="w-5 h-5" />}
                        <span>{fmt}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                     <History className="w-4 h-4 text-indigo-500" /> History Snapshots
                  </label>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-100 dark:border-slate-700">
                     <div className="flex flex-col sm:flex-row gap-3">
                        <input 
                          type="number" min="1" disabled={snapshotUnit === 'changes'}
                          value={snapshotValue} onChange={(e) => setSnapshotValue(Math.max(1, parseInt(e.target.value) || 1))}
                          className={`w-full sm:w-24 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none ${snapshotUnit === 'changes' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        />
                        <select
                          value={snapshotUnit} onChange={(e) => setSnapshotUnit(e.target.value as TimeUnit)}
                          className="w-full sm:flex-1 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                          <option value="seconds">Seconds</option>
                          <option value="minutes">Minutes</option>
                          <option value="hours">Hours</option>
                          <option value="changes">Every Change (Instant)</option>
                        </select>
                     </div>
                  </div>
                </div>

                {/* DEBUG SECTION */}
                <div className="pt-4 border-t border-dashed border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] font-mono text-slate-400 break-all">
                    Auth Domain: {import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "Not Set"}
                  </p>
                </div>
              </div>
            )}

            {/* Markdown Tab */}
            {activeTab === 'markdown' && (
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-2">Markdown Editor</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Font Family</label>
                    <select
                      value={localSettings.markdown.fontFamily}
                      onChange={(e) => updateNested('markdown', 'fontFamily', e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="sans">Sans-Serif (Inter)</option>
                      <option value="serif">Serif (Merriweather)</option>
                      <option value="mono">Monospace (JetBrains Mono)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Font Size ({localSettings.markdown.fontSize}px)</label>
                    <input
                      type="range" min="12" max="24" step="1"
                      value={localSettings.markdown.fontSize}
                      onChange={(e) => updateNested('markdown', 'fontSize', parseInt(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Line Height ({localSettings.markdown.lineHeight})</label>
                    <input
                      type="range" min="1.0" max="2.0" step="0.1"
                      value={localSettings.markdown.lineHeight}
                      onChange={(e) => updateNested('markdown', 'lineHeight', parseFloat(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Canvas Tab */}
            {activeTab === 'canvas' && (
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-2">Canvas</h3>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Show Grid</span>
                    <input
                      type="checkbox"
                      checked={localSettings.canvas.showGrid}
                      onChange={(e) => updateNested('canvas', 'showGrid', e.target.checked)}
                      className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Snap to Grid</span>
                    <input
                      type="checkbox"
                      checked={localSettings.canvas.snapToGrid}
                      onChange={(e) => updateNested('canvas', 'snapToGrid', e.target.checked)}
                      className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Grid Size ({localSettings.canvas.gridSize}px)</label>
                    <input
                      type="range" min="10" max="100" step="5"
                      value={localSettings.canvas.gridSize}
                      onChange={(e) => updateNested('canvas', 'gridSize', parseInt(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* MindMap Tab */}
            {activeTab === 'mindmap' && (
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-2">MindMap</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Default Layout</label>
                    <select
                      value={localSettings.mindmap.layout}
                      onChange={(e) => updateNested('mindmap', 'layout', e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="radial">Radial (Star)</option>
                      <option value="horizontal">Horizontal (Tree)</option>
                      <option value="vertical">Vertical (Org Chart)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Connection Style</label>
                    <select
                      value={localSettings.mindmap.curveStyle}
                      onChange={(e) => updateNested('mindmap', 'curveStyle', e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="bezier">Bezier Curve</option>
                      <option value="step">Step Line</option>
                      <option value="straight">Straight Line</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveSettings}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 shadow-sm transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};