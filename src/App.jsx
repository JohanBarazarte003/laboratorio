import React, { useState } from 'react';
import ImageToPattern from './components/ImageToPattern';
import TextToPattern from './components/TextToPattern';
import { Image, Type } from 'lucide-react'; // Icons for the menu

const App = () => {
  const [mode, setMode] = useState('menu'); // 'menu', 'image', 'text'

  const renderContent = () => {
    switch (mode) {
      case 'image':
        return <ImageToPattern onBack={() => setMode('menu')} />;
      case 'text':
        return <TextToPattern onBack={() => setMode('menu')} />;
      case 'menu':
      default:
        return (
          <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-3xl shadow-xl max-w-2xl w-full text-center">
              <h1 className="text-4xl font-bold mb-6 text-indigo-700">Laboratorio de Crochet</h1>
              <p className="text-lg text-slate-600 mb-10">
                Selecciona una opción para empezar a crear tus patrones de tejido.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button
                  onClick={() => setMode('image')}
                  className="flex flex-col items-center justify-center p-8 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-2xl shadow-md transition-all duration-300 transform hover:scale-105"
                >
                  <Image className="w-16 h-16 mb-4" />
                  <span className="text-xl font-semibold">Patrón desde Imagen</span>
                  <p className="text-sm mt-2 text-emerald-700">Convierte una foto o diseño en un gráfico de tejido.</p>
                </button>

                <button
                  onClick={() => setMode('text')}
                  className="flex flex-col items-center justify-center p-8 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-2xl shadow-md transition-all duration-300 transform hover:scale-105"
                >
                  <Type className="w-16 h-16 mb-4" />
                  <span className="text-xl font-semibold">Diseñar Patrón con Texto</span>
                  <p className="text-sm mt-2 text-indigo-700">Escribe tu mensaje y transfórmalo en un patrón personalizado.</p>
                </button>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div>
      {renderContent()}
    </div>
  );
};

export default App;