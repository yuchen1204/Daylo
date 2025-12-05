
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, Minus, Move, Trash2, Edit2, GitCommitHorizontal, CornerDownRight } from 'lucide-react';

interface MindMapNode {
  id: string;
  x: number;
  y: number;
  label: string;
  parentId: string | null;
}

interface MindMapEditorProps {
  content: string;
  onChange: (newContent: string) => void;
  theme: 'light' | 'dark';
}

const DEFAULT_ROOT: MindMapNode = {
  id: 'root',
  x: 400,
  y: 300,
  label: 'Central Topic',
  parentId: null
};

// Robust ID generator
const generateId = () => Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

// Helper for pinch zoom distance
const getDistance = (touch1: React.Touch, touch2: React.Touch) => {
  return Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
};

export const MindMapEditor: React.FC<MindMapEditorProps> = ({ content, onChange, theme }) => {
  const [nodes, setNodes] = useState<MindMapNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  
  // Pan and Zoom
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  
  // Interaction State
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isDraggingNode, setIsDraggingNode] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  // Touch Specific State
  const [touchStartDist, setTouchStartDist] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Initialize
  useEffect(() => {
    try {
      if (content) {
        setNodes(JSON.parse(content));
      } else {
        setNodes([DEFAULT_ROOT]);
        onChange(JSON.stringify([DEFAULT_ROOT]));
      }
    } catch (e) {
      console.error("Failed to parse mindmap content", e);
      setNodes([DEFAULT_ROOT]);
    }
  }, []);

  // Sync to parent
  const updateNodes = (newNodes: MindMapNode[]) => {
    setNodes(newNodes);
    onChange(JSON.stringify(newNodes));
  };

  // Focus input when editing
  useEffect(() => {
    if (editingNodeId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingNodeId]);

  // --- Mouse Interaction Logic ---

  const handleMouseDown = (e: React.MouseEvent) => {
    // Middle mouse or space+click for panning
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
      return;
    }

    // Left click on background: Start Panning
    if (e.button === 0) {
       setIsPanning(true);
       setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
    
    // Deselect if clicking background
    if (e.target === containerRef.current || (e.target as HTMLElement).tagName === 'SVG') {
      setSelectedNodeId(null);
      setEditingNodeId(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
      return;
    }

    if (isDraggingNode && selectedNodeId) {
      const nodeIndex = nodes.findIndex(n => n.id === selectedNodeId);
      if (nodeIndex === -1) return;

      const newNodes = [...nodes];
      newNodes[nodeIndex] = {
        ...newNodes[nodeIndex],
        x: (e.clientX - offset.x) / scale - dragOffset.x,
        y: (e.clientY - offset.y) / scale - dragOffset.y
      };
      setNodes(newNodes); 
    }
  };

  const handleMouseUp = () => {
    if (isPanning) setIsPanning(false);
    if (isDraggingNode) {
      setIsDraggingNode(false);
      onChange(JSON.stringify(nodes)); // Save final position
    }
  };

  // --- Touch Interaction Logic (Mobile) ---

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isDraggingNode) return;

    if (e.touches.length === 2) {
      // Pinch Zoom Start
      const dist = getDistance(e.touches[0], e.touches[1]);
      setTouchStartDist(dist);
    } else if (e.touches.length === 1) {
      // Pan Start
      // Only pan if we are NOT touching the toolbar or a node
      const target = e.target as HTMLElement;
      if (!target.closest('[data-node-id]') && !target.closest('.mindmap-toolbar')) {
        setIsPanning(true);
        setPanStart({ 
          x: e.touches[0].clientX - offset.x, 
          y: e.touches[0].clientY - offset.y 
        });
        setSelectedNodeId(null);
        setEditingNodeId(null);
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!editingNodeId) {
       // Prevent scrolling only when not editing text
       // e.preventDefault(); 
    }

    if (e.touches.length === 2) {
      // Pinch Zoom Move
      const dist = getDistance(e.touches[0], e.touches[1]);
      if (touchStartDist > 0) {
        const delta = dist / touchStartDist;
        const newScale = Math.min(Math.max(scale * delta, 0.2), 3);
        setScale(newScale);
        setTouchStartDist(dist);
      }
    } else if (isPanning && e.touches.length === 1) {
      // Pan Move
      setOffset({
        x: e.touches[0].clientX - panStart.x,
        y: e.touches[0].clientY - panStart.y
      });
    } else if (isDraggingNode && selectedNodeId && e.touches.length === 1) {
      // Drag Node Move
      const nodeIndex = nodes.findIndex(n => n.id === selectedNodeId);
      if (nodeIndex !== -1) {
        const touch = e.touches[0];
        const newNodes = [...nodes];
        newNodes[nodeIndex] = {
          ...newNodes[nodeIndex],
          x: (touch.clientX - offset.x) / scale - dragOffset.x,
          y: (touch.clientY - offset.y) / scale - dragOffset.y
        };
        setNodes(newNodes);
      }
    }
  };

  const handleTouchEnd = () => {
    setIsPanning(false);
    setTouchStartDist(0);
    if (isDraggingNode) {
      setIsDraggingNode(false);
      onChange(JSON.stringify(nodes));
    }
  };

  // --- Shared / Other Handlers ---

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
       e.preventDefault();
       const s = Math.exp(-e.deltaY * 0.001);
       setScale(prev => Math.min(Math.max(prev * s, 0.2), 3));
    } else {
      setOffset(prev => ({
        x: prev.x - e.deltaX,
        y: prev.y - e.deltaY
      }));
    }
  };

  const handleNodeMouseDown = (e: React.MouseEvent, node: MindMapNode) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    
    setSelectedNodeId(node.id);
    setIsDraggingNode(true);
    setDragOffset({
      x: (e.clientX - offset.x) / scale - node.x,
      y: (e.clientY - offset.y) / scale - node.y
    });
  };

  const handleNodeTouchStart = (e: React.TouchEvent, node: MindMapNode) => {
    e.stopPropagation(); 
    setSelectedNodeId(node.id);
    setIsDraggingNode(true);
    const touch = e.touches[0];
    setDragOffset({
      x: (touch.clientX - offset.x) / scale - node.x,
      y: (touch.clientY - offset.y) / scale - node.y
    });
  };

  const addChildNode = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation(); // CRITICAL: Stop event from bubbling to container
    if (!selectedNodeId) return;
    const parent = nodes.find(n => n.id === selectedNodeId);
    if (!parent) return;

    const newNode: MindMapNode = {
      id: generateId(),
      x: parent.x + 200,
      y: parent.y + (Math.random() - 0.5) * 50, // Slight randomness
      label: 'New Topic',
      parentId: parent.id
    };

    const newNodes = [...nodes, newNode];
    updateNodes(newNodes);
    setSelectedNodeId(newNode.id);
    setEditingNodeId(newNode.id);
  }, [nodes, selectedNodeId]);

  const addSiblingNode = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation(); // CRITICAL
    if (!selectedNodeId) return;
    const current = nodes.find(n => n.id === selectedNodeId);
    if (!current || !current.parentId) return; // Root has no sibling via Enter

    const newNode: MindMapNode = {
      id: generateId(),
      x: current.x,
      y: current.y + 80, // Place below
      label: 'New Topic',
      parentId: current.parentId
    };

    const newNodes = [...nodes, newNode];
    updateNodes(newNodes);
    setSelectedNodeId(newNode.id);
    setEditingNodeId(newNode.id);
  }, [nodes, selectedNodeId]);

  const deleteSelectedNode = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation(); // CRITICAL
    if (!selectedNodeId) return;
    if (selectedNodeId === 'root') return;

    // Recursive delete
    const toDelete = new Set<string>([selectedNodeId]);
    let added = true;
    while (added) {
      added = false;
      nodes.forEach(n => {
        if (n.parentId && toDelete.has(n.parentId) && !toDelete.has(n.id)) {
          toDelete.add(n.id);
          added = true;
        }
      });
    }

    const newNodes = nodes.filter(n => !toDelete.has(n.id));
    updateNodes(newNodes);
    setSelectedNodeId(null);
  }, [nodes, selectedNodeId]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (editingNodeId) {
        if (e.key === 'Enter') {
          setEditingNodeId(null); 
        }
        return; 
      }

      if (!selectedNodeId) return;

      switch (e.key) {
        case 'Tab':
          e.preventDefault();
          addChildNode();
          break;
        case 'Enter':
          e.preventDefault();
          addSiblingNode();
          break;
        case 'Backspace':
        case 'Delete':
          deleteSelectedNode();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeId, editingNodeId, addChildNode, addSiblingNode, deleteSelectedNode]);


  const renderConnections = () => {
    return nodes.map(node => {
      if (!node.parentId) return null;
      const parent = nodes.find(n => n.id === node.parentId);
      if (!parent) return null;

      // Simple Bezier
      const startX = parent.x + 80; // approximate width/2 offset
      const startY = parent.y + 20; 
      const endX = node.x;
      const endY = node.y + 20;

      const deltaX = endX - startX;
      
      const path = `M ${startX} ${startY} C ${startX + deltaX / 2} ${startY}, ${endX - deltaX / 2} ${endY}, ${endX} ${endY}`;

      return (
        <path
          key={`${parent.id}-${node.id}`}
          d={path}
          stroke={theme === 'dark' ? '#475569' : '#cbd5e1'}
          strokeWidth="2"
          fill="none"
        />
      );
    });
  };

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  return (
    <div 
      className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 relative overflow-hidden select-none"
    >
      {/* Canvas */}
      <div 
        ref={containerRef}
        className="flex-1 w-full h-full cursor-grab active:cursor-grabbing bg-[url('https://www.transparenttextures.com/patterns/graphy.png')] bg-white dark:bg-[#1a1a1a]"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: 'none' }} 
      >
        <div 
          style={{ 
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: '0 0',
            width: '100%',
            height: '100%',
            position: 'absolute'
          }}
        >
          {/* SVG Layer */}
          <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" style={{ zIndex: 0 }}>
             {renderConnections()}
          </svg>

          {/* Node Layer */}
          {nodes.map(node => (
            <div
              key={node.id}
              data-node-id={node.id}
              style={{
                position: 'absolute',
                left: node.x,
                top: node.y,
                width: 'max-content',
                maxWidth: '250px',
                zIndex: 1
              }}
              onMouseDown={(e) => handleNodeMouseDown(e, node)}
              onTouchStart={(e) => handleNodeTouchStart(e, node)}
              onDoubleClick={(e) => { e.stopPropagation(); setEditingNodeId(node.id); }}
            >
              <div 
                className={`px-4 py-2 rounded-lg shadow-sm border transition-all text-sm font-medium ${
                  selectedNodeId === node.id 
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-900 ring-2 ring-indigo-200 dark:bg-indigo-900/40 dark:border-indigo-400 dark:text-indigo-100 dark:ring-indigo-900' 
                    : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
                }`}
              >
                {editingNodeId === node.id ? (
                  <input
                    ref={editInputRef}
                    type="text"
                    defaultValue={node.label}
                    onBlur={(e) => {
                      const newNodes = nodes.map(n => n.id === node.id ? { ...n, label: e.target.value } : n);
                      updateNodes(newNodes);
                      setEditingNodeId(null);
                    }}
                    onKeyDown={(e) => {
                       if (e.key === 'Enter') {
                          e.currentTarget.blur();
                       }
                    }}
                    className="bg-transparent outline-none w-full min-w-[50px] text-center"
                    onClick={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                  />
                ) : (
                  <div className="select-none pointer-events-none break-words text-center leading-snug">
                    {node.label}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Persistent View Controls */}
      <div className="absolute bottom-6 right-6 flex flex-col gap-2 z-10">
         <div className="bg-white dark:bg-slate-800 p-2 rounded-lg shadow-lg border border-slate-100 dark:border-slate-700 flex flex-col gap-1">
            <button onClick={() => setScale(s => Math.min(s + 0.1, 3))} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-500 dark:text-slate-400">
               <Plus className="w-5 h-5" />
            </button>
            <button onClick={() => setScale(s => Math.max(s - 0.1, 0.2))} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-500 dark:text-slate-400">
               <Minus className="w-5 h-5" />
            </button>
            <button onClick={() => { setScale(1); setOffset({x:0, y:0}); }} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-500 dark:text-slate-400" title="Reset View">
               <Move className="w-5 h-5" />
            </button>
         </div>
      </div>

      {/* Contextual Floating Toolbar (Below Node) */}
      {selectedNode && (
        <div 
           className="mindmap-toolbar absolute flex items-center gap-1 p-1 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150 z-20"
           style={{
             // Calculate position: Node (scaled) + Offset + Shift
             left: selectedNode.x * scale + offset.x + (60 * scale), 
             top: selectedNode.y * scale + offset.y + (50 * scale), // Below node (approx height 40 + gap)
             transform: 'translateX(-50%)'
           }}
           // Stop propagation to prevent canvas click handlers (which deselect)
           onMouseDown={e => e.stopPropagation()}
           onTouchStart={e => e.stopPropagation()}
           onClick={e => e.stopPropagation()}
        >
           <button 
             onClick={addChildNode} 
             className="flex flex-col items-center justify-center p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
             title="Add Child (Tab)"
           >
              <GitCommitHorizontal className="w-4 h-4" />
              <span className="text-[9px] font-medium mt-0.5">Child</span>
           </button>
           
           <div className="w-px h-6 bg-slate-200 dark:bg-slate-700"></div>

           <button 
             onClick={addSiblingNode} 
             className="flex flex-col items-center justify-center p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
             title="Add Sibling (Enter)"
           >
              <CornerDownRight className="w-4 h-4" />
              <span className="text-[9px] font-medium mt-0.5">Sibling</span>
           </button>

           <div className="w-px h-6 bg-slate-200 dark:bg-slate-700"></div>

           <button 
             onClick={(e) => { e.stopPropagation(); setEditingNodeId(selectedNode.id); }} 
             className="flex flex-col items-center justify-center p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
             title="Edit Text"
           >
              <Edit2 className="w-4 h-4" />
              <span className="text-[9px] font-medium mt-0.5">Edit</span>
           </button>

           <div className="w-px h-6 bg-slate-200 dark:bg-slate-700"></div>

           <button 
             onClick={deleteSelectedNode} 
             className="flex flex-col items-center justify-center p-2 rounded hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500 hover:text-red-600 transition-colors"
             title="Delete (Del)"
           >
              <Trash2 className="w-4 h-4" />
              <span className="text-[9px] font-medium mt-0.5">Del</span>
           </button>
        </div>
      )}
    </div>
  );
};
