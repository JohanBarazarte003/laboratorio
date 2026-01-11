import React, { useState, useRef, useEffect } from 'react';
import { Upload, Grid, Download, Loader2, Type, RefreshCw, ZoomIn, FileText } from 'lucide-react';

const ImageToPattern = ({ onBack }) => { // Added onBack prop
  const [image, setImage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pattern, setPattern] = useState(null);
  const [gridSize, setGridSize] = useState(40); // Resolución del patrón
  const [threshold, setThreshold] = useState(128); // Sensibilidad del blanco/negro
  const canvasRef = useRef(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' o 'symbols'

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (f) => setImage(f.target.result);
      reader.readAsDataURL(file);
    }
  };

  // Lógica de procesamiento de imagen a patrón de celdas
  const generatePattern = () => {
    if (!image) return;
    setIsProcessing(true);
    
    const img = new Image();
    img.src = image;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Ajustamos el tamaño a una rejilla manejable para tejido
      const aspect = img.height / img.width;
      canvas.width = gridSize;
      canvas.height = Math.round(gridSize * aspect);
      
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      const newGrid = [];
      for (let y = 0; y < canvas.height; y++) {
        const row = [];
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4;
          // Convertimos a escala de grises y luego a binario (tejido/no tejido)
          const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
          row.push(avg < threshold ? 1 : 0);
        }
        newGrid.push(row);
      }
      
      setPattern(newGrid);
      setIsProcessing(false);
    };
  };

  return (
    <div className="min-h-screen bg-neutral-100 text-slate-800 font-sans">
      <header className="bg-emerald-800 text-white p-6 shadow-md">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Type className="w-8 h-8" />
            <div>
              <h1 className="text-xl font-bold leading-none">Textile Message Master</h1>
              <p className="text-xs text-emerald-200 mt-1">Convertidor de Mensajes a Patrón de Tejido</p>
            </div>
          </div>
          <div className="flex items-center gap-2"> {/* Group buttons */}
            {image && (
              <button 
                onClick={() => {setImage(null); setPattern(null);}}
                className="bg-emerald-700 hover:bg-emerald-600 px-4 py-2 rounded-lg text-sm transition-colors"
              >
                Nuevo Proyecto
              </button>
            )}
            {onBack && ( // Conditionally render back button
              <button 
                onClick={onBack}
                className="bg-emerald-700 hover:bg-emerald-600 px-4 py-2 rounded-lg text-sm transition-colors"
              >
                Volver al Menú
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-8">
        {!image ? (
          <div className="max-w-2xl mx-auto mt-12">
            <div className="bg-white border-4 border-dashed border-emerald-200 rounded-3xl p-16 text-center">
              <input type="file" onChange={handleImageUpload} className="hidden" id="upload-main" accept="image/*" />
              <label htmlFor="upload-main" className="cursor-pointer group">
                <div className="bg-emerald-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                  <Upload className="w-12 h-12 text-emerald-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Sube el diseño de tu mensaje</h2>
                <p className="text-slate-500">Ejemplo: Una foto de "Dios bendice este hogar" escrito a mano o digital.</p>
              </label>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Panel de Controles */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold mb-4 flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Ajustes del Patrón</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium block mb-2">Resolución (Puntos de ancho): {gridSize}</label>
                    <input 
                      type="range" min="20" max="100" value={gridSize} 
                      onChange={(e) => setGridSize(e.target.value)}
                      className="w-full accent-emerald-600"
                    />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium block mb-2">Contraste (Umbral): {threshold}</label>
                    <input 
                      type="range" min="0" max="255" value={threshold} 
                      onChange={(e) => setThreshold(e.target.value)}
                      className="w-full accent-emerald-600"
                    />
                  </div>

                  <button 
                    onClick={generatePattern}
                    disabled={isProcessing}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                  >
                    {isProcessing ? <Loader2 className="animate-spin" /> : <Grid className="w-4 h-4" />}
                    Generar Gráfico de Tejido
                  </button>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold mb-2">Imagen Original</h3>
                <img src={image} className="w-full rounded-lg border border-slate-100 shadow-inner" alt="Original" />
              </div>
            </div>

            {/* Panel de Resultado / Patrón */}
            <div className="lg:col-span-2">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 min-h-[500px]">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-emerald-600" /> Esquema de Puntos
                  </h3>
                  {pattern && (
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button 
                        onClick={() => setViewMode('grid')}
                        className={`px-3 py-1 text-xs rounded-md font-bold transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500'}`}
                      >
                        BLOQUES
                      </button>
                      <button 
                        onClick={() => setViewMode('symbols')}
                        className={`px-3 py-1 text-xs rounded-md font-bold transition-all ${viewMode === 'symbols' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500'}`}
                      >
                        SÍMBOLOS
                      </button>
                    </div>
                  )}
                </div>

                {!pattern ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 italic py-20">
                    <ZoomIn className="w-12 h-12 mb-4 opacity-20" />
                    <p>Ajusta los parámetros y pulsa "Generar Gráfico"</p>
                  </div>
                ) : (
                  <div className="overflow-auto max-h-[700px] border border-slate-100 rounded-lg p-2 bg-slate-50">
                    <div 
                      className="inline-grid gap-[1px]" 
                      style={{ 
                        gridTemplateColumns: `repeat(${pattern[0].length}, minmax(12px, 1fr))`,
                        backgroundColor: '#e2e8f0'
                      }}
                    >
                      {pattern.map((row, y) => (
                        row.map((cell, x) => (
                          <div 
                            key={`${x}-${y}`}
                            title={`Fila: ${y+1}, Punto: ${x+1}`}
                            className={`w-4 h-4 md:w-5 md:h-5 flex items-center justify-center text-[8px] transition-colors
                              ${cell ? 'bg-emerald-800 text-white' : 'bg-white text-slate-300'}`}
                          >
                            {viewMode === 'symbols' ? (cell ? 'X' : '·') : ''}
                          </div>
                        ))
                      ))}
                    </div>
                  </div>
                )}

                {pattern && (
                  <div className="mt-6 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                    <h4 className="font-bold text-emerald-900 text-sm mb-2 uppercase tracking-wider">Instrucciones de lectura:</h4>
                    <ul className="text-sm text-emerald-800 space-y-1">
                      <li>• <strong>Bloque oscuro (X):</strong> Punto lleno (ej. punto alto en crochet filet).</li>
                      <li>• <strong>Bloque claro (·):</strong> Espacio vacío (ej. cadena al aire).</li>
                      <li>• El gráfico tiene <strong>{pattern[0].length}</strong> puntos de ancho por <strong>{pattern.length}</strong> vueltas de alto.</li>
                    </ul>
                    <button className="mt-4 w-full bg-white text-emerald-700 border border-emerald-200 py-2 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-emerald-100 transition-colors">
                      <Download className="w-4 h-4" /> Exportar para imprimir (PDF)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ImageToPattern;