
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { 
  Undo, Eraser, Pen, Trash2, Plus, Palette
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';

interface CanvasEditorProps {
  content: string;
  onChange: (newContent: string) => void;
  theme: 'light' | 'dark';
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  color: string;
  width: number;
  type: 'pen' | 'eraser';
}

const PRESET_COLORS = [
  '#000000', // Black
  '#ef4444', // Red
  '#f59e0b', // Amber
  '#22c55e', // Green
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#d946ef', // Fuchsia
  '#ec4899', // Pink
  '#ffffff', // White
];

export const CanvasEditor: React.FC<CanvasEditorProps> = ({ content, onChange, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  // Use history state for Undo logic
  const [history, setHistory] = useState<Stroke[][]>([]);
  const [historyStep, setHistoryStep] = useState(0);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentTool, setCurrentTool] = useState<'pen' | 'eraser'>('pen');
  const [currentColor, setCurrentColor] = useState(theme === 'dark' ? '#ffffff' : '#000000');
  const [currentWidth, setCurrentWidth] = useState(3);
  
  // Modal State
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  // Load content
  useEffect(() => {
    try {
      if (content) {
        const loadedStrokes = JSON.parse(content);
        setStrokes(loadedStrokes);
        // Only init history if it's empty to avoid overwriting internal undo stack on every prop change.
        if (history.length === 0) {
          setHistory([loadedStrokes]);
          setHistoryStep(0);
        }
      } else {
        setStrokes([]);
        if (history.length === 0) {
           setHistory([[]]);
           setHistoryStep(0);
        }
      }
    } catch (e) {
      console.error("Failed to load canvas content", e);
      setStrokes([]);
    }
  }, [content]); 

  // Handle Resize
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: Math.max(containerRef.current.offsetHeight, 600)
        });
      }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Drawing Logic
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    strokes.forEach(stroke => {
      if (stroke.points.length < 1) return;
      
      ctx.beginPath();
      ctx.lineWidth = stroke.width;
      
      if (stroke.type === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = stroke.color;
      }
      
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    });
    
    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
  }, [strokes]);

  useEffect(() => {
    draw();
  }, [draw, dimensions]);

  // Interaction Handlers
  const getPoint = (e: React.MouseEvent | React.TouchEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault(); // Prevent scrolling on touch
    setIsDrawing(true);
    const point = getPoint(e);
    
    const newStroke: Stroke = {
      points: [point],
      color: currentColor,
      width: currentWidth,
      type: currentTool
    };
    
    setStrokes(prev => [...prev, newStroke]);
  };

  const drawMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    if (e.cancelable) e.preventDefault();
    
    const point = getPoint(e);
    
    setStrokes(prev => {
      const lastStroke = { ...prev[prev.length - 1] };
      lastStroke.points = [...lastStroke.points, point];
      const newStrokes = [...prev.slice(0, -1), lastStroke];
      return newStrokes;
    });
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    
    // Add to history
    // When drawing new stroke, discard future history
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(strokes);
    setHistory(newHistory);
    setHistoryStep(newHistory.length - 1);
    
    // Save to parent
    onChange(JSON.stringify(strokes));
  };

  // Toolbar Actions
  const handleUndo = () => {
    if (historyStep > 0) {
      const prevStep = historyStep - 1;
      setHistoryStep(prevStep);
      setStrokes(history[prevStep]);
      onChange(JSON.stringify(history[prevStep]));
    }
  };

  const performClear = () => {
    const empty: Stroke[] = [];
    setStrokes(empty);
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(empty);
    setHistory(newHistory);
    setHistoryStep(newHistory.length - 1);
    onChange(JSON.stringify(empty));
    setIsClearModalOpen(false);
  };

  const isCustomColor = !PRESET_COLORS.includes(currentColor);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 relative">
      
      {/* TOP TOOLBAR (Colors) */}
      <div className="flex-none px-6 py-3 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 flex items-center gap-4 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
         <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
           <Palette className="w-3 h-3" /> Color
         </span>
         
         <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0"></div>

         <div className="flex items-center gap-2">
            {PRESET_COLORS.map(c => (
               <button
                 key={c}
                 onClick={() => setCurrentColor(c)}
                 className={`shrink-0 w-6 h-6 rounded-full border border-slate-200 dark:border-slate-600 shadow-sm transition-transform hover:scale-110 ${
                    currentColor === c ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900 scale-110' : ''
                 }`}
                 style={{ backgroundColor: c }}
                 title={c}
               />
            ))}
            
            {/* Custom Picker */}
            <div className="relative group shrink-0 ml-1">
              <div 
                className={`w-6 h-6 rounded-full flex items-center justify-center text-white shadow-sm transition-transform hover:scale-105 ${
                  isCustomColor 
                    ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900 scale-110' 
                    : ''
                }`}
                style={{ 
                  background: isCustomColor 
                    ? currentColor 
                    : 'linear-gradient(to bottom right, #6366f1, #a855f7, #ec4899)' 
                }}
              >
                 {isCustomColor ? null : <Plus className="w-3 h-3" />}
              </div>
              <input 
                 type="color" 
                 value={currentColor}
                 onChange={(e) => setCurrentColor(e.target.value)}
                 className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                 title="Custom Color"
              />
            </div>
         </div>
      </div>

      {/* Canvas Container */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-hidden relative cursor-crosshair touch-none bg-[url('https://www.transparenttextures.com/patterns/graphy.png')] bg-white dark:bg-[#1a1a1a]"
      >
        <canvas
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          onMouseDown={startDrawing}
          onMouseMove={drawMove}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={drawMove}
          onTouchEnd={stopDrawing}
          className="block touch-none"
        />
      </div>

      {/* FLOATING LEFT TOOLBAR (Tools + Width) */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col gap-4 p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-xl rounded-2xl z-10 transition-all">
         {/* Tools */}
         <div className="flex flex-col gap-2">
            <button 
              onClick={() => setCurrentTool('pen')}
              className={`p-2.5 rounded-xl transition-all ${currentTool === 'pen' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:text-slate-400'}`}
              title="Pen"
            >
              <Pen className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setCurrentTool('eraser')}
              className={`p-2.5 rounded-xl transition-all ${currentTool === 'eraser' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 dark:text-slate-400'}`}
              title="Eraser"
            >
              <Eraser className="w-5 h-5" />
            </button>
         </div>

         <div className="h-px w-full bg-slate-200 dark:bg-slate-700"></div>

         {/* Vertical Width Slider */}
         <div className="flex flex-col items-center gap-2 py-2">
            <div 
              className="rounded-full bg-slate-800 dark:bg-slate-200 transition-all duration-200"
              style={{ width: currentWidth, height: currentWidth, minWidth: 4, minHeight: 4, maxWidth: 20, maxHeight: 20 }}
            />
            
            <div className="h-32 flex items-center justify-center w-8">
               <input 
                  type="range" 
                  min="1" 
                  max="20" 
                  value={currentWidth} 
                  onChange={(e) => setCurrentWidth(parseInt(e.target.value))}
                  className="w-32 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 -rotate-90 origin-center transition-all"
                  style={{ touchAction: 'none' }}
               />
            </div>
         </div>

         <div className="h-px w-full bg-slate-200 dark:bg-slate-700"></div>

         {/* Actions */}
         <div className="flex flex-col gap-2">
            <button 
              onClick={handleUndo} 
              disabled={historyStep <= 0}
              className="p-2.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="Revert"
            >
              <Undo className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setIsClearModalOpen(true)} 
              className="p-2.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors"
              title="Clear Canvas"
            >
              <Trash2 className="w-5 h-5" />
            </button>
         </div>
      </div>

      <ConfirmModal 
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        onConfirm={performClear}
        title="Clear Canvas"
        message="Are you sure you want to clear the entire canvas? This action cannot be undone."
        confirmText="Clear Everything"
        isDangerous
      />

    </div>
  );
};
