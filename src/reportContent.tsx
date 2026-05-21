import React from 'react';
import { ReadingLevel } from './types';

interface ReportSection {
  title: string;
  profile: string;
  description: string;
  indicators: {
    label: string;
    content: string;
  }[];
  comprehensionTitle: string;
  comprehensionBody: string;
  conclusionTitle: string;
  recommendations: string[];
}

export const REPORT_CONTENT: Record<Exclude<ReadingLevel, 'Não Avaliado'>, ReportSection> = {
  'Fluente': {
    title: 'Relatório de Desempenho: Patamar de Fluência Leitora',
    profile: 'Leitor Fluente',
    description: 'O aluno demonstra domínio consolidado da decodificação fonológica, realizando a leitura de textos narrativos e informativos com automaticidade. Não apresenta hesitações significativas, silabação ou erros de substituição que comprometam a fluidez.',
    indicators: [
      { label: 'Velocidade (Precisão e Ritmo)', content: 'A leitura ocorre em um ritmo similar ao da fala espontânea, atingindo a meta de Palavras por Minuto (PPM) estabelecida para o ano escolar.' },
      { label: 'Prosódia', content: 'O aluno respeita integralmente a sinalização gráfica (vírgulas, pontos e exclamações), conferindo a entonação correta e expressividade ao texto.' },
      { label: 'Automaticidade', content: 'O esforço cognitivo está voltado para a interpretação, e não para o reconhecimento individual de letras ou sílabas.' }
    ],
    comprehensionTitle: 'Compreensão e Interpretação',
    comprehensionBody: 'A fluidez demonstrada reflete-se na capacidade de identificar o tema central, localizar informações explícitas e realizar inferências básicas. O aluno é capaz de recontar a história mantendo a coerência temporal e os detalhes principais do enredo.',
    conclusionTitle: 'Conclusão e Recomendações',
    recommendations: [
      'Estímulo ao contato com textos de maior complexidade lexical.',
      'Diversificação de gêneros literários (poesia, crônica).',
      'Desenvolvimento de habilidades de análise crítica e textos com vocabulário técnico/acadêmico.'
    ]
  },
  'Iniciante': {
    title: 'Relatório de Desempenho: Patamar Leitor Iniciante',
    profile: 'Leitor Iniciante',
    description: 'O aluno demonstra conhecimento do sistema alfabético e consegue realizar a leitura de palavras isoladas e frases curtas. No entanto, a leitura ainda é fragmentada ou silabada, caracterizando um processo de decodificação que exige esforço constante para a junção de fonemas e grafemas.',
    indicators: [
      { label: 'Velocidade e Ritmo', content: 'A leitura é lenta e apresenta pausas frequentes entre as sílabas ou palavras. O aluno ainda não atingiu a automaticidade necessária para uma leitura fluida.' },
      { label: 'Decodificação', content: 'Apresenta bom desempenho em palavras com sílabas simples (consoante-vogal), mas demonstra hesitação ou erro em palavras complexas (com encontros consonantais ou dígrafos).' },
      { label: 'Prosódia', content: 'A leitura é linear e monótona, com pouca ou nenhuma observância à pontuação e à entonação expressiva.' }
    ],
    comprehensionTitle: 'Compreensão e Interpretação',
    comprehensionBody: 'Devido à sobrecarga cognitiva no ato de decifrar as palavras, a compreensão do sentido global do texto pode ficar prejudicada. O aluno geralmente identifica informações pontuais e explícitas, mas sente dificuldade em realizar inferências ou resumir a história após a leitura.',
    conclusionTitle: 'Conclusão e Recomendações',
    recommendations: [
      'Leitura diária de textos curtos e conhecidos para aumentar a confiança.',
      'Atividades de "leitura compartilhada" (o professor lê e o aluno acompanha).',
      'Exercícios focados em ampliar o repertório de palavras reconhecidas visualmente (vocabulário global).'
    ]
  },
  'Nível 4': {
    title: 'Relatório de Desempenho: Patamar Pré-Leitor (Nível 4)',
    profile: 'Pré-Leitor / Iniciante em Decodificação',
    description: 'O estudante demonstra conhecimento das letras do alfabeto e a capacidade de associar a maioria dos grafemas aos seus respectivos fonemas (sons). No entanto, o processo de síntese fonêmica (juntar os sons para formar palavras) ainda não está consolidado. O aluno identifica letras isoladas, mas não consegue realizar a leitura fluida de vocábulos, dependendo muitas vezes da memorização visual ou de pistas do contexto (ilustrações).',
    indicators: [
      { label: 'Conhecimento Alfabético', content: 'Reconhece letras em diferentes formatos (maiusculistas/minisculistas) e nomeia a maioria delas com segurança.' },
      { label: 'Consciência Fonológica', content: 'Consegue identificar rimas e sons iniciais (aliterações), mas sente dificuldade em segmentar palavras em sílabas ou fonemas sem auxílio.' },
      { label: 'Decodificação', content: 'A leitura é restrita a palavras de estrutura muito simples e de uso frequente (como o próprio nome ou palavras como "OI", "PAI", "MÃE"), apresentando recusa ou insegurança diante de frases.' }
    ],
    comprehensionTitle: 'Compreensão e Interação com o Texto',
    comprehensionBody: 'A compreensão ocorre prioritariamente por meio da escuta atenta ou da leitura de imagens. O aluno demonstra interesse por histórias lidas por terceiros e consegue descrever cenas ilustradas, mas ainda não extrai significado diretamente do código escrito.',
    conclusionTitle: 'Conclusão e Recomendações',
    recommendations: [
      'Atividades de síntese silábica (brincadeiras de juntar "B" com "A" para fazer "BA").',
      'Exposição a textos curtos com forte apoio visual.',
      'Exercícios de consciência fonêmica para fortalecer a percepção de que a fala pode ser segmentada e escrita.'
    ]
  },
  'Nível 3': {
    title: 'Relatório de Desempenho: Patamar Leitor Silábico (Nível 3)',
    profile: 'Leitor Silábico',
    description: 'O estudante demonstra capacidade de decodificar o texto, porém o faz de maneira fragmentada. A leitura é caracterizada pela silabação, onde o aluno pronuncia cada unidade silábica individualmente, apresentando dificuldade em realizar a síntese global da palavra imediatamente após a decodificação.',
    indicators: [
      { label: 'Ritmo de Leitura', content: 'Bastante lento e hesitante. Há uma interrupção clara entre as sílabas, o que impede a fluidez melódica da frase.' },
      { label: 'Decodificação de Sílabas Simples', content: 'Realiza com sucesso a leitura de sílabas formadas por Consoante + Vogal (ba, te, pi), mas demonstra esforço excessivo ou erro em sílabas complexas (encontros consonantais ou dígrafos).' },
      { label: 'Conexão Fonema-Grafema', content: 'Consolidada. O aluno já não apenas reconhece letras, mas entende como elas se unem para formar sons.' }
    ],
    comprehensionTitle: 'Compreensão e Interpretação',
    comprehensionBody: 'A compreensão é limitada e parcial. Como o foco do aluno está totalmente voltado para o esforço de "juntar as sílabas", ele acaba perdendo o sentido do que leu ao chegar no final da frase. Geralmente, ele consegue identificar palavras isoladas do texto, mas tem dificuldade em explicar a sequência da história ou a relação entre os personagens.',
    conclusionTitle: 'Conclusão e Recomendações',
    recommendations: [
      'Atividades de cronoleitura (ler listas de palavras simples tentando diminuir o tempo).',
      'Uso de "janelas de leitura" (fichas que mostram a palavra inteira rapidamente).',
      'Incentivo à leitura de textos com palavras repetitivas e rimas para favorecer a memorização visual e o ritmo.'
    ]
  },
  'Nível 2': {
    title: 'Relatório de Desempenho: Patamar Leitor Soletreador (Nível 2)',
    profile: 'Leitor Soletreador',
    description: 'O estudante encontra-se na fase de soletração. Seu processo de leitura consiste em nomear as letras uma a uma para só então tentar realizar a síntese sonora da palavra completa. A leitura é extremamente lenta e o aluno depende fortemente da memória auditiva para entender o que acabou de soletrar.',
    indicators: [
      { label: 'Decodificação', content: 'Identifica os grafemas com precisão, mas apresenta grande dificuldade na fusão silábica. Ele reconhece os componentes da palavra, mas o salto para a pronúncia da sílaba não é automático.' },
      { label: 'Ritmo e Fluidez', content: 'Inexistentes. A leitura é interrompida a cada caractere, gerando um esforço cognitivo exaustivo que impede a percepção de frases ou parágrafos.' },
      { label: 'Conhecimento de Letras', content: 'Domínio consolidado do alfabeto, conseguindo distinguir vogais e consoantes com clareza.' }
    ],
    comprehensionTitle: 'Compreensão e Interpretação',
    comprehensionBody: 'A compreensão do texto é mínima ou nula. Devido ao tempo excessivo gasto na identificação das letras, o aluno esquece o início da palavra antes de chegar ao fim. A interpretação fica restrita apenas às imagens ou à explicação oral fornecida pelo professor, já que o código escrito ainda representa uma barreira de processamento.',
    conclusionTitle: 'Conclusão e Recomendações',
    recommendations: [
      'Trabalhar intensamente o som das letras (fonemas) em vez de apenas os nomes das letras.',
      'Uso de jogos com sílabas móveis para visualizar a formação de blocos sonoros.',
      'Atividades de "leitura de apontamento", onde o professor desliza o dedo sob a sílaba enquanto emite o som.'
    ]
  },
  'Nível 1': {
    title: 'Relatório de Desempenho: Patamar Não Leitor (Nível 1)',
    profile: 'Não Leitor / Fase Pré-Alfabética',
    description: 'O aluno encontra-se em um estágio de desenvolvimento onde ainda não ocorre a decodificação de letras ou sílabas. Durante a avaliação, o estudante não estabelece a relação entre o grafema (escrita) e o fonema (som), emitindo sons desconexos, inventando palavras sem relação com o texto ou mantendo-se em silêncio.',
    indicators: [
      { label: 'Reconhecimento Gráfico', content: 'O aluno pode identificar que o texto é algo para ser lido, mas não diferencia letras de números ou outros símbolos com precisão.' },
      { label: 'Associação Som-Letra', content: 'Inexistente. Não há percepção de que cada letra representa um som específico da fala.' },
      { label: 'Comportamento Leitor', content: 'O aluno pode realizar uma "leitura de faz de conta" baseada na memória de uma história ou figuras, mas o texto escrito não guia a fala.' }
    ],
    comprehensionTitle: 'Compreensão e Interpretação',
    comprehensionBody: 'A compreensão do conteúdo é nula no que tange ao texto escrito. A criança depende inteiramente da mediação oral do professor e de estímulos visuais para entender qualquer mensagem.',
    conclusionTitle: 'Conclusão e Recomendações',
    recommendations: [
      'Estímulo à consciência fonológica (rimas, jogos de sons, bater palmas para cada sílaba falada).',
      'Letramento visual: exposição constante ao alfabeto e a rótulos do cotidiano.',
      'Hora do conto: leitura em voz alta feita pelo adulto.'
    ]
  }
};
