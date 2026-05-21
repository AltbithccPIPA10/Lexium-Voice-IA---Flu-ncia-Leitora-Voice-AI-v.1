export type Stage = 'PALAVRAS 1' | 'PALAVRAS 2' | 'TEXTO';
export type ReadingLevel = 'Fluente' | 'Iniciante' | 'Nível 4' | 'Nível 3' | 'Nível 2' | 'Nível 1' | 'Não Avaliado';

export interface StageResult {
  wordCount: number;
  transcription: string;
}

export interface StudentAssessment {
  name: string;
  results: Record<Stage, StageResult | null>;
  manualLevel?: ReadingLevel;
}

export interface StudentEvolution {
  caedEntry: ReadingLevel;
  simulated1: ReadingLevel;
  simulated2: ReadingLevel;
  caedExit: ReadingLevel;
}

export interface Student {
  id: string;
  name: string;
  evolution?: StudentEvolution;
  bf?: boolean;
  nee?: boolean;
  ethnicity?: 'PPI' | 'BA';
  assessmentResults?: Record<Stage, number | null>;
  finalLevel?: ReadingLevel;
}

export interface Classroom {
  id: string;
  name: string;
  students: Student[];
}

export interface NeuroSpotMatch {
  palavra: string;
  confianca: number;
  timestamp_inicio_ms?: number;
  timestamp_fim_ms?: number;
}

export interface TargetWord {
  word: string;
  icon?: string; // Emoji or Lucide icon name
}

export interface NeuroSpotResult {
  palavras_alvo_esperadas: string[];
  palavras_reconhecidas: NeuroSpotMatch[];
  metodo_leitura: 'imagem' | 'texto';
  resumo_deteccao: {
    total_palavras_alvo_esperadas: number;
    total_palavras_detectadas_com_sucesso: number;
    palavras_detectadas_por_tipo: Record<string, number>;
  };
  observacoes_adicionais: string;
}
