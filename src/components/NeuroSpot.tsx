import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Play, RotateCcw, Plus, Trash2, Loader2, AlertCircle, CheckCircle2, Image as ImageIcon, Sparkles, Upload } from 'lucide-react';
import { NeuroSpotResult } from '../types';

interface BankItem {
  id: string;
  word: string;
  imageUrl: string;
  isSelected: boolean;
}

const INITIAL_BANK: BankItem[] = [
  { id: '1', word: 'CARRO', imageUrl: 'https://cdn-icons-png.flaticon.com/512/744/744465.png', isSelected: true },
  { id: '2', word: 'BOLA', imageUrl: 'https://cdn-icons-png.flaticon.com/512/53/53254.png', isSelected: true },
  { id: '3', word: 'PIPA', imageUrl: 'https://cdn-icons-png.flaticon.com/512/3232/3232675.png', isSelected: true },
  { id: '4', word: 'FERRAMENTA', imageUrl: 'https://cdn-icons-png.flaticon.com/512/3022/3022513.png', isSelected: true },
  { id: '5', word: 'CASA', imageUrl: 'https://cdn-icons-png.flaticon.com/512/619/619153.png', isSelected: true },
  { id: '6', word: 'ÁRVORE', imageUrl: 'https://cdn-icons-png.flaticon.com/512/489/489969.png', isSelected: true },
  { id: '7', word: 'GATO', imageUrl: 'https://cdn-icons-png.flaticon.com/512/616/616430.png', isSelected: true },
  { id: '8', word: 'CACHORRO', imageUrl: 'https://cdn-icons-png.flaticon.com/512/616/616408.png', isSelected: true },
];

