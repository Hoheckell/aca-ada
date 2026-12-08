export interface PlayerAttributes {
  fome: number;         // 1 a 5 (5 = Frenesi e Game Over)
  humanidade: number;   // 0 a 5 (0 = A Besta assume e Game Over)
  suspeita: number;     // 1 a 5 (5 = Segunda Inquisição intercepta e Game Over)
  rodada: number;       // 1 a 7
  horario: string;      // 23h até 05h
}

export type ActionStyle = 'violento' | 'sutil' | 'social' | 'sobrenatural';

export interface ActionDeltas {
  delta_fome: number;        // inteiro entre -2 e +2
  delta_humanidade: number;  // inteiro entre -2 e +2
  delta_suspeita: number;    // inteiro entre -2 e +2
}

export interface EncounterAction {
  id: string;
  label: string;
  descricao: string;
  estilo: ActionStyle;
  deltas: ActionDeltas;
}

export interface Encounter {
  id: string;
  titulo: string;
  localizacao: string;
  descricao: string;
  icone: string;
  acoes: [EncounterAction, EncounterAction, EncounterAction];
}

export interface ResolutionResponse {
  narrativa: [string, string];
  delta_fome: number;
  delta_humanidade: number;
  delta_suspeita: number;
  tokens_used?: {
    prompt?: number;
    candidates?: number;
    total?: number;
  };
  fallback?: boolean;
}

export type GameOverReason = 'fome' | 'humanidade' | 'suspeita' | null;

export type GamePhase = 'playing' | 'resolving' | 'game_over' | 'victory';

export interface NarrativeMemory {
  divida_anarquista?: boolean;      // Negociou segredo com o rebelde do viaduto
  inimizade_anarquista?: boolean;   // Agrediu com violência o jovem Anarquista
  testemunha_alertada?: boolean;    // Testemunha na Praça da Matriz não teve a mente apagada
  gravacao_vigilancia?: boolean;    // Deixou silhueta gravada nas câmeras do centro
  carnical_confiante?: boolean;     // Recompensou o carniçal bebendo da oferenda
  carnical_aterrorizado?: boolean;  // Repreendeu o carniçal com violência
  refugio_destruido?: boolean;      // Incendiou o refúgio com fogo químico
  pista_inquisicao?: boolean;       // Deixou pistas ou vestígios para a Inquisição
  divida_camarilla?: boolean;       // Concedeu Dívida de Sangue ao Primógeno Ventrue
  escandalo_camarilla?: boolean;    // Desafiou abertamente a Camarilla no Elysium
}

export interface EncounterNarrativeContext {
  contextNote?: string;
  modifiedDescription?: string;
  relevantFacts: string[];
}

export interface GameHistoryEntry {
  rodada: number;
  horario: string;
  encounter: Encounter;
  actionChosen: EncounterAction;
  resolution: ResolutionResponse;
  stateAfter: PlayerAttributes;
  memoryAfter?: NarrativeMemory;
}
