
import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { 
  UploadIcon, 
  CameraIcon, 
  DownloadIcon, 
  PlayIcon, 
  PauseIcon, 
  ImageIcon, 
  TrashIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon,
  ForwardIcon,
  BackwardIcon
} from './components/Icons';

interface CapturedFrame {
  id: string;
  url: string;
  timestamp: number;
}

const App: React.FC = () => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const [videoDuration, setVideoDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [flash, setFlash] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (file && file.type.startsWith('video/')) {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      const url = URL.createObjectURL(file);
      setVideoUrl(url);
      setFrames([]);
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [videoUrl]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  }, [handleFile]);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleCaptureFrame = useCallback(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');
        const newFrame: CapturedFrame = {
          id: crypto.randomUUID(),
          url: dataUrl,
          timestamp: video.currentTime
        };
        setFrames(prev => [newFrame, ...prev]);
        setFlash(true);
        setTimeout(() => setFlash(false), 150);
      }
    }
  }, []);

  const seek = useCallback((amount: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, Math.min(videoDuration, videoRef.current.currentTime + amount));
    }
  }, [videoDuration]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!videoUrl) return;
      
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          setIsPlaying(prev => !prev);
          break;
        case 'ArrowRight':
          e.preventDefault();
          seek(e.shiftKey ? 0.1 : 1);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          seek(e.shiftKey ? -0.1 : -1);
          break;
        case 'KeyC':
          e.preventDefault();
          handleCaptureFrame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [videoUrl, seek, handleCaptureFrame]);

  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.play().catch(() => setIsPlaying(false));
      else videoRef.current.pause();
    }
  }, [isPlaying]);

  const downloadFrame = (url: string, timestamp: number) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `frame-${timestamp.toFixed(2)}s.png`;
    link.click();
  };

  const removeFrame = (id: string) => {
    setFrames(prev => prev.filter(f => f.id !== id));
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans selection:bg-indigo-500/30">
      <div className="max-w-7xl mx-auto px-4 py-8 md:px-8">
        
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white flex items-center gap-3">
              <span className="bg-gradient-to-br from-indigo-400 to-sky-500 p-2 rounded-xl">
                <CameraIcon className="w-8 h-8 text-white" />
              </span>
              Frame<span className="text-indigo-400">Extract</span>
            </h1>
            <p className="text-slate-400 mt-1">Extraia momentos de alta fidelidade dos seus vídeos.</p>
          </div>
          
          {videoUrl && (
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-all flex items-center gap-2 text-sm font-semibold"
            >
              <UploadIcon className="w-4 h-4" />
              Trocar Vídeo
            </button>
          )}
        </header>

        {!videoUrl ? (
          <div 
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`
              relative group cursor-pointer border-2 border-dashed rounded-3xl p-12 md:p-24 
              transition-all duration-300 flex flex-col items-center justify-center text-center
              ${isDragging ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]' : 'border-slate-700 bg-slate-800/40 hover:border-slate-500 hover:bg-slate-800/60'}
            `}
          >
            <div className="bg-indigo-500/20 p-6 rounded-full mb-6 group-hover:scale-110 transition-transform">
              <UploadIcon className="w-12 h-12 text-indigo-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Selecione ou arraste um vídeo</h2>
            <p className="text-slate-400 max-w-sm">MP4, WebM ou MOV. Processamento totalmente local no seu navegador.</p>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} 
              className="hidden" 
              accept="video/*" 
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Player Principal */}
            <div className="lg:col-span-8 space-y-6">
              <div className="relative bg-black rounded-3xl overflow-hidden shadow-2xl border border-slate-800 aspect-video group">
                <video
                  ref={videoRef}
                  src={videoUrl}
                  onLoadedMetadata={() => setVideoDuration(videoRef.current?.duration || 0)}
                  onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime || 0)}
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-full h-full object-contain"
                />
                
                {/* Flash Effect */}
                <div className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-150 ${flash ? 'opacity-40' : 'opacity-0'}`} />

                {/* Overlays / Play Button */}
                {!isPlaying && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                    <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20">
                      <PlayIcon className="w-10 h-10 text-white translate-x-1" />
                    </div>
                  </div>
                )}
              </div>

              {/* Controles */}
              <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-6 shadow-xl">
                <div className="flex flex-col gap-6">
                  {/* Timeline */}
                  <div className="space-y-2">
                    <input
                      type="range"
                      min="0"
                      max={videoDuration}
                      step="0.01"
                      value={currentTime}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (videoRef.current) videoRef.current.currentTime = val;
                      }}
                      className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                    <div className="flex justify-between text-xs font-mono text-slate-500">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(videoDuration)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => seek(-1)} className="p-2 hover:bg-slate-700 rounded-lg transition-colors" title="Retroceder 1s">
                        <BackwardIcon className="w-5 h-5" />
                      </button>
                      <button onClick={() => seek(-0.1)} className="p-2 hover:bg-slate-700 rounded-lg transition-colors" title="Quadro anterior">
                        <ChevronLeftIcon className="w-5 h-5" />
                      </button>
                      
                      <button 
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="w-14 h-14 bg-indigo-500 hover:bg-indigo-600 rounded-2xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-500/25"
                      >
                        {isPlaying ? <PauseIcon className="w-6 h-6 text-white" /> : <PlayIcon className="w-6 h-6 text-white translate-x-0.5" />}
                      </button>

                      <button onClick={() => seek(0.1)} className="p-2 hover:bg-slate-700 rounded-lg transition-colors" title="Próximo quadro">
                        <ChevronRightIcon className="w-5 h-5" />
                      </button>
                      <button onClick={() => seek(1)} className="p-2 hover:bg-slate-700 rounded-lg transition-colors" title="Avançar 1s">
                        <ForwardIcon className="w-5 h-5" />
                      </button>
                    </div>

                    <button
                      onClick={handleCaptureFrame}
                      className="flex-1 sm:flex-none px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all hover:shadow-lg hover:shadow-emerald-500/20 active:scale-95"
                    >
                      <CameraIcon className="w-6 h-6" />
                      Capturar Frame (C)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Galeria Lateral */}
            <div className="lg:col-span-4 h-full">
              <div className="bg-slate-800/30 border border-slate-700 rounded-3xl p-6 flex flex-col max-h-[calc(100vh-12rem)]">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-indigo-400" />
                    Galeria
                    <span className="bg-slate-700 text-slate-300 text-xs px-2 py-0.5 rounded-full ml-1">
                      {frames.length}
                    </span>
                  </h3>
                </div>

                <div className="flex-grow overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                  {frames.length === 0 ? (
                    <div className="h-64 flex flex-col items-center justify-center text-center text-slate-500 border border-dashed border-slate-700 rounded-2xl">
                      <ImageIcon className="w-10 h-10 mb-3 opacity-20" />
                      <p className="text-sm px-4">Os frames capturados aparecerão aqui.</p>
                    </div>
                  ) : (
                    frames.map(frame => (
                      <div key={frame.id} className="group relative bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 p-2 transition-all hover:border-indigo-500/50 shadow-lg">
                        <img src={frame.url} className="w-full aspect-video object-cover rounded-xl" alt="Captured" />
                        <div className="mt-3 flex items-center justify-between px-1">
                          <span className="text-xs font-mono text-slate-400">{formatTime(frame.timestamp)}</span>
                          <div className="flex gap-1">
                            <button 
                              onClick={() => downloadFrame(frame.url, frame.timestamp)}
                              className="p-1.5 bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-400 rounded-lg transition-colors"
                              title="Baixar"
                            >
                              <DownloadIcon className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => removeFrame(frame.id)}
                              className="p-1.5 bg-slate-800 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors"
                              title="Remover"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {frames.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-slate-700">
                    <p className="text-xs text-center text-slate-500 italic">Dica: Use atalhos de teclado para maior agilidade.</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
      
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} 
        className="hidden" 
        accept="video/*" 
      />
    </div>
  );
};

export default App;