export default function NeuroSpot() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [imageBank, setImageBank] = useState<BankItem[]>(INITIAL_BANK);
  const [newWord, setNewWord] = useState('');
  const [newImageUrl, setNewImageUrl] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [result, setResult] = useState<NeuroSpotResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detectedWords, setDetectedWords] = useState<Set<string>>(new Set());

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (result) {
      const detected = new Set(result.palavras_reconhecidas.map(m => m.palavra.toLowerCase()));
      setDetectedWords(detected);
    } else {
      setDetectedWords(new Set());
    }
  }, [result]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setError(null);
      setResult(null);
    } catch (err) {
      setError('Erro ao acessar microfone. Verifique as permissões.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setNewImageUrl(url);
    }
  };

  const addFigureToBank = () => {
    if (!newWord || !newImageUrl) {
      alert('Por favor, insira um significado e selecione uma imagem.');
      return;
    }

    const newItem: BankItem = {
      id: Date.now().toString(),
      word: newWord.toUpperCase(),
      imageUrl: newImageUrl,
      isSelected: false
    };

    setImageBank(prev => [...prev, newItem]);
    setNewWord('');
    setNewImageUrl(null);
  };

  const toggleItemSelection = (id: string) => {
    setImageBank(prev => prev.map(item => {
      if (item.id === id) {
        // Limit to 10 selected items
        const selectedCount = prev.filter(i => i.isSelected).length;
        if (!item.isSelected && selectedCount >= 10) {
          alert('Limite de 10 itens para o teste atingido.');
          return item;
        }
        return { ...item, isSelected: !item.isSelected };
      }
      return item;
    }));
  };

  const removeFigureFromBank = (id: string) => {
    setImageBank(prev => prev.filter(item => item.id !== id));
  };

  const evaluate = async () => {
    const selectedWords = imageBank.filter(i => i.isSelected).map(i => i.word.toLowerCase());
    if (!audioBlob || selectedWords.length === 0) return;

    setIsEvaluating(true);
    setError(null);

    const reader = new FileReader();
    reader.readAsDataURL(audioBlob);
    reader.onloadend = async () => {
      try {
        const base64Audio = (reader.result as string).split(',')[1];
        
        const response = await fetch('/api/evaluate-neurospot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetWords: selectedWords,
            base64Audio,
            mimeType: audioBlob.type,
            readingMethod: 'imagem'
          }),
        });

        if (!response.ok) {
          const errData = await response.json();
          let errorMessage = errData.error || 'Falha na avaliação';
          
          if (errorMessage.includes('GEMINI_API_KEY is not set') || errorMessage.includes('GEMINI_API_KEY não configurada')) {
            if (!errorMessage.startsWith('⚠️')) {
              errorMessage = '⚠️ ' + errorMessage;
            }
          }
          
          throw new Error(errorMessage);
        }

        const data: NeuroSpotResult = await response.json();
        setResult(data);
      } catch (err: any) {
        setError(err.message || 'Ocorreu um erro durante a avaliação.');
      } finally {
        setIsEvaluating(false);
      }
    };
  };

  const reset = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setResult(null);
    setError(null);
  };

  const selectedItems = imageBank.filter(i => i.isSelected);

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 font-sans bg-[#f7f8fa] min-h-screen">
      <div className="mb-12 text-center">
        <h1 className="text-4xl font-black text-gray-900 mb-2 tracking-tight">Modo Acolhimento Lexium</h1>
        <div className="w-12 h-1 bg-blue-600 mx-auto rounded-full" />
      </div>
      
      <div className="grid lg:grid-cols-4 gap-8">
        
        {/* SIDEBAR: BANCO DE IMAGENS */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 h-fit">
            <h2 className="text-xl font-bold text-gray-800 mb-1">Banco de Imagens</h2>
            <p className="text-[10px] text-gray-400 font-medium mb-6">Adicione figuras customizadas para o teste.</p>
            
            <div className="space-y-4">
              <input 
                type="text" 
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Significado (ex: Carro)"
                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-gray-100 transition-all font-medium text-gray-600 placeholder:text-gray-300"
              />
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-video border-2 border-dashed border-gray-100 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-all group relative overflow-hidden"
              >
                {newImageUrl ? (
                  <img src={newImageUrl} alt="Preview" className="w-full h-full object-contain p-2" />
                ) : (
                  <>
                    <Plus className="text-gray-300 group-hover:text-gray-400 mb-1" size={24} />
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Upload Imagem</span>
                  </>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  className="hidden" 
                  accept="image/*"
                />
              </div>

              <button 
                onClick={addFigureToBank}
                className="w-full py-4 bg-[#b5b8aa] text-white rounded-xl hover:bg-[#a5a89a] transition-all font-black text-xs uppercase tracking-widest shadow-sm"
              >
                ADICIONAR FIGURA
              </button>
            </div>
            
            <div className="mt-8">
              <h3 className="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mb-4">SELECIONE PARA O TESTE</h3>
              <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {imageBank.map(item => (
                  <div 
                    key={item.id}
                    onClick={() => toggleItemSelection(item.id)}
                    className={`relative p-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-center gap-2 group ${
                      item.isSelected 
                        ? 'bg-blue-50/50 border-blue-400 shadow-sm' 
                        : 'bg-white border-gray-100 hover:border-gray-200 shadow-xs'
                    }`}
                  >
                    <div className="w-12 h-12 flex items-center justify-center">
                      <img src={item.imageUrl} alt={item.word} className="w-full h-full object-contain" />
                    </div>
                    <span className={`text-[8px] font-black uppercase tracking-tighter ${item.isSelected ? 'text-blue-700' : 'text-gray-400'}`}>
                      {item.word}
                    </span>
                    <button 
                      onClick={(e) => { e.stopPropagation(); removeFigureFromBank(item.id); }}
                      className="absolute top-1 right-1 p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={10} />
                    </button>
                    {item.isSelected && (
                      <div className="absolute top-1 left-1 bg-blue-500 text-white rounded-full p-0.5 shadow-sm">
                        <CheckCircle2 size={10} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* MAIN AREA */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          
          {/* TOP: MODULO NEUROSPOT */}
          <div className="bg-white rounded-[40px] p-10 shadow-sm border border-gray-50 flex-1">
            <div className="mb-10">
              <h1 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Módulo Neuro+</h1>
              <p className="text-xs text-gray-400 font-medium max-w-2xl">
                Detector de palavras-alvo. Os itens selecionados abaixo serão os únicos monitorados pelo sistema.
              </p>
            </div>

            {selectedItems.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-6">
                <AnimatePresence>
                  {selectedItems.map((item) => {
                    const isDetected = detectedWords.has(item.word.toLowerCase());
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        layout
                        className={`relative aspect-square rounded-[32px] bg-gray-50/50 border-2 transition-all duration-500 flex flex-col items-center justify-center gap-4 ${
                          isDetected 
                            ? 'border-emerald-400 bg-emerald-50/30' 
                            : 'border-transparent'
                        }`}
                      >
                        <div className="w-20 h-20 bg-white rounded-3xl p-4 shadow-sm flex items-center justify-center">
                          <img src={item.imageUrl} alt={item.word} className="w-full h-full object-contain" />
                        </div>
                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDetected ? 'text-emerald-700' : 'text-gray-400'}`}>
                          {item.word}
                        </span>
                        
                        {isDetected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-2 -right-2 bg-emerald-500 text-white p-1.5 rounded-full shadow-lg"
                          >
                            <CheckCircle2 size={16} />
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center opacity-30">
                <ImageIcon size={48} className="text-gray-300 mb-4" />
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Nenhum item selecionado</p>
              </div>
            )}
            
            {error && (
              <div className="mt-8 p-6 bg-red-50 border border-red-100 rounded-3xl flex items-center gap-4 text-red-600">
                <AlertCircle size={20} />
                <span className="text-xs font-bold">{error}</span>
              </div>
            )}
          </div>

          {/* BOTTOM: DETECTION AREA */}
          <div className="bg-white rounded-[40px] p-10 shadow-sm border border-gray-50 flex flex-col items-center justify-center gap-6">
            {!audioUrl ? (
              <>
                <div className="text-center space-y-2">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Mic className="text-gray-300" size={32} />
                  </div>
                  <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">PRESSIONE PARA INICIAR A DETECÇÃO</h3>
                </div>
                
                <button 
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-xl relative ${
                    isRecording 
                      ? 'bg-red-500 text-white animate-pulse' 
                      : 'bg-[#5c614b] text-white hover:bg-[#4c513b]'
                  }`}
                >
                  <Mic size={32} />
                </button>
              </>
            ) : (
              <div className="w-full max-w-lg space-y-6 text-center">
                <audio src={audioUrl} controls className="w-full h-12" />
                <div className="flex gap-4">
                  <button 
                    onClick={reset}
                    className="flex-1 py-4 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-2xl font-black text-xs uppercase tracking-widest transition-all"
                  >
                    Reset
                  </button>
                  <button 
                    onClick={evaluate}
                    disabled={isEvaluating}
                    className="flex-[2] py-4 bg-[#5c614b] text-white hover:bg-[#4c513b] rounded-2xl font-black text-xs uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isEvaluating ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} fill="currentColor" />}
                    {isEvaluating ? 'ANALISANDO...' : 'INICIAR ANÁLISE'}
                  </button>
                </div>
              </div>
            )}

            {result && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full mt-6 p-8 bg-gray-900 rounded-[32px] text-white"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <Sparkles className="text-amber-400" size={20} />
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400">Resultado da IA</h3>
                  </div>
                  <div className="text-3xl font-black text-amber-400">
                    {result.resumo_deteccao.total_palavras_detectadas_com_sucesso}
                    <span className="text-[10px] text-gray-500 ml-2 font-bold">Acertos</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed italic opacity-80 border-t border-gray-800 pt-6">
                  {result.observacoes_adicionais}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {result.palavras_reconhecidas.map((match, idx) => (
                    <span key={idx} className="px-3 py-1.5 bg-gray-800 rounded-full text-[10px] font-black text-blue-400 uppercase tracking-widest border border-gray-700">
                      {match.palavra} • {(match.confianca * 100).toFixed(0)}%
                    </span>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
