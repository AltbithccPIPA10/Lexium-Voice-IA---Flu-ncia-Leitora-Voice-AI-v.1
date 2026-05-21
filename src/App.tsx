/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  MicOff, 
  Play, 
  RotateCcw, 
  CheckCircle2, 
  User, 
  BarChart3, 
  ChevronRight,
  TrendingUp,
  Type,
  Plus,
  Users,
  Search,
  ArrowLeft,
  GraduationCap,
  Pencil,
  Building2,
  Trash2,
  AlertCircle,
  Cloud,
  Lock,
  Unlock,
  Key
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Stage, StageResult, ReadingLevel, Classroom, Student, StudentEvolution } from './types.ts';
import { REPORT_CONTENT } from './reportContent';
import { uploadAudio, uploadReport } from './supabase';
import Login from './components/Login';
import NeuroSpot from './components/NeuroSpot';
import BulkImport from './components/BulkImport';

// Add speech recognition types for TS
interface SpeechRecognitionResult {
  [key: number]: {
    transcript: string;
  };
  isFinal: boolean;
}

interface SpeechRecognitionResultList {
  [key: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: any) => void;
  onend: () => void;
}

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

const STAGES: Stage[] = ['PALAVRAS 1', 'PALAVRAS 2', 'TEXTO'];
const TIMER_DURATION = 60;

const READING_LEVEL_LABELS: Record<ReadingLevel, string> = {
  'Fluente': 'Leitor Fluente',
  'Iniciante': 'Leitor Iniciante',
  'Nível 4': 'Nível 4',
  'Nível 3': 'Nível 3',
  'Nível 2': 'Nível 2',
  'Nível 1': 'Nível 1',
  'Não Avaliado': 'Não Avaliado'
};

type View = 'CLASSES' | 'ASSESSMENT' | 'EVOLUTION' | 'NEUROSPOT';

// --- COMPONENTS ---

