import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Type,
  Trash2,
  Download,
  Settings,
  LayoutList,
  Grid3X3,
  Utensils,
  Home,
  Star,
  Heart,
  Info,
  Layers,
  Eye,
  EyeOff,
  Move,
  Bold,
  Italic,
  RotateCw,
  Pencil,
  Eraser,
  Flower2,
  Leaf,
  Dog,
  Cat,
  Ghost,
  Bird,
  Rabbit,
  TreeDeciduous
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';


const TextToPattern = ({ onBack }) => { // Changed App to TextToPattern and added onBack prop
  const [config, setConfig] = useState({
    widthCm: 50,
    heightCm: 50,
    gauge: 20,
  });

  const [isReady, setIsReady] = useState(false);
  const [activeView, setActiveView] = useState('editor');
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  
  // Herramientas de dibujo
  const [drawingTool, setDrawingTool] = useState('pencil'); // 'pencil' o 'eraser'
  const [isPainting, setIsPainting] = useState(false);

  // Drag states para capas
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  const [layers, setLayers] = useState([]);
  const [manualDrawing, setManualDrawing] = useState({});
  const [erasedPixels, setErasedPixels] = useState({}); // Nueva capa de "huecos"
  
  const gridRef = useRef(null); // Ref for the grid container to be downloaded

  const rows = Math.round((config.heightCm / 10) * config.gauge);
  const cols = Math.round((config.widthCm / 10) * config.gauge);
  const cellSize = 11;

  const graphicsLibrary = [
    { id: 'flower', icon: <Flower2 className="w-5 h-5" />, name: 'Flor', char: '✿' },
    { id: 'leaf', icon: <Leaf className="w-5 h-5" />, name: 'Hoja', char: '🌿' },
    { id: 'tree', icon: <TreeDeciduous className="w-5 h-5" />, name: 'Árbol', char: '🌳' },
    { id: 'home', icon: <Home className="w-5 h-5" />, name: 'Casa', char: '🏠' },
    { id: 'star', icon: <Star className="w-5 h-5" />, name: 'Estrella', char: '⭐' },
    { id: 'heart', icon: <Heart className="w-5 h-5" />, name: 'Corazón', char: '❤' },
    { id: 'dog', icon: <Dog className="w-5 h-5" />, name: 'Perro', char: '🐶' },
    { id: 'cat', icon: <Cat className="w-5 h-5" />, name: 'Gato', char: '🐱' },
    { id: 'rabbit', icon: <Rabbit className="w-5 h-5" />, name: 'Conejo', char: '🐰' },
    { id: 'bird', icon: <Bird className="w-5 h-5" />, name: 'Pájaro', char: '🐦' },
    { id: 'ghost', icon: <Ghost className="w-5 h-5" />, name: 'Emoji', char: '👻' },
    { id: 'fork', icon: <Utensils className="w-5 h-5" />, name: 'Cubiertos', char: '🍴' },
  ];

  const addTextLayer = () => {
    const newLayer = {
      id: Date.now(),
      type: 'text',
      name: 'Nuevo Texto',
      content: 'Hola mundo',
      x: Math.floor(cols / 2),
      y: Math.floor(rows / 3),
      fontSize: 16,
      fontFamily: 'serif',
      textAlign: 'center',
      isBold: true,
      isItalic: false,
      rotation: 0,
      lineHeight: 1.2,
      visible: true
    };
    setLayers([...layers, newLayer]);
    setSelectedLayerId(newLayer.id);
  };

  const addGraphicLayer = (graphicType) => {
    const item = graphicsLibrary.find(g => g.id === graphicType);
    const newLayer = {
      id: Date.now(),
      type: 'graphic',
      graphicType: graphicType,
      name: item.name,
      x: Math.floor(cols / 2),
      y: Math.floor(rows / 2),
      size: 20,
      rotation: 0,
      visible: true
    };
    setLayers([...layers, newLayer]);
    setSelectedLayerId(newLayer.id);
  };

  const updateLayer = (id, updates) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const deleteLayer = (id) => {
    setLayers(prev => prev.filter(l => l.id !== id));
    if (selectedLayerId === id) setSelectedLayerId(null);
  };

  // Manejo de dibujo y borrado
  const handleCellInteraction = (r, c) => {
    const key = `${r}-${c}`;
    if (drawingTool === 'pencil') {
      setManualDrawing(prev => ({ ...prev, [key]: true }));
      // Al pintar, eliminamos esa zona de la "capa de borrado" por si estaba borrada antes
      setErasedPixels(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    } else {
      // Al borrar, añadimos a la capa de borrado y quitamos del dibujo manual
      setErasedPixels(prev => ({ ...prev, [key]: true }));
      setManualDrawing(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  // Dragging logic para capas
  const handleMouseDown = (e, layerId) => {
    if (activeView !== 'editor') return;
    e.preventDefault();
    e.stopPropagation();
    
    setSelectedLayerId(layerId);
    setIsDragging(true);

    const layer = layers.find(l => l.id === layerId);
    if (!layer || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = Math.floor((e.clientX - rect.left) / cellSize);
    const mouseY = Math.floor((e.clientY - rect.top) / cellSize);

    setDragOffset({
      x: mouseX - layer.x,
      y: mouseY - layer.y
    });
  };

  const handleMouseMove = (e) => {
    if (isDragging && selectedLayerId && containerRef.current) {
      e.preventDefault();
      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = Math.floor((e.clientX - rect.left) / cellSize);
      const mouseY = Math.floor((e.clientY - rect.top) / cellSize);

      updateLayer(selectedLayerId, {
        x: mouseX - dragOffset.x,
        y: mouseY - dragOffset.y
      });
    } else if (isPainting && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const c = Math.floor((e.clientX - rect.left) / cellSize);
      const r = Math.floor((e.clientY - rect.top) / cellSize);
      if (r >= 0 && r < rows && c >= 0 && c < cols) {
        handleCellInteraction(r, c);
      }
    }
  };

  const handleGlobalMouseUp = () => {
    setIsDragging(false);
    setIsPainting(false);
  };
  
  const handleDownloadPDF = () => {
    const input = gridRef.current;
    if (!input) {
      return;
    }
  
    html2canvas(input, {
      scale: 2, // Aumentar la escala para mejor resolución
      useCORS: true,
      backgroundColor: null,
    }).then(canvas => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save("patron-crochet.pdf");
    });
  };

  const compositeGrid = useMemo(() => {
    const baseGrid = Array(rows).fill().map(() => Array(cols).fill(0));
    
    // 1. Aplicar dibujo manual
    Object.keys(manualDrawing).forEach(key => {
      const [r, c] = key.split('-').map(Number);
      if (r < rows && c < cols) baseGrid[r][c] = 1;
    });

    // 2. Aplicar capas dinámicas
    layers.filter(l => l.visible).forEach(layer => {
      const canvas = document.createElement('canvas');
      canvas.width = cols;
      canvas.height = rows;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, cols, rows);

      ctx.save();
      if (layer.type === 'text') {
        ctx.font = `${layer.isItalic ? 'italic' : ''} ${layer.isBold ? 'bold' : ''} ${layer.fontSize}px ${layer.fontFamily}`;
        ctx.fillStyle = 'black';
        ctx.textAlign = layer.textAlign;
        ctx.textBaseline = 'middle';
        ctx.translate(layer.x, layer.y);
        ctx.rotate((layer.rotation * Math.PI) / 180);

        const lines = layer.content.split('\n');
        lines.forEach((line, index) => {
          const yOffset = (index - (lines.length - 1) / 2) * layer.fontSize * (layer.lineHeight || 1.2);
          ctx.fillText(line, 0, yOffset);
        });
      } else if (layer.type === 'graphic') {
        const item = graphicsLibrary.find(g => g.id === layer.graphicType);
        ctx.fillStyle = 'black';
        ctx.font = `${layer.size}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.translate(layer.x, layer.y);
        ctx.rotate((layer.rotation * Math.PI) / 180);
        ctx.fillText(item?.char || '■', 0, 0);
      }
      ctx.restore();

      const imgData = ctx.getImageData(0, 0, cols, rows).data;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          if (imgData[i] < 128) baseGrid[y][x] = 1;
        }
      }
    });

    // 3. Aplicar MÁSCARA DE BORRADO (Global)
    // Esto hace que el borrador funcione sobre el texto y los gráficos
    Object.keys(erasedPixels).forEach(key => {
      const [r, c] = key.split('-').map(Number);
      if (r < rows && c < cols) baseGrid[r][c] = 0;
    });

    return baseGrid;
  }, [layers, manualDrawing, erasedPixels, rows, cols]);

  const getWrittenInstructions = () => {
    return compositeGrid.map((row, i) => {
      let result = [];
      let count = 1;
      let currentVal = row[0];
      for (let j = 1; j <= row.length; j++) {
        if (j < row.length && row[j] === currentVal) {
          count++;
        } else {
          result.push(`${count}${currentVal === 1 ? 'N' : 'B'}`);
          if (j < row.length) {
            currentVal = row[j];
            count = 1;
          }
        }
      }
      return `F${i + 1}: ` + result.join(', ');
    });
  };

  const selectedLayer = layers.find(l => l.id === selectedLayerId);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
          <div className="flex items-center gap-3 mb-6 text-indigo-600">
            <Settings className="w-8 h-8" />
            <h1 className="text-2xl font-bold uppercase">Configurar Lienzo</h1>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase">Ancho (cm)</label>
                <input type="number" value={config.widthCm} onChange={e => setConfig({...config, widthCm: e.target.value})} className="w-full border-2 border-slate-100 rounded-xl p-3 outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase">Alto (cm)</label>
                <input type="number" value={config.heightCm} onChange={e => setConfig({...config, heightCm: e.target.value})} className="w-full border-2 border-slate-100 rounded-xl p-3 outline-none" />
              </div>
            </div>
            <button onClick={() => setIsReady(true)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all uppercase tracking-wide">Empezar a diseñar</button>
            {onBack && ( // Conditionally render back button
              <button 
                onClick={onBack}
                className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-4 rounded-xl shadow-lg transition-all"
              >
                Volver al Menú
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col h-screen overflow-hidden text-slate-700" onMouseUp={handleGlobalMouseUp}>
      <nav className="bg-white border-b border-slate-200 px-6 py-3 flex justify-between items-center z-30 shadow-sm">
        <div className="flex items-center gap-6">
          <h2 className="font-black text-indigo-600 tracking-tighter flex items-center gap-2 italic">
            <Grid3X3 className="w-6 h-6" /> PATTERN STUDIO
          </h2>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button onClick={() => setActiveView('editor')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeView === 'editor' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>EDITOR</button>
            <button onClick={() => setActiveView('instructions')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeView === 'instructions' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>PASO A PASO</button>
          </div>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex bg-slate-100 p-1 rounded-xl mr-4 border border-slate-200">
              <button 
                onClick={() => setDrawingTool('pencil')} 
                className={`p-2 rounded-lg transition-all ${drawingTool === 'pencil' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                title="Lápiz de Píxeles"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setDrawingTool('eraser')} 
                className={`p-2 rounded-lg transition-all ${drawingTool === 'eraser' ? 'bg-red-500 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                title="Borrador de Píxeles"
              >
                <Eraser className="w-4 h-4" />
              </button>
            </div>
            <button onClick={handleDownloadPDF} className="bg-slate-900 text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-slate-800 transition-all shadow-md"><Download className="w-4 h-4" /> EXPORTAR</button>
            {onBack && ( // Conditionally render back button
              <button 
                onClick={onBack}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-5 py-2 rounded-xl text-xs font-bold"
              >
                Volver al Menú
              </button>
            )}
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0 z-20 shadow-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Librería</h3>
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button onClick={addTextLayer} className="flex flex-col items-center justify-center p-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-400 text-slate-500 hover:text-indigo-600 transition-all bg-slate-50">
                <Type className="w-5 h-5 mb-1" /> <span className="text-[9px] font-bold uppercase">Texto</span>
              </button>
              <div className="grid grid-cols-4 gap-1">
                {graphicsLibrary.slice(0, 8).map(item => (
                  <button key={item.id} onClick={() => addGraphicLayer(item.id)} className="p-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 flex items-center justify-center border border-transparent hover:border-indigo-100 transition-all">
                    {item.icon}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex justify-between items-center">Capas</h3>
            <div className="space-y-2">
              {layers.slice().reverse().map(layer => (
                <div key={layer.id} onClick={() => setSelectedLayerId(layer.id)} className={`p-3 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between ${selectedLayerId === layer.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-50 bg-slate-50'}`}>
                  <div className="flex items-center gap-2 truncate">
                    {layer.type === 'text' ? <Type className="w-3.5 h-3.5" /> : <Star className="w-3.5 h-3.5" />}
                    <span className="text-xs font-bold truncate">{layer.content?.split('\n')[0] || layer.name}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={(e) => { e.stopPropagation(); updateLayer(layer.id, { visible: !layer.visible }); }} className="p-1">
                      {layer.visible ? <Eye className="w-3.5 h-3.5 text-slate-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-300" />}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); deleteLayer(layer.id); }} className="p-1 text-red-300 hover:text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {layers.length === 0 && (
                <div className="text-center py-8 text-slate-300">
                   <p className="text-[10px] uppercase font-bold">No hay capas</p>
                </div>
              )}
            </div>
          </div>
        </aside>

        <main 
          className="flex-1 bg-slate-200 overflow-auto flex items-start justify-center p-12 relative"
          onMouseMove={handleMouseMove}
        >
          {activeView === 'editor' ? (
            <div className="relative bg-white p-8 shadow-2xl rounded-lg canvas-container select-none" ref={containerRef}>
              <div 
                className="grid bg-slate-300"
                ref={gridRef}
                style={{
                  gridTemplateColumns: `repeat(${cols}, 10px)`,
                  gap: '1px',
                  border: '1px solid #cbd5e1'
                }}
              >
                {compositeGrid.map((row, r) => (
                  row.map((cell, c) => (
                    <div 
                      key={`${r}-${c}`}
                      onMouseDown={(e) => {
                        // Solo permitir dibujo manual si no estamos sobre un hitbox de capa o si usamos el borrador
                        if (e.target === e.currentTarget || drawingTool === 'eraser') {
                          setIsPainting(true);
                          handleCellInteraction(r, c);
                        }
                      }}
                      className={`w-[10px] h-[10px] transition-colors ${cell ? 'bg-indigo-950' : 'bg-white hover:bg-indigo-50 cursor-crosshair'}`}
                    />
                  ))
                ))}
              </div>

              {layers.map(layer => (
                layer.visible && (
                  <div
                    key={`hitbox-${layer.id}`}
                    onMouseDown={(e) => handleMouseDown(e, layer.id)}
                    className={`absolute flex items-center justify-center cursor-move group ${selectedLayerId === layer.id ? 'ring-2 ring-indigo-500 z-20' : 'hover:ring-1 hover:ring-indigo-300 z-10'}`}
                    style={{
                        left: `${8 + (layer.x * cellSize)}px`,
                        top: `${8 + (layer.y * cellSize)}px`,
                        width: '24px',
                        height: '24px',
                        transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                        transformOrigin: 'center center'
                    }}
                  >
                    <div className={`w-full h-full border-2 border-dashed border-indigo-400/30 rounded flex items-center justify-center ${selectedLayerId === layer.id ? 'bg-indigo-50/20' : 'opacity-0 group-hover:opacity-100'}`}>
                        <Move className="w-3 h-3 text-indigo-500" />
                    </div>
                  </div>
                )
              ))}
            </div>
          ) : (
            <div className="bg-white w-full max-w-3xl p-12 shadow-2xl rounded-3xl h-full overflow-y-auto">
              <h3 className="text-2xl font-black mb-8 flex items-center gap-4 text-indigo-600 border-b pb-6 uppercase"><LayoutList className="w-8 h-8" /> Patrón Generado</h3>
              <div className="bg-slate-50 p-8 rounded-2xl font-mono text-xs space-y-1 text-slate-600 shadow-inner">
                {getWrittenInstructions().map((line, i) => (
                  <div key={i} className="border-b border-slate-200/50 py-1.5 hover:bg-white transition-all px-3 rounded-lg">{line}</div>
                ))}
              </div>
            </div>
          )}
        </main>

        <aside className="w-72 bg-white border-l border-slate-200 p-6 overflow-y-auto shrink-0 z-20 shadow-lg">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Propiedades</h3>

          {selectedLayer ? (
            <div className="space-y-6">
              <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                <div className="flex justify-between items-center mb-3">
                    <label className="text-[10px] font-bold text-indigo-600 flex items-center gap-1.5 uppercase"><RotateCw className="w-3 h-3" /> Rotación</label>
                    <span className="text-xs font-black text-indigo-700">{selectedLayer.rotation}°</span>
                </div>
                <input type="range" min="0" max="359" value={selectedLayer.rotation} onChange={e => updateLayer(selectedLayer.id, { rotation: parseInt(e.target.value) })} className="w-full h-1.5 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-600" />
              </div>

              {selectedLayer.type === 'text' ? (
                <div className="space-y-5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 mb-1.5 block uppercase">Contenido</label>
                    <textarea 
                      value={selectedLayer.content} 
                      onChange={e => updateLayer(selectedLayer.id, { content: e.target.value })} 
                      className="w-full border-2 border-slate-100 rounded-xl p-3 text-sm font-medium outline-none focus:border-indigo-400" 
                      placeholder="Escribe aquí..."
                    ></textarea>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase">Tamaño</label>
                      <input type="number" value={selectedLayer.fontSize} onChange={e => updateLayer(selectedLayer.id, { fontSize: parseInt(e.target.value) })} className="w-full border-2 border-slate-100 rounded-xl p-2.5 text-xs font-black" />
                    </div>
                    <div className="flex items-end gap-1 pb-1">
                        <button onClick={() => updateLayer(selectedLayer.id, { isBold: !selectedLayer.isBold })} className={`flex-1 p-2 rounded-lg border text-[10px] font-bold ${selectedLayer.isBold ? 'bg-slate-900 text-white border-slate-900' : 'text-slate-400 border-slate-200'}`}>B</button>
                        <button onClick={() => updateLayer(selectedLayer.id, { isItalic: !selectedLayer.isItalic })} className={`flex-1 p-2 rounded-lg border text-[10px] font-bold italic ${selectedLayer.isItalic ? 'bg-slate-900 text-white border-slate-900' : 'text-slate-400 border-slate-200'}`}>I</button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 mb-1 block uppercase">Tipografía</label>
                    <select value={selectedLayer.fontFamily} onChange={e => updateLayer(selectedLayer.id, { fontFamily: e.target.value })} className="w-full border-2 border-slate-100 rounded-xl p-3 text-xs font-bold text-slate-600 outline-none focus:border-indigo-400 appearance-none bg-slate-50">
                      <option value="'Bebas Neue', sans-serif">BEBAS NEUE (Título)</option>
                      <option value="Pacifico, cursive">PACIFICO (Manuscrita)</option>
                      <option value="'Noto Color Emoji', sans-serif">NOTO COLOR EMOJI (Emoji)</option>
                      <option value="sans-serif">SANS SERIF (Moderno)</option>
                      <option value="serif">SERIF (Clásico)</option>
                      <option value="monospace">MONOSPACE (Pixel)</option>
                      <option value="cursive">CURSIVE (Manuscrito)</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                    <label className="text-[10px] font-bold text-slate-400 mb-3 block uppercase">Escala</label>
                    <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <input type="range" min="4" max="100" value={selectedLayer.size} onChange={e => updateLayer(selectedLayer.id, { size: parseInt(e.target.value) })} className="flex-1 accent-indigo-600" />
                        <span className="text-xs font-black text-indigo-600 w-8">{selectedLayer.size}</span>
                    </div>
                </div>
              )}

              <div className="pt-6 border-t flex flex-col gap-2">
                  <button 
                    onClick={() => {
                      setManualDrawing({});
                      setErasedPixels({});
                    }}
                    className="w-full flex items-center justify-center gap-2 p-3 text-[10px] font-bold text-slate-500 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    REINICIAR LIENZO
                  </button>
                  <button onClick={() => deleteLayer(selectedLayer.id)} className="w-full flex items-center justify-center gap-2 p-3 text-[10px] font-bold text-red-500 bg-red-50 rounded-xl hover:bg-red-100 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" /> ELIMINAR CAPA
                  </button>
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-100 rounded-[2.5rem] bg-slate-50/50">
              <div className="flex gap-2 mb-4">
                <Pencil className="w-5 h-5 text-indigo-200" />
                <Eraser className="w-5 h-5 text-red-100" />
              </div>
              <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest leading-relaxed italic">Usa el Borrador para recortar<br/>píxeles de textos o dibujos</p>
              <button 
                onClick={() => {
                  setManualDrawing({});
                  setErasedPixels({});
                }}
                className="mt-4 px-4 py-2 bg-white border border-slate-200 rounded-lg text-[9px] font-black text-slate-400 hover:text-slate-600"
              >
                LIMPIAR TODO EL LIENZO
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default TextToPattern;