import React, { useState, useEffect, useCallback } from 'react';
import Scene from './components/ParticleScene';
import WebcamHandler from './components/WebcamHandler';
import { generateTextPoints, generateSpherePoints, generateCubePoints, generateTorusPoints } from './services/geminiService';
import { Point3D, HandMetrics, ShapeType } from './types';
import { Palette, Hand, Box, Circle, Loader2, Type, Maximize2, Minimize2, Move } from 'lucide-react';
import { BarChart, Bar, Cell, YAxis, ResponsiveContainer } from 'recharts';

const App: React.FC = () => {
  const [points, setPoints] = useState<Point3D[]>([]);
  const [color, setColor] = useState<string>('#00eeff');
  const [handMetrics, setHandMetrics] = useState<HandMetrics>({ 
    detected: false, 
    openness: 0, 
    isOpen: false,
    position: { x: 0, y: 0 }
  });
  const [loading, setLoading] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeShape, setActiveShape] = useState<ShapeType>(ShapeType.SPHERE);

  // Initialize with sphere
  useEffect(() => {
    setPoints(generateSpherePoints(1000));
  }, []);

  const handleHandUpdate = useCallback((metrics: HandMetrics) => {
    // Smooth the openness value slightly to reduce jitter if needed
    setHandMetrics(prev => ({
      ...metrics,
      openness: prev.openness * 0.3 + metrics.openness * 0.7,
      // We don't smooth position here as much because we want responsiveness, 
      // but ParticleScene handles the visual smoothing (lerp).
    }));
  }, []);

  const handleShapeChange = async (type: ShapeType, text?: string) => {
    setLoading(true);
    setActiveShape(type);
    
    // Simulate slight delay for pre-defined shapes to feel like a transition
    setTimeout(async () => {
      let newPoints: Point3D[] = [];
      
      switch (type) {
        case ShapeType.SPHERE:
          newPoints = generateSpherePoints(1000);
          break;
        case ShapeType.CUBE:
          newPoints = generateCubePoints(1000);
          break;
        case ShapeType.TORUS:
          newPoints = generateTorusPoints(1000);
          break;
        case ShapeType.TEXT:
          if (text) {
             newPoints = generateTextPoints(text);
          }
          break;
      }
      
      if (newPoints.length > 0) {
        setPoints(newPoints);
      }
      setLoading(false);
    }, 100);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    handleShapeChange(ShapeType.TEXT, textInput.toUpperCase());
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  // Prepare chart data for Recharts
  const chartData = [
    { name: 'Openness', value: handMetrics.openness * 100 }
  ];

  return (
    <div className="relative w-full h-full text-white font-sans select-none overflow-hidden">
      
      {/* 3D Scene */}
      <Scene 
        points={points} 
        color={color} 
        handOpenness={handMetrics.openness} 
        handPosition={handMetrics.position}
        handDetected={handMetrics.detected}
      />

      {/* Hand Tracking Input */}
      <WebcamHandler onHandUpdate={handleHandUpdate} />

      {/* Top Header / Title */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600 drop-shadow-sm">
            GestureGen 3D
          </h1>
          <p className="text-sm text-gray-400 mt-1 max-w-md">
            Move your hand to guide particles. Open hand to explode.
          </p>
        </div>
        
        <button 
          onClick={toggleFullscreen} 
          className="pointer-events-auto p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors backdrop-blur-md"
        >
          {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>
      </div>

      {/* Right Control Panel */}
      <div className="absolute top-0 right-0 h-full w-80 p-6 flex flex-col gap-6 pointer-events-none">
        
        {/* Status Monitor */}
        <div className="pointer-events-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-xl">
           <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Hand size={16} className="text-blue-400"/> Tracking Status
              </h2>
              <span className={`text-xs px-2 py-1 rounded-full ${handMetrics.detected ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                {handMetrics.detected ? 'LOCKED' : 'SEARCHING'}
              </span>
           </div>
           
           <div className="h-24 w-full flex items-end justify-between gap-2">
             <div className="flex-1 h-full flex flex-col justify-end">
                <ResponsiveContainer width="100%" height="80%">
                  <BarChart data={chartData}>
                      <YAxis domain={[0, 100]} hide />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        <Cell fill={color} />
                      </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <span className="text-[10px] text-gray-500 text-center mt-1">Openness</span>
             </div>
             
             {/* Simple Position Visualizer */}
             <div className="w-16 h-16 border border-white/20 rounded-lg relative bg-black/40">
                <div 
                  className="absolute w-2 h-2 rounded-full bg-white transition-all duration-75"
                  style={{
                    left: `${(handMetrics.position.x / 10 + 0.5) * 100}%`, // Inverse normalized mapping for UI
                    top: `${(handMetrics.position.y / -7 + 0.5) * 100}%`,
                    transform: 'translate(-50%, -50%)',
                    opacity: handMetrics.detected ? 1 : 0.2
                  }}
                />
             </div>
           </div>
        </div>

        {/* Visual Controls */}
        <div className="pointer-events-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-xl flex-1 flex flex-col gap-6 overflow-y-auto">
          
          {/* Color Picker */}
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase mb-3 block flex items-center gap-2">
              <Palette size={14} /> Particle Color
            </label>
            <div className="flex gap-2 flex-wrap">
              {['#00eeff', '#ff0055', '#7700ff', '#00ff66', '#ffaa00', '#ffffff'].map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${color === c ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c, boxShadow: `0 0 10px ${c}40` }}
                />
              ))}
              <input 
                type="color" 
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-8 h-8 rounded-full opacity-0 absolute cursor-pointer" 
              />
            </div>
          </div>

          <div className="h-px bg-white/10 w-full" />

          {/* Shapes */}
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase mb-3 block flex items-center gap-2">
              <Box size={14} /> Base Shapes
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => handleShapeChange(ShapeType.SPHERE)}
                className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-2 ${activeShape === ShapeType.SPHERE ? 'bg-white/10 border-blue-500/50 text-blue-300' : 'border-white/5 hover:bg-white/5 text-gray-400'}`}
              >
                <Circle size={20} />
                <span className="text-[10px]">Sphere</span>
              </button>
              <button 
                 onClick={() => handleShapeChange(ShapeType.CUBE)}
                 className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-2 ${activeShape === ShapeType.CUBE ? 'bg-white/10 border-blue-500/50 text-blue-300' : 'border-white/5 hover:bg-white/5 text-gray-400'}`}
              >
                <Box size={20} />
                <span className="text-[10px]">Cube</span>
              </button>
              <button 
                 onClick={() => handleShapeChange(ShapeType.TORUS)}
                 className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-2 ${activeShape === ShapeType.TORUS ? 'bg-white/10 border-blue-500/50 text-blue-300' : 'border-white/5 hover:bg-white/5 text-gray-400'}`}
              >
                <div className="w-5 h-5 rounded-full border-2 border-current" />
                <span className="text-[10px]">Torus</span>
              </button>
            </div>
          </div>

          {/* Text Generator */}
          <div className="mt-auto">
             <label className="text-xs font-semibold text-gray-400 uppercase mb-3 block flex items-center gap-2">
              <Type size={14} className="text-yellow-400" /> Text to Particles
            </label>
            <form onSubmit={handleTextSubmit} className="flex gap-2">
              <input 
                type="text" 
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type anything..."
                maxLength={8}
                className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 transition-colors uppercase"
              />
              <button 
                type="submit"
                disabled={loading || !textInput}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Move size={18} />}
              </button>
            </form>
            <p className="text-[10px] text-gray-500 mt-2 leading-relaxed">
              Generates a 3D point cloud from text. Try short words like "AI" or "COOL".
            </p>
          </div>

        </div>
      </div>
      
    </div>
  );
};

export default App;