function PrintReport({ 
  studentName, 
  results, 
  finalLevel, 
  schoolName 
}: { 
  studentName: string; 
  results: Record<Stage, StageResult | null>; 
  finalLevel: ReadingLevel;
  schoolName: string;
}) {
  const content = finalLevel !== 'Não Avaliado' ? REPORT_CONTENT[finalLevel] : null;

  if (!content) return null;

  return (
    <div className="hidden print:block p-12 bg-white min-h-screen font-sans text-gray-900">
      <Header />
      
      <div className="mt-12 mb-12">
        <div className="flex justify-between items-end border-b-2 border-gray-900 pb-6 mb-8">
          <div>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-2">Relatório de Fluidez Leitora</p>
            <h1 className="text-4xl font-black">{studentName}</h1>
            <p className="text-sm text-gray-500 mt-1">Escola: <span className="font-bold text-gray-900">{schoolName}</span></p>
          </div>
          <div className="text-right">
            <div className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-xl mb-2">
              {READING_LEVEL_LABELS[finalLevel]}
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Patamar de Desempenho</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-8 mb-12">
          {STAGES.map((stage) => (
            <div key={stage} className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">{stage}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black">{results[stage]?.wordCount || 0}</span>
                <span className="text-xs font-bold text-gray-400">ppm</span>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Transcrição</p>
                <p className="text-xs italic leading-relaxed text-gray-600">
                  "{results[stage]?.transcription || '---'}"
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-10">
          <section>
            <h2 className="text-lg font-black text-blue-600 uppercase tracking-wider mb-4 pb-2 border-b border-gray-100">
              {content.title}
            </h2>
            <div className="bg-gray-50 p-6 rounded-3xl">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">Perfil do Aluno</p>
              <p className="text-lg font-extrabold text-gray-900 mb-4 px-1">{content.profile}</p>
              <h3 className="text-sm font-black text-gray-900 mb-2 mt-6">1. Descrição do Desempenho:</h3>
              <p className="text-sm leading-relaxed text-gray-700">{content.description}</p>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-black text-gray-900 mb-6 uppercase tracking-widest">2. Indicadores de Fluência:</h3>
            <div className="grid gap-6">
              {content.indicators.map((ind, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 shrink-0" />
                  <div>
                    <span className="font-bold text-gray-900 block mb-1">{ind.label}:</span>
                    <p className="text-sm text-gray-600 leading-relaxed">{ind.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-black text-gray-900 mb-4 uppercase tracking-widest">3. {content.comprehensionTitle}:</h3>
            <p className="text-sm leading-relaxed text-gray-700 bg-gray-50 p-6 rounded-3xl italic">
              {content.comprehensionBody}
            </p>
          </section>

          <section>
            <h3 className="text-sm font-black text-gray-900 mb-4 uppercase tracking-widest">4. {content.conclusionTitle}:</h3>
            <div className="bg-blue-50/50 p-8 rounded-[32px] border border-blue-100/50">
              <ul className="space-y-3">
                {content.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-700 leading-relaxed font-semibold">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>

      <div className="mt-auto pt-12 border-t border-gray-100 flex justify-between items-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">
        <span>Dashboard de Intervenção Pedagógica • {new Date().toLocaleDateString('pt-BR')}</span>
        <span>Atibaia - SP</span>
      </div>

      <Footer />
    </div>
  );
}

function Modal({ 
  isOpen, 
  title, 
  value, 
  onClose, 
  onSave, 
  placeholder 
}: { 
  isOpen: boolean; 
  title: string; 
  value: string; 
  onClose: () => void; 
  onSave: (val: string) => void;
  placeholder?: string;
}) {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    if (isOpen) setLocalValue(value);
  }, [isOpen, value]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl border border-gray-100"
      >
        <h3 className="text-xl font-black text-gray-900 mb-6">{title}</h3>
        <input 
          autoFocus
          type="text"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          placeholder={placeholder}
          className="w-full p-4 bg-gray-50 border border-transparent focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 rounded-2xl transition-all outline-hidden text-gray-900 mb-8 font-semibold"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && localValue.trim()) onSave(localValue);
            if (e.key === 'Escape') onClose();
          }}
        />
        <div className="flex gap-4">
          <button 
            onClick={onClose}
            className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-2xl transition-all"
          >
            Cancelar
          </button>
          <button 
            onClick={() => localValue.trim() && onSave(localValue)}
            className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-100"
          >
            Salvar
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function Header({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full px-4 sm:px-6 lg:px-8 h-24 flex items-center justify-between bg-white border-b border-slate-200 ${className}`}>
      <div className="flex items-center w-40">
        <img 
          alt="Prefeitura da Estância de Atibaia" 
          src="/atibaia.png" 
          referrerPolicy="no-referrer"
          style={{ height: '85px', width: 'auto', objectFit: 'contain' }}
        />
      </div>
      <div className="flex flex-col justify-center flex-1 px-4 text-center">
        <div className="inline-flex flex-col items-center">
          <p style={{ fontFamily: 'sans-serif', fontSize: '14px', color: 'rgb(100, 116, 139)', letterSpacing: '1px', margin: '0px', fontWeight: '600' }}>
            PREFEITURA DA ESTÂNCIA DE ATIBAIA
          </p>
          <h1 style={{ fontFamily: 'sans-serif', fontSize: '28px', fontWeight: 'bold', color: 'rgb(30, 41, 59)', margin: '0px', lineHeight: '1.2' }}>
            Secretaria Municipal de Educação
          </h1>
          <p style={{ fontFamily: 'sans-serif', fontSize: '16px', color: 'rgb(71, 85, 105)', margin: '4px 0px 0px' }}>
            Dashboard de Intervenção Pedagógica — Ciclo Estratégico 2026
          </p>
        </div>
      </div>
      <div className="flex items-center justify-end w-48">
        <img 
          alt="Logo Lexium" 
          referrerPolicy="no-referrer" 
          className="h-20 md:h-28 w-auto object-contain transition-transform hover:scale-105" 
          src="/lexium.png" 
        />
      </div>
    </div>
  );
}

function Footer({ className = "" }: { className?: string }) {
  return (
    <div className={`container mx-auto px-6 lg:px-8 pb-12 grid grid-cols-1 md:grid-cols-[1fr_2fr_1fr] gap-8 items-center mt-12 ${className}`}>
      <div className="flex items-center justify-center md:justify-start">
        <img 
          alt="Altbit Logo" 
          className="h-14 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity" 
          referrerPolicy="no-referrer" 
          src="/logoaltbit.jpeg"
        />
      </div>
      <div className="text-center space-y-3 max-w-md mx-auto">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.1em] leading-relaxed">
          PIPA Voice AI: Tecnologia a serviço da equidade e da redução de desigualdades na alfabetização.
        </p>
        <div className="h-px w-12 bg-gray-200 mx-auto" />
        <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">
          Desenvolvido por HENRIQUE MORAIS © 2026 - vPlus
        </p>
      </div>
      <div className="flex items-center justify-center md:justify-end">
        <img 
          alt="HCC Logo" 
          className="h-10 w-auto opacity-70 hover:opacity-100 transition-opacity grayscale hover:grayscale-0" 
          src="/logo_empresa.png"
        />
      </div>
    </div>
  );
}

function EvolutionView({ 
  classrooms, 
  onBack,
  onUpdateEvolution 
}: { 
  classrooms: Classroom[]; 
  onBack: () => void;
  onUpdateEvolution: (classId: string, studentId: string, field: keyof StudentEvolution, value: ReadingLevel) => void;
}) {
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const selectedClass = classrooms.find(c => c.id === selectedClassId);

  const levels: ReadingLevel[] = ['Fluente', 'Iniciante', 'Nível 4', 'Nível 3', 'Nível 2', 'Nível 1', 'Não Avaliado'];
  
  const levelRank: Record<ReadingLevel, number> = {
    'Não Avaliado': 0,
    'Nível 1': 0,
    'Nível 2': 1,
    'Nível 3': 2,
    'Nível 4': 3,
    'Iniciante': 4,
    'Fluente': 5
  };

  const getEvolutionLabel = (from: ReadingLevel = 'Não Avaliado', to: ReadingLevel = 'Não Avaliado') => {
    if (from === 'Não Avaliado' || to === 'Não Avaliado') return null;
    
    const diff = levelRank[to] - levelRank[from];
    if (diff === 0) return { label: 'MANTEVE', color: 'text-slate-500 bg-slate-50 font-black' };
    if (diff < 0) return { label: 'ATENÇÃO', color: 'text-red-600 bg-red-50 font-black italic shadow-sm shadow-red-100' };
    if (diff === 1) return { label: 'AVANÇO PONTUAL', color: 'text-blue-500 bg-blue-50' };
    if (diff === 2) return { label: 'AVANÇO EXPRESSIVO', color: 'text-green-500 bg-green-50' };
    if (diff >= 3) return { label: 'AVANÇO EXCEPCIONAL', color: 'text-purple-500 bg-purple-50' };
    return null;
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans flex flex-col">
      <Header className="print:hidden" />
      <div className="flex-1 p-6 lg:p-12">
        <div className="max-w-7xl mx-auto">
          <header className="mb-12 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <button 
                  onClick={onBack}
                  className="p-2 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-gray-900 shadow-xs transition-all"
                >
                  <ArrowLeft size={20} />
                </button>
                <div className="p-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-100">
                  <TrendingUp size={24} />
                </div>
                <h1 className="text-3xl font-black text-gray-900 tracking-tight">Evolução dos Estudantes</h1>
              </div>
              <p className="text-gray-500">Monitore o progresso e registre as classificações externas.</p>
            </div>
          </header>

          {!selectedClassId ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {classrooms.map((cls) => (
                <button
                  key={cls.id}
                  onClick={() => setSelectedClassId(cls.id)}
                  className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-100 flex items-center justify-between group hover:border-blue-200 transition-all text-left"
                >
                  <div>
                    <h2 className="text-xl font-extrabold text-gray-900 mb-1">{cls.name}</h2>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{cls.students.length} Estudantes</p>
                  </div>
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <ChevronRight size={20} />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setSelectedClassId(null)}
                    className="p-2 bg-white border border-gray-200 rounded-xl text-gray-400 hover:text-gray-900 transition-all"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <h2 className="text-2xl font-black text-gray-900">{selectedClass?.name}</h2>
                </div>
                <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-xs font-black uppercase tracking-widest">
                  Tabela de Acompanhamento
                </span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50/50 border-b border-gray-100">
                      <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">Estudante</th>
                      <th className="px-4 py-5 text-[10px] font-black text-blue-700 uppercase tracking-widest text-center whitespace-nowrap">Entrada CAED</th>
                      <th className="px-4 py-5 text-[10px] font-black text-green-700 uppercase tracking-widest text-center whitespace-nowrap">Simulado 1</th>
                      <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center whitespace-nowrap">1° Evolução</th>
                      <th className="px-4 py-5 text-[10px] font-black text-green-700 uppercase tracking-widest text-center whitespace-nowrap">Simulado 2</th>
                      <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center whitespace-nowrap">2° Evolução</th>
                      <th className="px-4 py-5 text-[10px] font-black text-blue-700 uppercase tracking-widest text-center whitespace-nowrap">Saída CAED</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {selectedClass?.students.map((student) => {
                      const evo1 = getEvolutionLabel(student.evolution?.caedEntry, student.evolution?.simulated1);
                      const evo2 = getEvolutionLabel(student.evolution?.simulated2, student.evolution?.caedExit);
                      
                      return (
                        <tr key={student.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-8 py-4 sticky left-0 bg-white shadow-sm z-10 min-w-[200px]">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-[10px] font-black uppercase">
                                {student.name.charAt(0)}
                              </div>
                              <span className="font-bold text-gray-900">{student.name}</span>
                              {student.ethnicity && (
                                <span className={`px-1.5 py-0.5 rounded text-[8px] font-black tracking-widest ${
                                  student.ethnicity === 'PPI' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                                }`}>
                                  {student.ethnicity}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-4">
                            <select 
                              value={student.evolution?.caedEntry || 'Não Avaliado'}
                              onChange={(e) => onUpdateEvolution(selectedClass.id, student.id, 'caedEntry', e.target.value as ReadingLevel)}
                              className="w-full min-w-[140px] p-2 bg-white border border-gray-200 rounded-xl text-[10px] font-black text-blue-700 uppercase tracking-wider focus:ring-2 focus:ring-blue-500/20 outline-hidden transition-all text-center appearance-none"
                            >
                              {levels.map(level => (
                                <option key={level} value={level}>{READING_LEVEL_LABELS[level]}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-4">
                            <select 
                              value={student.evolution?.simulated1 || 'Não Avaliado'}
                              onChange={(e) => onUpdateEvolution(selectedClass.id, student.id, 'simulated1', e.target.value as ReadingLevel)}
                              className="w-full min-w-[140px] p-2 bg-gray-50 border border-gray-200 rounded-xl text-[10px] font-black text-green-700 uppercase tracking-wider focus:ring-2 focus:ring-green-500/20 outline-hidden transition-all text-center appearance-none"
                            >
                              {levels.map(level => (
                                <option key={level} value={level}>{READING_LEVEL_LABELS[level]}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-4 text-center">
                            {evo1 ? (
                              <span className={`px-2 py-1 rounded-lg text-[9px] font-black tracking-tighter whitespace-nowrap ${evo1.color}`}>
                                {evo1.label}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-gray-200">---</span>
                            )}
                          </td>
                          <td className="px-2 py-4">
                            <select 
                              value={student.evolution?.simulated2 || 'Não Avaliado'}
                              onChange={(e) => onUpdateEvolution(selectedClass.id, student.id, 'simulated2', e.target.value as ReadingLevel)}
                              className="w-full min-w-[140px] p-2 bg-gray-50 border border-gray-200 rounded-xl text-[10px] font-black text-green-700 uppercase tracking-wider focus:ring-2 focus:ring-green-500/20 outline-hidden transition-all text-center appearance-none"
                            >
                              {levels.map(level => (
                                <option key={level} value={level}>{READING_LEVEL_LABELS[level]}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-4 text-center">
                            {evo2 ? (
                              <span className={`px-2 py-1 rounded-lg text-[9px] font-black tracking-tighter whitespace-nowrap ${evo2.color}`}>
                                {evo2.label}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-gray-200">---</span>
                            )}
                          </td>
                          <td className="px-2 py-4">
                            <select 
                              value={student.evolution?.caedExit || 'Não Avaliado'}
                              onChange={(e) => onUpdateEvolution(selectedClass.id, student.id, 'caedExit', e.target.value as ReadingLevel)}
                              className="w-full min-w-[140px] p-2 bg-white border border-gray-200 rounded-xl text-[10px] font-black text-blue-700 uppercase tracking-wider focus:ring-2 focus:ring-blue-500/20 outline-hidden transition-all text-center appearance-none"
                            >
                              {levels.map(level => (
                                <option key={level} value={level}>{READING_LEVEL_LABELS[level]}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer className="print:hidden" />
    </div>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('pipa_auth') === 'true';
  });
  const [isBulkUnlocked, setIsBulkUnlocked] = useState(false);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [bulkPassword, setBulkPassword] = useState('');
  const [bulkPasswordError, setBulkPasswordError] = useState(false);
  
  const handleBulkUnlock = () => {
    if (bulkPassword === 'lexium2026') {
      setIsBulkUnlocked(true);
      setShowPasswordPrompt(false);
      setBulkPassword('');
      setBulkPasswordError(false);
    } else {
      setBulkPasswordError(true);
    }
  };

  const [currentView, setCurrentView] = useState<View>('CLASSES');
  const [schoolName, setSchoolName] = useState(() => {
    return localStorage.getItem('schoolName') || 'Minha Escola';
  });
  const [classrooms, setClassrooms] = useState<Classroom[]>(() => {
    const saved = localStorage.getItem('classrooms');
    if (saved) {
      try {
        let classes = JSON.parse(saved) as Classroom[];
        // Filter out 2° Ano C as requested
        return classes.filter(c => c.name !== '2° Ano C');
      } catch (e) {
        console.error('Error parsing classrooms', e);
      }
    }
    
    return [
      {
        id: '1',
        name: '2° Ano A',
        students: [
          { id: 'a1', name: 'Arthur Silva' },
          { id: 'a2', name: 'Alice Ferreira' },
          { id: 'a3', name: 'Bernardo Santos' },
          { id: 'a4', name: 'Beatriz Oliveira' },
          { id: 'a5', name: 'Caio Souza' },
          { id: 'a6', name: 'Clara Lima' },
          { id: 'a7', name: 'Davi Costa' },
          { id: 'a8', name: 'Daniela Rocha' },
          { id: 'a9', name: 'Enzo Mendes' },
          { id: 'a10', name: 'Emanuelly Alves' },
          { id: 'a11', name: 'Felipe Nascimento' },
          { id: 'a12', name: 'Fernanda Gomes' },
          { id: 'a13', name: 'Gabriel Barbosa' },
          { id: 'a14', name: 'Giovanna Martins' },
          { id: 'a15', name: 'Heitor Araujo' },
          { id: 'a16', name: 'Helena Cardoso' },
          { id: 'a17', name: 'Ian Ribeiro' },
          { id: 'a18', name: 'Isabela Teixeira' },
          { id: 'a19', name: 'João Carvalho' },
          { id: 'a20', name: 'Júlia Moreira' },
          { id: 'a21', name: 'Kaique Lopes' },
          { id: 'a22', name: 'Lorena Nunes' },
          { id: 'a23', name: 'Lucas Machado' },
          { id: 'a24', name: 'Luiza Vieira' },
          { id: 'a25', name: 'Matheus Cunha' },
          { id: 'a26', name: 'Manuela Cardoso' },
          { id: 'a27', name: 'Miguel Freitas' },
          { id: 'a28', name: 'Maya Rodrigues' },
          { id: 'a29', name: 'Nicolas Dias' },
          { id: 'a30', name: 'Nicole Farias' },
          { id: 'a31', name: 'Oliver Castro' },
        ]
      },
      {
        id: '2',
        name: '2° Ano B',
        students: [
          { id: 'b1', name: 'Pedro Henrique' },
          { id: 'b2', name: 'Patricia Sousa' },
          { id: 'b3', name: 'Rafael Neves' },
          { id: 'b4', name: 'Rebeca Paz' },
          { id: 'b5', name: 'Samuel Viana' },
          { id: 'b6', name: 'Sophia Cruz' },
          { id: 'b7', name: 'Tiago Antunes' },
          { id: 'b8', name: 'Thais Barros' },
          { id: 'b9', name: 'Uriel Borges' },
          { id: 'b10', name: 'Valentina Lima' },
          { id: 'b11', name: 'Victor Hugo' },
          { id: 'b12', name: 'Vitoria Regina' },
          { id: 'b13', name: 'Wesley Silva' },
          { id: 'b14', name: 'Yasmin Duarte' },
          { id: 'b15', name: 'Yuri Peixoto' },
          { id: 'b16', name: 'Zaqueu Lima' },
          { id: 'b17', name: 'Adriano Ramos' },
          { id: 'b18', name: 'Adriana Lima' },
          { id: 'b19', name: 'Bruno Fonseca' },
          { id: 'b20', name: 'Bruna Melo' },
          { id: 'b21', name: 'Carlos Eduardo' },
          { id: 'b22', name: 'Caroline Santos' },
          { id: 'b23', name: 'Daniel Augusto' },
          { id: 'b24', name: 'Debora Regina' },
          { id: 'b25', name: 'Eduardo Jorge' },
          { id: 'b26', name: 'Elaine Cristina' },
          { id: 'b27', name: 'Fabio Junior' },
          { id: 'b28', name: 'Fabiana Alves' },
          { id: 'b29', name: 'Gustavo Henrique' },
          { id: 'b30', name: 'Gisele Ferreira' },
          { id: 'b31', name: 'Hugo Leonardo' },
        ]
      }
    ];
  });

  const [studentName, setStudentName] = useState('');
  const [uploadStatus, setUploadStatus] = useState<{show: boolean, message: string}>({ show: false, message: '' });
  const [selectedClassroomName, setSelectedClassroomName] = useState('');
  const [classroomToDelete, setClassroomToDelete] = useState<string | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<{
    classId: string;
    studentId: string;
    studentName: string;
  } | null>(null);
  const [isStarted, setIsStarted] = useState(false);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TIMER_DURATION);
  const [transcription, setTranscription] = useState('');
  const [manualLevel, setManualLevel] = useState<ReadingLevel | null>(null);
  const [results, setResults] = useState<Record<Stage, StageResult | null>>({
    'PALAVRAS 1': null,
    'PALAVRAS 2': null,
    'TEXTO': null,
  });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const currentStage = STAGES[currentStageIndex];

  // Persist classes and school info
  useEffect(() => {
    localStorage.setItem('classrooms', JSON.stringify(classrooms));
  }, [classrooms]);

  useEffect(() => {
    localStorage.setItem('schoolName', schoolName);
  }, [schoolName]);

  // Initialize Speech Recognition once
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'pt-BR';

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const newText = Array.from(event.results)
          .map(result => result[0].transcript)
          .join(' ');
        setTranscription(newText);
      };

      recognition.onerror = (event: any) => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Sync recognition state with isRecording
  useEffect(() => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        // Recognition already started
      }
    } else {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
  }, [isRecording]);

  const calculateAutoLevel = (res: Record<Stage, StageResult | null>): ReadingLevel => {
    const p1 = res['PALAVRAS 1']?.wordCount ?? 0;
    const p2 = res['PALAVRAS 2']?.wordCount ?? 0;
    const text = res['TEXTO']?.wordCount ?? 0;
    const total = p1 + p2 + text;

    if (total < 3) return 'Nível 1';
    if (text > 95 && p1 > 55 && p2 > 40) return 'Fluente';
    if ((text >= 16 && text <= 95) || (p1 >= 16 && p1 <= 55)) return 'Iniciante';
    if ((text >= 6 && text <= 15) || (p1 >= 6 && p1 <= 15)) return 'Nível 4';
    if ((text === 5) || (p1 === 5)) return 'Nível 3';
    if ((text >= 3 && text <= 4) || (p1 >= 3 && p1 <= 4)) return 'Nível 2';
    return 'Nível 1';
  };

  const getFinalLevel = (): ReadingLevel => {
    if (manualLevel) return manualLevel;
    return calculateAutoLevel(results);
  };

  const countWords = (text: string) => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

  const startRecording = useCallback(async () => {
    if (!recognitionRef.current) {
      alert('Seu navegador não suporta reconhecimento de voz.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mpeg' });
        
        // Define path: MUNICIPALITY/CLASSROOM/STUDENT/STAGE_TIMESTAMP.mpeg
        const municipality = schoolName.toUpperCase().includes('ATIBAIA') ? 'ATIBAIA' : schoolName.toUpperCase().includes('SÃO CAETANO DO SUL') ? 'SAO_CAETANO_DO_SUL' : schoolName.split(' ')[0].toUpperCase();
        const timestamp = new Date().getTime();
        const path = `${municipality}/${selectedClassroomName}/${studentName}/${currentStage}_${timestamp}.mpeg`;
        
        try {
          await uploadAudio(audioBlob, path);
        } catch (err) {
          // Silent error in production to avoid console pollution
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
    } catch (err) {
      alert('Não foi possível acessar o microfone.');
      return;
    }

    if (timerRef.current) clearInterval(timerRef.current);
    setTranscription('');
    setTimeLeft(TIMER_DURATION);
    setIsRecording(true);
    
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setIsRecording(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [schoolName, selectedClassroomName, studentName, currentStage]);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const saveResult = () => {
    const wordCount = countWords(transcription);
    setResults(prev => ({
      ...prev,
      [currentStage]: { wordCount, transcription }
    }));
  };

  const handleNextStage = () => {
    if (currentStageIndex < STAGES.length - 1) {
      setCurrentStageIndex(currentStageIndex + 1);
      setTranscription('');
      setTimeLeft(TIMER_DURATION);
    } else {
      setIsStarted(false);
    }
  };

  const resetStage = () => {
    stopRecording();
    setTranscription('');
    setTimeLeft(TIMER_DURATION);
  };

  const startAssessment = (studentName: string, className: string) => {
    setStudentName(studentName);
    setSelectedClassroomName(className);
    setResults({ 'PALAVRAS 1': null, 'PALAVRAS 2': null, 'TEXTO': null });
    setTranscription('');
    setTimeLeft(TIMER_DURATION);
    setIsRecording(false);
    setCurrentStageIndex(0);
    setManualLevel(null);
    setCurrentView('ASSESSMENT');
    setIsStarted(true);
  };

  const updateStudentEvolution = (classId: string, studentId: string, field: keyof StudentEvolution, value: ReadingLevel) => {
    setClassrooms(prev => prev.map(cls => {
      if (cls.id === classId) {
        return {
          ...cls,
          students: cls.students.map(std => {
            if (std.id === studentId) {
              return {
                ...std,
                evolution: {
                  caedEntry: 'Não Avaliado',
                  simulated1: 'Não Avaliado',
                  simulated2: 'Não Avaliado',
                  caedExit: 'Não Avaliado',
                  ...(std.evolution || {}),
                  [field]: value
                }
              };
            }
            return std;
          })
        };
      }
      return cls;
    }));
  };

  const deleteClassroom = (id: string) => {
    setClassrooms(classrooms.filter(c => c.id !== id));
  };

  const addClassroom = (name: string) => {
    const newClass: Classroom = {
      id: Date.now().toString(),
      name,
      students: []
    };
    setClassrooms([...classrooms, newClass]);
  };

  const addStudent = (classId: string, name: string) => {
    setClassrooms(classrooms.map(c => {
      if (c.id === classId) {
        return {
          ...c,
          students: [...c.students, { id: Date.now().toString(), name }]
        }
      }
      return c;
    }));
  };

  const renameClassroom = (id: string, newName: string) => {
    setClassrooms(classrooms.map(c => c.id === id ? { ...c, name: newName } : c));
  };

  const renameStudent = (classId: string, studentId: string, newName: string) => {
    setClassrooms(classrooms.map(c => {
      if (c.id === classId) {
        return {
          ...c,
          students: c.students.map(s => s.id === studentId ? { ...s, name: newName } : s)
        };
      }
      return c;
    }));
  };
  const deleteStudent = (classId: string, studentId: string) => {
    setClassrooms(prev => prev.map(cls => {
      if (cls.id === classId) {
        return {
          ...cls,
          students: cls.students.filter(s => s.id !== studentId)
        };
      }
      return cls;
    }));
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
    localStorage.setItem('pipa_auth', 'true');
  };

  const handleBulkImport = (results: { className: string; students: string[] }[]) => {
    setClassrooms(prev => {
      let updated = JSON.parse(JSON.stringify(prev)) as Classroom[];
      results.forEach(res => {
        // Try to find exact match or close match for class name
        let cls = updated.find(c => c.name.trim().toUpperCase() === res.className.trim().toUpperCase());
        
        if (!cls) {
          cls = { id: Date.now().toString() + Math.random(), name: res.className.trim(), students: [] };
          updated.push(cls);
        }

        res.students.forEach(stdName => {
          if (stdName.trim().length > 0 && !cls!.students.find(s => s.name.trim().toUpperCase() === stdName.trim().toUpperCase())) {
            cls!.students.push({ 
              id: Date.now().toString() + Math.random(), 
              name: stdName.trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') 
            });
          }
        });
      });
      return updated;
    });
    setUploadStatus({ show: true, message: 'Dados importados com sucesso!' });
    setTimeout(() => setUploadStatus({ show: false, message: '' }), 3000);
  };

  const toggleStudentEthnicity = (classId: string, studentId: string, ethnicity: 'PPI' | 'BA') => {
    setClassrooms(prev => prev.map(cls => {
      if (cls.id === classId) {
        return {
          ...cls,
          students: cls.students.map(std => {
            if (std.id === studentId) {
              return { ...std, ethnicity: std.ethnicity === ethnicity ? undefined : ethnicity };
            }
            return std;
          })
        };
      }
      return cls;
    }));
  };

  const [showGlobalVAARAlert, setShowGlobalVAARAlert] = useState(false);
  const [activeAlertClassId, setActiveAlertClassId] = useState<string | null>(null);

  const getEquityAlert = (cls: Classroom) => {
    const ppiStudents = cls.students.filter(s => s.ethnicity === 'PPI');
    const baStudents = cls.students.filter(s => s.ethnicity === 'BA');

    if (ppiStudents.length === 0 || baStudents.length === 0) return null;

    const getStudentLevel = (s: Student): ReadingLevel => {
      if (s.finalLevel && s.finalLevel !== 'Não Avaliado') return s.finalLevel;
      if (s.evolution?.caedExit && s.evolution.caedExit !== 'Não Avaliado') return s.evolution.caedExit;
      if (s.evolution?.simulated2 && s.evolution.simulated2 !== 'Não Avaliado') return s.evolution.simulated2;
      if (s.evolution?.simulated1 && s.evolution.simulated1 !== 'Não Avaliado') return s.evolution.simulated1;
      if (s.evolution?.caedEntry && s.evolution.caedEntry !== 'Não Avaliado') return s.evolution.caedEntry;
      return 'Não Avaliado';
    };

    const isLeitor = (level: ReadingLevel) => ['Iniciante', 'Fluente'].includes(level);
    const isPreLeitor = (level: ReadingLevel) => ['Nível 1', 'Nível 2', 'Nível 3', 'Nível 4'].includes(level);

    const calculateMetrics = (students: Student[]) => {
      const assessed = students.filter(s => getStudentLevel(s) !== 'Não Avaliado');
      if (assessed.length === 0) return null;

      const leitoresCount = assessed.filter(s => isLeitor(getStudentLevel(s))).length;
      const preLeitoresCount = assessed.filter(s => isPreLeitor(getStudentLevel(s))).length;

      return {
        total: assessed.length,
        leitoresPercent: (leitoresCount / assessed.length) * 100,
        preLeitoresPercent: (preLeitoresCount / assessed.length) * 100,
      };
    };

    const ppiMetrics = calculateMetrics(ppiStudents);
    const baMetrics = calculateMetrics(baStudents);

    if (!ppiMetrics || !baMetrics) return null;

    // Trigger criteria:
    // 1. PPI Leitores % < BA Leitores % by more than 15%
    // 2. PPI Pre-Leitores % is excessive (> 60%)
    const disparity = baMetrics.leitoresPercent - ppiMetrics.leitoresPercent;
    const excessiveConcentration = ppiMetrics.preLeitoresPercent > 60;

    if (disparity > 15 || excessiveConcentration) {
      return {
        message: excessiveConcentration 
          ? 'Concentração excessiva de alunos PPI em níveis pré-leitores.' 
          : 'Disparidade de desempenho entre grupos PPI e BA.',
        ppiMetrics,
        baMetrics,
        isExcessive: excessiveConcentration,
        disparity
      };
    }

    return null;
  };

  // Effect to trigger global alert when an equity issue is detected for a class
  useEffect(() => {
    if (currentView === 'CLASSES') {
      const problematicClass = classrooms.find(cls => getEquityAlert(cls) !== null);
      if (problematicClass && !activeAlertClassId) {
        setActiveAlertClassId(problematicClass.id);
        setShowGlobalVAARAlert(true);
        setTimeout(() => setShowGlobalVAARAlert(false), 3000);
      }
    }
  }, [classrooms, currentView]);

  const toggleStudentFlag = (classId: string, studentId: string, flag: 'bf' | 'nee') => {
    setClassrooms(prev => prev.map(cls => {
      if (cls.id === classId) {
        return {
          ...cls,
          students: cls.students.map(std => {
            if (std.id === studentId) {
              return { ...std, [flag]: !std[flag] };
            }
            return std;
          })
        };
      }
      return cls;
    }));
  };

  const updateStudentAssessment = (classId: string, studentId: string, assessmentResults: Record<Stage, number | null>, finalLevel: ReadingLevel) => {
    setClassrooms(prev => prev.map(cls => {
      if (cls.id === classId) {
        return {
          ...cls,
          students: cls.students.map(std => {
            if (std.id === studentId) {
              return {
                ...std,
                assessmentResults,
                finalLevel
              };
            }
            return std;
          })
        };
      }
      return cls;
    }));
  };

  const handlePrintClassReport = (cls: Classroom) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Relatório de Turma - ${cls.name}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
          body { font-family: 'Inter', sans-serif; padding: 40px; color: #1a1a1a; line-height: 1.5; }
          .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; border-bottom: 2px solid #f3f4f6; padding-bottom: 20px; }
          .logos { display: flex; align-items: center; gap: 24px; }
          .logo-img { height: 75px; width: auto; object-fit: contain; }
          .info { text-align: right; }
          .info h1 { margin: 0; font-size: 18px; font-weight: 900; color: #111827; letter-spacing: -0.025em; }
          .info p { margin: 4px 0 0; font-size: 11px; color: #6b7280; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
          table { width: 100%; border-collapse: collapse; margin-top: 30px; border: 1px solid #e5e7eb; }
          th, td { border: 1px solid #e5e7eb; padding: 12px 16px; text-align: left; font-size: 11px; }
          th { background-color: #f9fafb; font-weight: 900; text-transform: uppercase; letter-spacing: 0.05em; color: #374151; }
          tr:nth-child(even) { background-color: #fcfcfc; }
          .student-name { font-weight: 700; color: #111827; font-size: 12px; }
          .level-badge { 
            font-weight: 900; 
            text-transform: uppercase; 
            font-size: 9px; 
            padding: 4px 8px;
            border-radius: 6px;
            background: #f3f4f6;
            color: #4b5563;
          }
          .footer { margin-top: 60px; display: flex; justify-content: space-between; align-items: flex-end; }
          .signature { border-top: 1.5px solid #111827; width: 280px; text-align: center; font-size: 10px; font-weight: 800; padding-top: 8px; text-transform: uppercase; color: #111827; }
          .system-info { font-size: 9px; color: #9ca3af; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
          @media print {
            body { padding: 20px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logos">
            <img src="/lexium.png" class="logo-img" />
            <img src="/logoaltbit.jpeg" class="logo-img" />
          </div>
          <div class="info">
            <h1>MAPA DE DESEMPENHO DA TURMA</h1>
            <p>Escola: ${schoolName}</p>
            <p>Turma: ${cls.name}</p>
            <p>Emissão: ${new Date().toLocaleDateString('pt-BR')}</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 40%">Estudante</th>
              <th style="text-align: center">Palavras 1</th>
              <th style="text-align: center">Palavras 2</th>
              <th style="text-align: center">Texto</th>
              <th style="text-align: center">Classificação</th>
            </tr>
          </thead>
          <tbody>
            ${cls.students.map(s => `
              <tr>
                <td class="student-name">${s.name}</td>
                <td style="text-align: center; font-weight: 700; font-family: monospace;">${s.assessmentResults?.['PALAVRAS 1'] ?? '---'}</td>
                <td style="text-align: center; font-weight: 700; font-family: monospace;">${s.assessmentResults?.['PALAVRAS 2'] ?? '---'}</td>
                <td style="text-align: center; font-weight: 700; font-family: monospace;">${s.assessmentResults?.['TEXTO'] ?? '---'}</td>
                <td style="text-align: center"><span class="level-badge">${s.finalLevel ? READING_LEVEL_LABELS[s.finalLevel] : 'Não Avaliado'}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          <div class="system-info">
            PIPA Voice AI • Tecnologia Educacional Atibaia
          </div>
          <div class="signature">
            Assinatura do Coordenador Pedagógico
          </div>
        </div>

        <script>
          window.onload = () => {
            setTimeout(() => {
              window.print();
            }, 500);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleFinalizeClassroom = async (cls: Classroom) => {
    try {
      const doc = new jsPDF();
      
      // Basic PDF Content
      doc.setFontSize(22);
      doc.setTextColor(30, 41, 59);
      doc.text("MAPA DE DESEMPENHO DA TURMA", 20, 20);
      
      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139);
      doc.text(`Escola: ${schoolName}`, 20, 35);
      doc.text(`Turma: ${cls.name}`, 20, 45);
      doc.text(`Emissão: ${new Date().toLocaleDateString('pt-BR')}`, 20, 55);
      
      // Table Header
      let y = 75;
      doc.setFillColor(249, 250, 251);
      doc.rect(20, y - 5, 170, 10, 'F');
      doc.setFontSize(10);
      doc.setTextColor(55, 65, 81);
      doc.text("Estudante", 25, y);
      doc.text("P1", 100, y);
      doc.text("P2", 120, y);
      doc.text("Texto", 140, y);
      doc.text("Nível", 165, y);
      
      y += 15;
      
      // Table Rows
      cls.students.forEach((s, i) => {
        if (y > 270) {
          doc.addPage();
          y = 30;
        }
        doc.setFontSize(9);
        doc.text(s.name.substring(0, 35), 25, y);
        doc.text(String(s.assessmentResults?.['PALAVRAS 1'] ?? '---'), 100, y);
        doc.text(String(s.assessmentResults?.['PALAVRAS 2'] ?? '---'), 120, y);
        doc.text(String(s.assessmentResults?.['TEXTO'] ?? '---'), 140, y);
        doc.text(s.finalLevel ? READING_LEVEL_LABELS[s.finalLevel] : 'N/A', 165, y);
        y += 10;
      });

      const pdfBlob = doc.output('blob');
      
      const year = new Date().getFullYear();
      const month = String(new Date().getMonth() + 1).padStart(2, '0');
      const schoolEncoded = schoolName.replace(/\s+/g, '_').toUpperCase();
      const classEncoded = cls.name.replace(/\s+/g, '_').toUpperCase();
      const path = `${schoolEncoded}/${year}/${month}/${classEncoded}_relatorio.pdf`;

      setUploadStatus({ show: true, message: 'Processando arquivamento na nuvem...' });
      
      setTimeout(async () => {
        try {
          await uploadReport(pdfBlob, path);
          setUploadStatus({ show: true, message: 'Arquivo PDF arquivado com sucesso na nuvem LExium.' });
          setTimeout(() => setUploadStatus({ show: false, message: '' }), 5000);
        } catch (err) {
          console.error("Upload error", err);
          setUploadStatus({ show: true, message: 'Erro ao arquivar PDF.' });
          setTimeout(() => setUploadStatus({ show: false, message: '' }), 3000);
        }
      }, 500);

    } catch (error) {
      console.error("PDF Error", error);
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [editingItem, setEditingItem] = useState<{
    type: 'SCHOOL' | 'CLASS' | 'STUDENT' | 'NEW_CLASS' | 'NEW_STUDENT';
    classId?: string;
    studentId?: string;
    title: string;
    initialValue: string;
  } | null>(null);

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  const handleSaveEdit = (value: string) => {
    if (!editingItem) return;

    switch (editingItem.type) {
      case 'SCHOOL':
        setSchoolName(value);
        break;
      case 'CLASS':
        if (editingItem.classId) renameClassroom(editingItem.classId, value);
        break;
      case 'STUDENT':
        if (editingItem.classId && editingItem.studentId) renameStudent(editingItem.classId, editingItem.studentId, value);
        break;
      case 'NEW_CLASS':
        addClassroom(value);
        break;
      case 'NEW_STUDENT':
        if (editingItem.classId) addStudent(editingItem.classId, value);
        break;
    }
    setEditingItem(null);
  };

  // --- RENDERING HELPERS ---

  if (currentView === 'NEUROSPOT') {
    return (
      <div className="min-h-screen bg-[#F8F9FA] font-sans flex flex-col">
        <Header className="print:hidden" />
        <div className="bg-white border-b border-gray-100 px-8 py-3 flex gap-4">
          <button 
            onClick={() => setCurrentView('CLASSES')}
            className="px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-blue-600 transition-all"
          >
            Dashboard
          </button>
          <button 
            className="px-4 py-2 text-xs font-black uppercase tracking-widest text-blue-600 border-b-2 border-blue-600"
          >
            Modo Acolhimento
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NeuroSpot />
        </div>
        <Footer className="print:hidden" />
      </div>
    );
  }

  if (currentView === 'EVOLUTION') {
    return (
      <EvolutionView 
        classrooms={classrooms} 
        onBack={() => setCurrentView('CLASSES')}
        onUpdateEvolution={updateStudentEvolution}
      />
    );
  }

  if (currentView === 'CLASSES') {
    return (
      <div className="min-h-screen bg-[#F8F9FA] font-sans flex flex-col">
        {/* Global VAAR Alert Overlay (Phase 1) */}
        <AnimatePresence>
          {showGlobalVAARAlert && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                layoutId={`equity-alert-${activeAlertClassId}`}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ 
                  opacity: 0, 
                  scale: 0.2,
                  y: 200,
                  transition: { duration: 0.6, ease: "anticipate" }
                }}
                className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl border-4 border-red-500 text-center relative overflow-hidden"
              >
                <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-xl font-black text-red-600 mb-2 uppercase tracking-tighter">ATENÇÃO</h3>
                <div className="bg-red-600 text-white px-4 py-2 rounded-xl inline-block mb-6 shadow-lg">
                  <span className="text-sm font-black uppercase tracking-widest leading-none block">
                    Condicionalidade 3 VAAR
                  </span>
                </div>
                <p className="text-gray-500 mb-2 text-xs font-bold leading-relaxed uppercase tracking-widest">
                  Monitoramento de Equidade Racial
                </p>
                <p className="text-[10px] text-gray-400 font-medium">
                  Desempenho Escolar em análise...
                </p>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <Header className="print:hidden" />
        <div className="bg-white border-b border-gray-100 px-8 py-3 flex items-center justify-between">
          <div className="flex gap-4">
            <button 
              className="px-4 py-2 text-xs font-black uppercase tracking-widest text-blue-600 border-b-2 border-blue-600"
            >
              Dashboard
            </button>
            <button 
              onClick={() => setCurrentView('NEUROSPOT')}
              className="px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-blue-600 transition-all"
            >
              Modo Acolhimento
            </button>
          </div>
          
          <button 
            onClick={() => isBulkUnlocked ? setIsBulkUnlocked(false) : setShowPasswordPrompt(true)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              isBulkUnlocked 
                ? 'bg-blue-50 text-blue-600 hover:bg-blue-100' 
                : 'bg-gray-50 text-gray-400 hover:text-gray-600 hover:bg-gray-100'
            }`}
          >
            {isBulkUnlocked ? <Unlock size={14} /> : <Lock size={14} />}
            {isBulkUnlocked ? 'Bloquear Importação' : 'Importação Lote'}
          </button>
        </div>

        <AnimatePresence>
          {showPasswordPrompt && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white rounded-[32px] p-8 w-full max-w-sm shadow-2xl border border-gray-100"
              >
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Key size={24} />
                </div>
                <h3 className="text-lg font-black text-center text-gray-900 mb-2 uppercase tracking-tight">Acesso Restrito</h3>
                <p className="text-center text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-6">Insira a senha de importação</p>
                
                <input 
                  autoFocus
                  type="password"
                  value={bulkPassword}
                  onChange={(e) => {
                    setBulkPassword(e.target.value);
                    setBulkPasswordError(false);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleBulkUnlock()}
                  placeholder="Senha de acesso"
                  className={`w-full p-4 bg-gray-50 border ${bulkPasswordError ? 'border-red-200 bg-red-50' : 'border-transparent'} focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 rounded-2xl transition-all outline-hidden text-center text-sm font-bold mb-4`}
                />
                
                {bulkPasswordError && (
                  <p className="text-[9px] text-red-500 font-black text-center uppercase tracking-widest mb-4">Senha Incorreta</p>
                )}

                <div className="flex gap-3">
                  <button 
                    onClick={() => {
                      setShowPasswordPrompt(false);
                      setBulkPassword('');
                      setBulkPasswordError(false);
                    }}
                    className="flex-1 py-3.5 bg-gray-100 text-gray-500 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-200 transition-all"
                  >
                    Sair
                  </button>
                  <button 
                    onClick={handleBulkUnlock}
                    className="flex-1 py-3.5 bg-gray-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-800 shadow-lg shadow-gray-200 transition-all"
                  >
                    Acessar
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <div className="flex-1 p-6 lg:p-12 overflow-y-auto">
          <div className="max-w-(--breakpoint-2xl) mx-auto">
            <div className={`flex flex-col lg:grid ${isBulkUnlocked ? 'lg:grid-cols-[280px_1fr]' : 'lg:grid-cols-1'} gap-12 items-start transition-all duration-500`}>
              {/* Sidebar: Bulk Import */}
              {isBulkUnlocked && (
                <aside className="w-full lg:w-[280px] shrink-0">
                  <BulkImport onImport={handleBulkImport} />
                </aside>
              )}

              <div className="flex-1 w-full min-w-0">
                {/* School Header */}
                <div className="mb-12 p-8 bg-white rounded-[40px] border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center shrink-0">
                      <Building2 size={32} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Instituição de Ensino</p>
                      <div className="flex items-center gap-2 group">
                        <h2 className="text-2xl font-black text-gray-900 tracking-tight">{schoolName}</h2>
                        <button 
                          onClick={() => setEditingItem({
                            type: 'SCHOOL',
                            title: 'Nome da Escola',
                            initialValue: schoolName
                          })}
                          className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all active:scale-95"
                        >
                          <Pencil size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

            <header className="mb-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-100">
                    <GraduationCap size={24} />
                  </div>
                  <h1 className="text-3xl font-black text-gray-900 tracking-tight">Gestão Escolar</h1>
                </div>
                <div className="flex items-center gap-4 mt-4">
                  <button 
                    onClick={() => setCurrentView('CLASSES')}
                    className="pb-2 border-b-2 border-blue-600 text-blue-600 font-bold text-sm tracking-widest uppercase"
                  >
                    Turmas
                  </button>
                  <button 
                    onClick={() => setCurrentView('EVOLUTION')}
                    className="pb-2 border-b-2 border-transparent text-gray-400 hover:text-gray-600 font-bold text-sm tracking-widest uppercase transition-all"
                  >
                    Evolução
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative hidden sm:block">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Buscar aluno..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-12 pr-4 py-3 bg-white border border-gray-100 rounded-2xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-hidden transition-all shadow-xs w-64"
                  />
                </div>
                <button 
                  onClick={() => setEditingItem({
                    type: 'NEW_CLASS',
                    title: 'Nova Turma',
                    initialValue: ''
                  })}
                  className="px-6 py-3 bg-gray-900 text-white font-bold rounded-2xl flex items-center gap-2 hover:bg-black transition-all shadow-lg shadow-gray-200"
                >
                  <Plus size={18} />
                  Nova Turma
                </button>
              </div>
            </header>

            {/* Sub-header Legend */}
            <div className="mb-8 flex flex-wrap items-center gap-6 p-6 bg-white rounded-[32px] border border-gray-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-[10px] font-black border border-blue-100 shadow-sm shrink-0">BF</div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-gray-900 leading-tight">Bolsa Família</span>
                  <span className="text-[9px] font-medium text-gray-400 uppercase tracking-tighter">Indicador Socioeconômico</span>
                </div>
              </div>
              <div className="w-px h-8 bg-gray-100 hidden md:block" />
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center text-[10px] font-black border border-orange-100 shadow-sm shrink-0">NEE</div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-gray-900 leading-tight">Neurodivergente</span>
                  <span className="text-[9px] font-medium text-gray-400 uppercase tracking-tighter">Nec. Educacionais Especiais</span>
                </div>
              </div>
              <div className="w-px h-8 bg-gray-100 hidden md:block" />
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-[10px] font-black border border-emerald-100 shadow-sm shrink-0">PPI</div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-gray-900 leading-tight">Cor/Etnia</span>
                  <span className="text-[9px] font-medium text-gray-400 uppercase tracking-tighter">Preto, Pardo, Indígena</span>
                </div>
              </div>
              <div className="w-px h-8 bg-gray-100 hidden md:block" />
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-black border border-indigo-100 shadow-sm shrink-0">BA</div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-gray-900 leading-tight">Cor/Etnia</span>
                  <span className="text-[9px] font-medium text-gray-400 uppercase tracking-tighter">Branco, Amarelo</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {classrooms.map((cls) => {
                const filteredStudents = cls.students.filter(s => 
                  s.name.toLowerCase().includes(searchTerm.toLowerCase())
                );

                const bfCount = cls.students.filter(s => s.bf).length;
                const isVulnerable = cls.students.length > 0 && (bfCount / cls.students.length) > 0.3;
                const neeStudents = cls.students.filter(s => s.nee);
                const equityAlert = getEquityAlert(cls);

                return (
                  <motion.div 
                    key={cls.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-100 flex flex-col h-full group/card"
                  >
                    <div className="flex items-start gap-4 mb-6">
                      <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl shrink-0 shadow-sm border border-blue-100/50">
                        <Users size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <h2 className="text-xl font-extrabold text-gray-900 leading-tight tracking-tight">{cls.name}</h2>
                            <button 
                              onClick={() => setEditingItem({
                                type: 'CLASS',
                                classId: cls.id,
                                title: 'Renomear Turma',
                                initialValue: cls.name
                              })}
                              className="shrink-0 p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all active:scale-95"
                            >
                              <Pencil size={14} />
                            </button>
                          </div>
                          
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFinalizeClassroom(cls);
                            }}
                            className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-xl transition-all font-black text-[9px] uppercase tracking-widest border border-blue-100/50"
                          >
                            <Cloud size={12} />
                            Finalizar
                          </button>

                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePrintClassReport(cls);
                            }}
                            className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-600 hover:text-white rounded-xl transition-all font-black text-[9px] uppercase tracking-widest border border-green-100/50"
                          >
                            <BarChart3 size={12} />
                            Relatório
                          </button>

                          {equityAlert && (
                            <div className="group relative shrink-0">
                              <motion.div 
                                layoutId={`equity-alert-${cls.id}`}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 rounded-xl border border-red-100/50 shadow-sm cursor-help"
                              >
                                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                                <span className="font-black text-[9px] uppercase tracking-widest whitespace-nowrap">VAAR</span>
                              </motion.div>
                              <div className="absolute bottom-full right-0 mb-2 w-72 p-5 bg-gray-900 text-white text-[10px] rounded-[24px] opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-50 shadow-2xl border border-white/10 translate-y-2 group-hover:translate-y-0">
                                <div className="flex items-center gap-2 mb-3">
                                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                                  <p className="font-black text-red-400 uppercase tracking-widest">Condicionalidade 3 - VAAR</p>
                                </div>
                                <p className="font-medium leading-relaxed opacity-80 mb-4 italic">
                                  {equityAlert.isExcessive 
                                    ? "Concentração desproporcional de estudantes PPI em níveis pré-leitores detectada." 
                                    : "Disparidade estatística significativa entre os grupos PPI e BA."}
                                </p>
                                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                                  <div className="space-y-1">
                                    <p className="text-gray-500 uppercase font-black text-[8px]">Grupo PPI</p>
                                    <p className="text-sm font-black">{equityAlert.ppiMetrics.leitoresPercent.toFixed(0)}% Leitores</p>
                                    <p className="text-[9px] text-red-400 font-bold">{equityAlert.ppiMetrics.preLeitoresPercent.toFixed(0)}% Pré-Leit</p>
                                  </div>
                                  <div className="space-y-1">
                                    <p className="text-gray-500 uppercase font-black text-[8px]">Grupo BA</p>
                                    <p className="text-sm font-black">{equityAlert.baMetrics.leitoresPercent.toFixed(0)}% Leitores</p>
                                    <p className="text-[9px] text-gray-400 font-bold">{equityAlert.baMetrics.preLeitoresPercent.toFixed(0)}% Pré-Leit</p>
                                  </div>
                                </div>
                                <div className="mt-4 p-3 bg-white/5 rounded-xl text-[9px] font-medium leading-tight text-gray-300">
                                  Meta: Reduzir a desigualdade de resultados entre grupos raciais para acesso ao VAAR.
                                </div>
                              </div>
                            </div>
                          )}

                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setClassroomToDelete(cls.id);
                            }}
                            className="shrink-0 p-1.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl transition-all border border-red-100/50"
                            title="Excluir Turma"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{cls.students.length} Estudantes</p>
                            {isVulnerable && (
                              <span className="px-2 py-0.5 bg-red-50 text-red-600 text-[8px] font-black uppercase tracking-widest rounded-full border border-red-100 animate-pulse">
                                Vulnerável
                              </span>
                            )}
                          </div>
                      </div>
                    </div>

                    <div className="space-y-3 flex-1 overflow-y-auto max-h-[350px] mb-8 pr-2 custom-scrollbar">
                      {filteredStudents.length > 0 ? (
                        filteredStudents.map((student) => (
                          <div key={student.id} className="relative group/student flex flex-col gap-2 p-4 bg-gray-50 rounded-2xl transition-all border border-transparent hover:border-blue-100 hover:bg-white shadow-xs">
                            <div className="flex items-center justify-between">
                              <button 
                                onClick={() => startAssessment(student.name, cls.name)}
                                className="flex-1 text-left font-bold text-gray-700 hover:text-blue-700 transition-colors flex items-center gap-3"
                              >
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] shadow-xs transition-colors uppercase ${student.nee ? 'bg-orange-100 text-orange-600' : 'bg-white text-gray-400'}`}>
                                  {student.name.charAt(0)}
                                </div>
                                <span className="font-bold">{student.name}</span>
                                {student.ethnicity && (
                                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-black tracking-widest ${
                                    student.ethnicity === 'PPI' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                                  }`}>
                                    {student.ethnicity}
                                  </span>
                                )}
                                <ChevronRight size={14} className="opacity-0 group-hover/student:opacity-100 transition-opacity" />
                              </button>
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingItem({
                                      type: 'STUDENT',
                                      classId: cls.id,
                                      studentId: student.id,
                                      title: 'Renomear Aluno',
                                      initialValue: student.name
                                    });
                                  }}
                                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg opacity-0 group-hover/student:opacity-100 transition-all"
                                >
                                  <Pencil size={12} />
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setStudentToDelete({
                                      classId: cls.id,
                                      studentId: student.id,
                                      studentName: student.name
                                    });
                                  }}
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg opacity-0 group-hover/student:opacity-100 transition-all"
                                  title="Excluir Aluno"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 pl-11">
                              <button
                                onClick={() => toggleStudentFlag(cls.id, student.id, 'bf')}
                                className={`px-2 py-1 rounded-lg text-[9px] font-black transition-all border ${
                                  student.bf 
                                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                                    : 'bg-white border-gray-100 text-gray-400 hover:border-blue-200 hover:text-blue-600'
                                }`}
                              >
                                BF
                              </button>
                              <button
                                onClick={() => toggleStudentFlag(cls.id, student.id, 'nee')}
                                className={`px-2 py-1 rounded-lg text-[9px] font-black transition-all border ${
                                  student.nee 
                                    ? 'bg-orange-600 border-orange-600 text-white shadow-sm' 
                                    : 'bg-white border-gray-100 text-gray-400 hover:border-orange-200 hover:text-orange-600'
                                }`}
                              >
                                NEE
                              </button>
                              <div className="w-px h-3 bg-gray-200 mx-1" />
                              <button
                                onClick={() => toggleStudentEthnicity(cls.id, student.id, 'PPI')}
                                className={`px-2 py-1 rounded-lg text-[9px] font-black transition-all border ${
                                  student.ethnicity === 'PPI'
                                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' 
                                    : 'bg-white border-gray-100 text-gray-400 hover:border-emerald-200 hover:text-emerald-600'
                                }`}
                              >
                                PPI
                              </button>
                              <button
                                onClick={() => toggleStudentEthnicity(cls.id, student.id, 'BA')}
                                className={`px-2 py-1 rounded-lg text-[9px] font-black transition-all border ${
                                  student.ethnicity === 'BA'
                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' 
                                    : 'bg-white border-gray-100 text-gray-400 hover:border-indigo-200 hover:text-indigo-600'
                                }`}
                              >
                                BA
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8">
                          <p className="text-sm text-gray-400 italic">
                            {searchTerm ? 'Nenhum aluno encontrado.' : 'Nenhum aluno nesta turma.'}
                          </p>
                        </div>
                      )}

                      {neeStudents.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-gray-100">
                          <p className="text-[10px] font-extrabold text-orange-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                            Atendimento Especializado
                          </p>
                          <div className="space-y-2">
                            {neeStudents.map(s => (
                              <div key={s.id} className="text-xs font-bold text-gray-600 pl-3 border-l-2 border-orange-100 py-0.5">
                                {s.name}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-3 mt-auto">
                      <button 
                        onClick={() => setCurrentView('EVOLUTION')}
                        className="w-full py-3 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-blue-100/50"
                      >
                        <TrendingUp size={14} />
                        Visualizar Evolução da Turma
                      </button>
                      <button 
                        onClick={() => setEditingItem({
                          type: 'NEW_STUDENT',
                          classId: cls.id,
                          title: 'Novo Aluno',
                          initialValue: ''
                        })}
                        className="w-full py-3 border-2 border-dashed border-gray-100 hover:border-blue-200 text-gray-400 hover:text-blue-500 rounded-2xl font-bold text-[10px] uppercase tracking-widest transition-all"
                      >
                        + Adicionar Estudante
                      </button>
                    </div>
                  </motion.div>
                );
              })}

              {classrooms.length === 0 && (
                <div className="col-span-full py-24 text-center bg-white rounded-[40px] border border-dashed border-gray-200">
                  <Users size={48} className="mx-auto text-gray-300 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900">Nenhuma turma cadastrada</h3>
                  <p className="text-gray-500 mb-4">Utilize o quadro de importação ao lado ou crie uma manualmente.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
    <Footer className="print:hidden" />

      <PrintReport 
        studentName={studentName}
        results={results}
        finalLevel={getFinalLevel()}
        schoolName={schoolName}
      />

        <Modal 
          isOpen={editingItem !== null}
          title={editingItem?.title || ''}
          value={editingItem?.initialValue || ''}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveEdit}
          placeholder="Digite o nome aqui..."
        />

        <AnimatePresence>
          {uploadStatus.show && (
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-6 py-4 bg-gray-900 border border-white/10 text-white rounded-3xl shadow-2xl flex items-center gap-4"
            >
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                <Cloud size={16} className={`${uploadStatus.message.includes('Erro') ? 'text-red-400' : 'text-blue-400'} ${uploadStatus.message.includes('Processando') ? 'animate-bounce' : ''}`} />
              </div>
              <p className="text-xs font-black uppercase tracking-widest">{uploadStatus.message}</p>
            </motion.div>
          )}

          {classroomToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl border border-gray-100 text-center"
              >
                <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Trash2 size={32} />
                </div>
                <h3 className="text-xl font-black text-gray-900 mb-2">Excluir Turma?</h3>
                <p className="text-gray-500 mb-8 text-sm leading-relaxed">
                  Esta ação excluirá todos os dados dos alunos e resultados desta turma. Esta operação não pode ser desfeita.
                </p>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setClassroomToDelete(null)}
                    className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-2xl transition-all"
                  >
                    Voltar
                  </button>
                  <button 
                    onClick={() => {
                      deleteClassroom(classroomToDelete);
                      setClassroomToDelete(null);
                    }}
                    className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-red-100"
                  >
                    Confirmar
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {studentToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl border border-gray-100 text-center"
              >
                <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Trash2 size={32} />
                </div>
                <h3 className="text-xl font-black text-gray-900 mb-2">Excluir Aluno?</h3>
                <p className="text-gray-500 mb-8 text-sm leading-relaxed">
                  Deseja excluir o aluno <span className="font-bold text-gray-900">{studentToDelete.studentName}</span>? Esta ação removerá todos os dados de avaliação vinculados a ele.
                </p>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setStudentToDelete(null)}
                    className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-2xl transition-all"
                  >
                    Voltar
                  </button>
                  <button 
                    onClick={() => {
                      deleteStudent(studentToDelete.classId, studentToDelete.studentId);
                      setStudentToDelete(null);
                    }}
                    className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-red-100"
                  >
                    Confirmar
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // --- ASSESSMENT VIEW LOGIC ---

  if (results['TEXTO'] !== null && !isStarted) {
    const finalLevel = getFinalLevel();
    return (
      <div className="min-h-screen bg-gray-900/5 font-sans flex flex-col">
        <Header className="print:hidden" />
        <div className="flex-1 p-6 lg:p-12 flex items-center justify-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-4xl w-full bg-white rounded-[40px] shadow-2xl shadow-blue-900/10 overflow-hidden"
          >
            <div className="p-8 lg:p-12 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="text-center md:text-left">
                <p className="text-xs font-bold text-blue-600 uppercase tracking-[0.2em] mb-2">Relatório de Fluidez Leitora</p>
                <h1 className="text-4xl font-black text-gray-900 tracking-tight">{studentName}</h1>
              </div>
              <div className="flex flex-col items-center md:items-end">
                <div className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-xl shadow-lg shadow-blue-200">
                  {READING_LEVEL_LABELS[finalLevel]}
                </div>
                {manualLevel && (
                  <span className="text-[10px] font-bold text-orange-500 uppercase tracking-widest mt-2">Classificação Manual Ativa</span>
                )}
              </div>
            </div>

            <div className="p-8 lg:p-12 bg-gray-50/50">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                {STAGES.map((stage) => (
                  <div key={stage} className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-xs">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-4">{stage}</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-black text-gray-900">{results[stage]?.wordCount}</span>
                      <span className="text-sm font-bold text-gray-400">ppm</span>
                    </div>
                    <div className="mt-6 pt-4 border-t border-gray-50">
                      <p className="text-[10px] font-bold text-gray-300 uppercase mb-2">Amostra</p>
                      <p className="text-xs text-gray-500 italic line-clamp-2 leading-relaxed">
                        "{results[stage]?.transcription || '---'}"
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Ajuste Manual de Classificação */}
              <div className="mb-12 bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                    <TrendingUp size={20} />
                  </div>
                  <h3 className="text-xl font-black text-gray-900">Ajuste de Classificação Manual</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  <button
                    onClick={() => setManualLevel('Fluente')}
                    className={`py-4 rounded-2xl font-bold text-xs transition-all border-2 ${
                      manualLevel === 'Fluente' ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-600 hover:border-blue-100 hover:text-blue-600 shadow-xs'
                    }`}
                  >
                    Leitor Fluente
                  </button>
                  <button
                    onClick={() => setManualLevel('Iniciante')}
                    className={`py-4 rounded-2xl font-bold text-xs transition-all border-2 ${
                      manualLevel === 'Iniciante' ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-600 hover:border-blue-100 hover:text-blue-600 shadow-xs'
                    }`}
                  >
                    Leitor Iniciante
                  </button>
                  <button
                    onClick={() => setManualLevel('Nível 4')}
                    className={`py-4 rounded-2xl font-bold text-xs transition-all border-2 ${
                      manualLevel === 'Nível 4' ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-600 hover:border-blue-100 hover:text-blue-600 shadow-xs'
                    }`}
                  >
                    Nível 4
                  </button>
                  <button
                    onClick={() => setManualLevel('Nível 3')}
                    className={`py-4 rounded-2xl font-bold text-xs transition-all border-2 ${
                      manualLevel === 'Nível 3' ? 'bg-orange-500 border-orange-500 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-600 hover:border-orange-200 hover:text-orange-500 shadow-xs'
                    }`}
                  >
                    Nível 3
                  </button>
                  <button
                    onClick={() => setManualLevel('Nível 2')}
                    className={`py-4 rounded-2xl font-bold text-xs transition-all border-2 ${
                      manualLevel === 'Nível 2' ? 'bg-yellow-500 border-yellow-500 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-600 hover:border-yellow-200 hover:text-yellow-600 shadow-xs'
                    }`}
                  >
                    Nível 2
                  </button>
                  <button
                    onClick={() => setManualLevel('Nível 1')}
                    className={`py-4 rounded-2xl font-bold text-xs transition-all border-2 ${
                      manualLevel === 'Nível 1' ? 'bg-red-500 border-red-500 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-600 hover:border-red-200 hover:text-red-500 shadow-xs'
                    }`}
                  >
                    Nível 1
                  </button>
                </div>
                {manualLevel && (
                  <button 
                    onClick={() => setManualLevel(null)} 
                    className="w-full mt-4 py-3 bg-gray-50 text-gray-400 font-bold uppercase text-[10px] tracking-widest rounded-xl hover:bg-gray-100 hover:text-gray-600 transition-all border border-dashed border-gray-200"
                  >
                    Remover Ajuste Manual (Usar Cálculo Automático)
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => {
                    const finalLevel = getFinalLevel();
                    const classroom = classrooms.find(c => c.name === selectedClassroomName);
                    if (classroom) {
                      const student = classroom.students.find(s => s.name === studentName);
                      if (student) {
                        const wordCounts = {
                          'PALAVRAS 1': results['PALAVRAS 1']?.wordCount ?? null,
                          'PALAVRAS 2': results['PALAVRAS 2']?.wordCount ?? null,
                          'TEXTO': results['TEXTO']?.wordCount ?? null
                        };
                        updateStudentAssessment(classroom.id, student.id, wordCounts, finalLevel);
                        
                        const field = student.evolution?.simulated1 && student.evolution.simulated1 !== 'Não Avaliado' ? 'simulated2' : 'simulated1';
                        updateStudentEvolution(classroom.id, student.id, field, finalLevel);
                      }
                    }
                    setCurrentView('CLASSES');
                  }}
                  className="flex-1 py-5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2 shadow-xl shadow-green-100"
                >
                  <CheckCircle2 size={18} />
                  Salvar e Continuar
                </button>
                <button 
                  onClick={() => window.print()}
                  className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-xl shadow-blue-100 flex items-center justify-center gap-2"
                >
                  Imprimir Relatório
                </button>
              </div>
            </div>
          </motion.div>
        </div>
        <Footer className="print:hidden" />
      </div>
    );
  }

  const isStageEnded = timeLeft === 0 && !isRecording;

  return (
    <div className="min-h-screen bg-[#F8F9FA] font-sans flex flex-col">
      <Header className="print:hidden" />
      <div className="flex-1 p-6 lg:p-12 flex flex-col items-center">
        <div className="w-full max-w-4xl flex flex-col h-full">
          <header className="mb-12 text-center">
            <div className="flex items-center justify-between mb-8">
              <button 
                onClick={() => setCurrentView('CLASSES')}
                className="p-3 bg-white border border-gray-100 rounded-2xl text-gray-400 hover:text-gray-900 shadow-xs transition-all"
              >
                <ArrowLeft size={20} />
              </button>
              <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-white border border-gray-100 rounded-full shadow-xs">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                  <User size={12} className="text-blue-600" />
                </div>
                <span className="text-sm font-bold text-gray-800">{studentName}</span>
              </div>
              <div className="w-10" /> {/* Spacer */}
            </div>

          <div className="flex justify-center gap-12 sm:gap-24 relative">
            {STAGES.map((stage, idx) => (
              <div key={stage} className="flex flex-col items-center relative z-10">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-500 border-2 ${
                  idx === currentStageIndex ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-200 scale-110' : 
                  idx < currentStageIndex ? 'bg-green-500 text-white border-green-500' : 'bg-white text-gray-300 border-gray-200'
                }`}>
                  {idx < currentStageIndex ? <CheckCircle2 size={18} /> : idx + 1}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-[0.2em] mt-4 whitespace-nowrap ${
                  idx === currentStageIndex ? 'text-blue-600' : 'text-gray-400'
                }`}>
                  {stage}
                </span>
              </div>
            ))}
            <div className="absolute top-5 left-1/2 -translate-x-1/2 w-3/4 h-[2px] bg-gray-200 -z-0" />
          </div>
        </header>

        <main className="flex-1">
          <AnimatePresence mode="wait">
            {!isStageEnded ? (
              <motion.div 
                key={currentStage + "-recording"}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="w-full bg-white rounded-[40px] p-8 lg:p-12 shadow-sm border border-gray-100 relative overflow-hidden"
              >
                <div className="grid lg:grid-cols-2 gap-12 items-center">
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-xs font-bold text-blue-600 uppercase tracking-[0.3em] mb-4">Etapa em curso</h2>
                      <h1 className="text-5xl font-black text-gray-900 tracking-tight leading-tight">{currentStage}</h1>
                      <p className="text-lg text-gray-500 mt-4 leading-relaxed">Pressione o botão para iniciar o cronômetro desta etapa.</p>
                    </div>
                    <div className="flex items-center gap-4">
                      {!isRecording ? (
                        <button onClick={startRecording} className="px-8 py-5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all flex items-center gap-3 shadow-xl shadow-blue-100">
                          <Play fill="currentColor" size={20} /> Iniciar Cronômetro
                        </button>
                      ) : (
                        <button onClick={stopRecording} className="px-8 py-5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl transition-all flex items-center gap-3 shadow-xl shadow-red-100 animate-pulse">
                          <MicOff size={20} /> Interromper
                        </button>
                      )}
                      <button onClick={resetStage} className="p-5 bg-gray-50 hover:bg-gray-100 text-gray-400 rounded-2xl transition-all"><RotateCcw size={20} /></button>
                    </div>
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    <div className="relative w-64 h-64 flex items-center justify-center">
                      <svg className="absolute inset-0 w-full h-full -rotate-90">
                        <circle cx="128" cy="128" r="110" fill="transparent" stroke="#F3F4F6" strokeWidth={12} />
                        <motion.circle cx="128" cy="128" r="110" fill="transparent" stroke={isRecording ? "#2563EB" : "#E5E7EB"} strokeWidth={12} strokeDasharray={691} animate={{ strokeDashoffset: 691 - (691 * timeLeft) / TIMER_DURATION }} transition={{ duration: 1, ease: "linear" }} />
                      </svg>
                      <div className="flex flex-col items-center text-center">
                        <span className="text-7xl font-black text-gray-900 tabular-nums">{timeLeft}</span>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Segundos</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key={currentStage + "-summary"}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full bg-white rounded-[40px] p-8 lg:p-12 shadow-sm border border-gray-100"
              >
                <div className="mb-10 text-center">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-full font-bold text-xs uppercase tracking-widest mb-6">
                    <CheckCircle2 size={14} /> Etapa Concluída: {currentStage}
                  </div>
                  <h1 className="text-3xl font-extrabold text-gray-900">Resultado da Coleta</h1>
                </div>
                <div className="space-y-8">
                  <div className="bg-gray-50 rounded-[32px] p-8 border border-gray-100">
                    <div className="flex items-center gap-2 mb-4 text-gray-400 uppercase text-[10px] font-bold tracking-widest"><Type size={14} /> Transcrição</div>
                    <p className="text-xl text-gray-700 font-medium leading-relaxed italic min-h-[100px]">"{transcription || 'Nenhum áudio detectado.'}"</p>
                  </div>
                  <div className="flex flex-col items-center py-6 bg-blue-50 rounded-[32px] border border-blue-100">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">Total de Palavras Lidas</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-7xl font-black text-blue-600">{countWords(transcription)}</span>
                      <span className="text-xl font-bold text-blue-400">palavras</span>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button onClick={() => { saveResult(); handleNextStage(); }} className="flex-1 py-5 bg-gray-900 hover:bg-black text-white font-bold rounded-2xl transition-all shadow-xl shadow-gray-200 flex items-center justify-center gap-3">
                      Confirmar e Prosseguir <ChevronRight size={18} />
                    </button>
                    <button onClick={resetStage} className="px-8 py-5 bg-white border border-gray-200 text-gray-500 font-bold rounded-2xl hover:bg-gray-50 transition-all">Repetir Coleta</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        </div>
      </div>
      <Footer />
    </div>
  );
}
