import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, FileText, LayoutList, ChevronRight, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ImportResult {
  className: string;
  students: string[];
}

interface BulkImportProps {
  onImport: (results: ImportResult[]) => void;
  onClose?: () => void;
}

export default function BulkImport({ onImport, onClose }: BulkImportProps) {
  const [text, setText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewData, setPreviewData] = useState<ImportResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanText = (str: string) => {
    try {
      // Basic encoding fix if raw bytes were misread
      return decodeURIComponent(escape(str));
    } catch (e) {
      return str;
    }
  };

  const normalizeName = (name: string) => {
    const lower = ['de', 'da', 'do', 'dos', 'das', 'e'];
    return name.toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .split(' ')
      .map((word, i) => {
        if (i > 0 && lower.includes(word)) return word;
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');
  };

  const parseContent = (content: string) => {
    // Basic encoding normalization
    const normalizedContent = content
      .replace(/Â°/g, '°')
      .replace(/Âº/g, 'º')
      .replace(/Âª/g, 'ª')
      .replace(/Ã³/g, 'ó')
      .replace(/Ã¡/g, 'á')
      .replace(/Ã©/g, 'é')
      .replace(/Ã­/g, 'í')
      .replace(/Ãº/g, 'ú')
      .replace(/Ã¢/g, 'â')
      .replace(/Ãª/g, 'ê')
      .replace(/Ã´/g, 'ô')
      .replace(/Ã£/g, 'ã')
      .replace(/Ãµ/g, 'õ')
      .replace(/Ã§/g, 'ç')
      .replace(/Ã/g, 'A'); // Fallback for single A tilde artifacts

    const lines = normalizedContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    const results: ImportResult[] = [];
    let currentClass = '';
    let currentStudents: string[] = [];

    const isClassHeader = (line: string) => {
      const upperLine = line.toUpperCase();
      const hasYearPattern = /\d.*ANO/i.test(upperLine);
      const startsWithTurma = upperLine.startsWith('TURMA') || upperLine.startsWith('SALA') || upperLine.startsWith('CLASSE');
      return (hasYearPattern || startsWithTurma) && line.length < 50;
    };

    const looksLikeStudentName = (line: string) => {
      const upper = line.toUpperCase();
      // Ignore numbers (RA, dates)
      if (/\d/.test(line)) return false;
      // Ignore punctuation except spaces, dots and apostrophes
      if (/[!@#$%^&*()_=+\[\]{};:"\\|<>\/?]/.test(line)) return false;
      // Ignore short lines
      if (line.length < 5) return false;
      // Ignore common keywords
      const keywords = ['PROFESSOR', 'RESPONSÁVEL', 'LEI', 'DECRETO', 'DATA', 'MUNICÍPIO', 'ESCOLA', 'DIRETOR', 'MATRÍCULA', 'SITUAÇÃO', 'CURSO', 'ENSINO', 'FUNDAMENTAL', 'EDUCAÇÃO', 'MAPA', 'RELATÓRIO', 'ALUNO', 'NOME', 'TOTAL', 'TURMA'];
      if (keywords.some(kw => upper.includes(kw))) return false;
      
      const words = line.split(/\s+/).filter(w => w.length > 1);
      return words.length >= 2;
    };

    lines.forEach(line => {
      // Split line into parts if it looks like CSV
      let parts = [line];
      if (line.includes(';') || line.includes(',')) {
        parts = line.split(/[;,]/).map(p => p.trim());
      }

      parts.forEach(part => {
        if (!part || part.length < 3) return;

        if (isClassHeader(part)) {
          if (currentClass && currentStudents.length > 0) {
            results.push({ className: currentClass, students: [...currentStudents] });
          }
          currentClass = part.replace(/TURMA:|CLASSE:|SALA:/i, '').trim().toUpperCase();
          currentStudents = [];
        } else if (looksLikeStudentName(part)) {
          const name = normalizeName(part);
          if (!currentStudents.includes(name)) {
            currentStudents.push(name);
          }
        }
      });
    });

    if (currentClass && currentStudents.length > 0) {
      results.push({ className: currentClass, students: currentStudents });
    } else if (!currentClass && currentStudents.length > 0) {
      results.push({ className: 'NOVA TURMA', students: currentStudents });
    }

    return results;
  };

  const handleManualParse = () => {
    try {
      setIsProcessing(true);
      setError(null);
      if (!text.trim()) {
        setIsProcessing(false);
        return;
      }
      
      const results = parseContent(text);
      if (results.length === 0) {
        setError('Não foi possível identificar turmas ou alunos. Tente colar um formato mais claro (Ex: 1º ANO A...)');
      }
      setPreviewData(results);
    } catch (err) {
      setError('Erro ao processar o texto.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setError(null);
    setPreviewData([]);

    const fileName = file.name.toLowerCase();
    const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');
    const isCSV = fileName.endsWith('.csv');

    if (!isExcel && !isCSV) {
      setError('Formato não suportado. Use CSV ou Planilha Excel.');
      setIsProcessing(false);
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        let csvContent = '';

        if (isExcel) {
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          csvContent = XLSX.utils.sheet_to_csv(firstSheet);
        } else {
          // Attempt multiple decodings for CSV
          const utf8Decoder = new TextDecoder('utf-8');
          csvContent = utf8Decoder.decode(buffer);
          
          if (csvContent.includes('\uFFFD') || csvContent.includes('Ã')) {
            const winDecoder = new TextDecoder('windows-1252');
            csvContent = winDecoder.decode(buffer);
          }
        }

        const results = parseContent(csvContent);
        if (results.length === 0) {
          setError('Nenhum dado válido identificado. O sistema busca por turmas (Ex: "1º ANO") e nomes de alunos (Ex: "Nome Sobrenome").');
        }
        setPreviewData(results);
      } catch (err) {
        console.error(err);
        setError('Erro ao ler arquivo. Verifique se o arquivo não está corrompido.');
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.onerror = () => {
      setError('Erro físico ao ler o arquivo.');
      setIsProcessing(false);
    };

    reader.readAsArrayBuffer(file);
  };

  const finalizeImport = () => {
    onImport(previewData);
    setPreviewData([]);
    setText('');
    if (onClose) onClose();
  };

  return (
    <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full sticky top-8">
      <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-blue-50/30">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-600 text-white rounded-lg shadow-lg shadow-blue-100">
            <LayoutList size={16} />
          </div>
          <div>
            <h3 className="text-[11px] font-black text-gray-900 uppercase tracking-widest leading-none">Importação Lote</h3>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-900 transition-all">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="p-4 space-y-5 overflow-y-auto flex-1">
        {/* Text Area */}
        <div className="space-y-2">
          <h4 className="text-[9px] font-black text-gray-400 uppercase tracking-widest px-1">Cole a Lista Abaixo:</h4>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Exemplo:&#10;1º ANO A&#10;EDILENE GARCIA&#10;ANA LIVIA..."
            className="w-full h-80 p-4 bg-gray-50 border border-transparent focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 rounded-2xl transition-all outline-hidden text-[10px] font-semibold leading-relaxed"
          />
          <button 
            disabled={!text.trim() || isProcessing}
            onClick={handleManualParse}
            className="w-full py-3.5 bg-gray-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {isProcessing ? <Loader2 className="animate-spin" size={16} /> : <FileText size={16} />}
            Processar Lista
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3">
            <AlertCircle className="text-red-500 shrink-0" size={16} />
            <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">{error}</p>
          </div>
        )}

        {/* Preview List */}
        <AnimatePresence>
          {previewData.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 pt-4"
            >
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Verifique a Turma:</h4>
              <div className="space-y-3">
                {previewData.map((res, i) => (
                  <div key={i} className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-black text-blue-700 uppercase tracking-tight">{res.className}</p>
                      <span className="px-2 py-0.5 bg-blue-600 text-white rounded-lg text-[9px] font-black">
                        {res.students.length}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-500 font-bold truncate">
                      {res.students.slice(0, 3).join(', ')}{res.students.length > 3 ? '...' : ''}
                    </p>
                  </div>
                ))}
              </div>
              <button 
                onClick={finalizeImport}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={16} />
                Confirmar Importação
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="p-4 bg-gray-50/50 text-center">
        <p className="text-[8px] font-bold text-gray-400 leading-tight max-w-[180px] mx-auto uppercase">
          Metadados irrelevantes são ignorados automaticamente.
        </p>
      </div>
    </div>
  );
}

