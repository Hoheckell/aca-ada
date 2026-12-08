import { PlayerAttributes, GameOverReason, Encounter, ActionDeltas } from '../types/game';
import { ENCOUNTERS } from '../data/encounters';

export const ROUND_HOURS: string[] = ['23h', '00h', '01h', '02h', '03h', '04h', '05h'];
export const MAX_ROUNDS = 7;

export function getInitialState(): PlayerAttributes {
  return {
    fome: 2,
    humanidade: 4,
    suspeita: 1,
    rodada: 1,
    horario: ROUND_HOURS[0],
  };
}

export function shuffleDeck(): Encounter[] {
  const deck = [...ENCOUNTERS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export interface StateApplicationResult {
  nextState: PlayerAttributes;
  isGameOver: boolean;
  gameOverReason: GameOverReason;
  isVictory: boolean;
}

export function sanitizeDelta(val: any): number {
  if (typeof val !== 'number' || isNaN(val)) {
    return 0;
  }
  const rounded = Math.round(val);
  return Math.max(-2, Math.min(2, rounded));
}

export function applyResolution(
  currentState: PlayerAttributes,
  deltas: Partial<ActionDeltas> | null | undefined
): StateApplicationResult {
  // 1. Sanitize deltas strictly to integers between -2 and +2
  const dFome = sanitizeDelta(deltas?.delta_fome);
  const dHumanidade = sanitizeDelta(deltas?.delta_humanidade);
  const dSuspeita = sanitizeDelta(deltas?.delta_suspeita);

  // 2. Calculate and clamp new values strictly within business rules
  const nextFome = Math.max(1, Math.min(5, currentState.fome + dFome));
  const nextHumanidade = Math.max(0, Math.min(5, currentState.humanidade + dHumanidade));
  const nextSuspeita = Math.max(1, Math.min(5, currentState.suspeita + dSuspeita));

  // 3. Check defeat conditions
  let gameOverReason: GameOverReason = null;
  if (nextFome >= 5) {
    gameOverReason = 'fome';
  } else if (nextHumanidade <= 0) {
    gameOverReason = 'humanidade';
  } else if (nextSuspeita >= 5) {
    gameOverReason = 'suspeita';
  }

  const isGameOver = gameOverReason !== null;

  // 4. Check victory condition (survived round 7 without game over)
  const isVictory = !isGameOver && currentState.rodada >= MAX_ROUNDS;

  // 5. Calculate next round and hour (never exceed round 7, never advance on game over)
  let nextRodada: number;
  let nextHorario: string;

  if (isGameOver) {
    // Character died during current round; keep current round & hour
    nextRodada = currentState.rodada;
    nextHorario = currentState.horario;
  } else if (isVictory) {
    // Finished round 7 and reached dawn (05h)
    nextRodada = MAX_ROUNDS;
    nextHorario = ROUND_HOURS[MAX_ROUNDS - 1]; // '05h'
  } else {
    // Normal survival transition
    nextRodada = Math.min(currentState.rodada + 1, MAX_ROUNDS);
    const hourIdx = Math.min(nextRodada - 1, ROUND_HOURS.length - 1);
    nextHorario = ROUND_HOURS[hourIdx];
  }

  const nextState: PlayerAttributes = {
    fome: nextFome,
    humanidade: nextHumanidade,
    suspeita: nextSuspeita,
    rodada: nextRodada,
    horario: nextHorario,
  };

  return {
    nextState,
    isGameOver,
    gameOverReason,
    isVictory,
  };
}

export function getGameOverDetails(reason: GameOverReason) {
  switch (reason) {
    case 'fome':
      return {
        titulo: 'Frenesi Descontrolado',
        subtitulo: 'A Fome atingiu o limite crítico (5/5)',
        descricao:
          'O rubor do sangue mortal eclipsou sua mente. A Besta tomou posse absoluta do seu corpo e você se lançou em um frenesi voraz e cego pelas ruas da metrópole. A quebra descarada da Máscara foi imperdoável. O xerife da Camarilla e seus cães de caça cercaram você e decretaram sua destruição definitiva antes da aurora.',
        cor: 'text-red-500',
        borda: 'border-red-600',
        bg: 'from-red-950/80 via-black to-black',
        icone: 'Droplets',
      };
    case 'humanidade':
      return {
        titulo: 'A Besta Assumiu o Controle',
        subtitulo: 'A Humanidade foi reduzida a cinzas (0/5)',
        descricao:
          'A última chama de compaixão e razão humana se apagou em seu peito imortal. Você degenerou em um Wight — uma casca monstruosa e irracional guiada unicamente por impulsos predatórios vis. Sem qualquer código de sobrevivência ou elegância, você não é mais um membro da corte, mas um animal a ser caçado por seus próprios irmãos.',
        cor: 'text-amber-500',
        borda: 'border-amber-600',
        bg: 'from-amber-950/80 via-black to-black',
        icone: 'Ghost',
      };
    case 'suspeita':
      return {
        titulo: 'Interceptado pela Segunda Inquisição',
        subtitulo: 'A Suspeita atingiu o nível máximo (5/5)',
        descricao:
          'Câmeras com reconhecimento facial, sinais celulares cruzados e depoimentos de testemunhas fecharam o cerco. Operativos táticos da Força-Tarefa FIRSTLIGHT isolaram o quarteirão. Granadas incendiárias de fósforo branco e feixes concentrados de luz ultravioleta transformaram seu corpo imortal em cinzas antes que você pudesse fugir.',
        cor: 'text-blue-500',
        borda: 'border-blue-600',
        bg: 'from-blue-950/80 via-black to-black',
        icone: 'Crosshair',
      };
    default:
      return {
        titulo: 'Morte Definitiva',
        subtitulo: 'Seu fardo na noite chegou ao fim',
        descricao: 'A noite foi impiedosa e consumiu sua não-vida nas brumas da metrópole.',
        cor: 'text-zinc-500',
        borda: 'border-zinc-600',
        bg: 'from-zinc-950/80 via-black to-black',
        icone: 'Skull',
      };
  }
}
