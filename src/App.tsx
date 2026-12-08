/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  getInitialState,
  shuffleDeck,
  applyResolution,
  MAX_ROUNDS,
  ROUND_HOURS,
} from './rules/gameRules';
import {
  PlayerAttributes,
  Encounter,
  EncounterAction,
  ResolutionResponse,
  GameOverReason,
  GamePhase,
  GameHistoryEntry,
  NarrativeMemory,
} from './types/game';
import {
  getInitialMemory,
  recordActionConsequence,
  getEncounterNarrativeContext,
} from './rules/narrativeRules';
import { requestActionResolution } from './services/aiService';
import { Header } from './components/Header';
import { StatusMeters } from './components/StatusMeters';
import { EncounterCard } from './components/EncounterCard';
import { ActionControls } from './components/ActionControls';
import { ResolutionModal } from './components/ResolutionModal';
import { GameOverModal } from './components/GameOverModal';
import { VictoryModal } from './components/VictoryModal';
import { RulesModal } from './components/RulesModal';
import { sound } from './utils/soundEffects';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function App() {
  // Game State
  const [deck, setDeck] = useState<Encounter[]>(() => shuffleDeck());
  const [currentEncounterIndex, setCurrentEncounterIndex] = useState<number>(0);
  const [attributes, setAttributes] = useState<PlayerAttributes>(() => getInitialState());
  const [phase, setPhase] = useState<GamePhase>('playing');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Lightweight narrative memory state
  const [narrativeMemory, setNarrativeMemory] = useState<NarrativeMemory>(() => getInitialMemory());
  const [pendingMemory, setPendingMemory] = useState<NarrativeMemory | null>(null);
  const [pendingConsequenceDescription, setPendingConsequenceDescription] = useState<string | undefined>(undefined);

  // Synchronous ref to prevent double-clicks/race conditions
  const isResolvingRef = useRef<boolean>(false);

  // Resolution Tracking
  const [lastResolution, setLastResolution] = useState<ResolutionResponse | null>(null);
  const [chosenAction, setChosenAction] = useState<EncounterAction | null>(null);
  const [pendingOutcome, setPendingOutcome] = useState<{
    nextState: PlayerAttributes;
    isGameOver: boolean;
    gameOverReason: GameOverReason;
    isVictory: boolean;
  } | null>(null);

  // Game Over and Victory
  const [gameOverReason, setGameOverReason] = useState<GameOverReason>(null);
  const [finalStateForEndScreen, setFinalStateForEndScreen] = useState<PlayerAttributes>(attributes);

  // History and Real Token Telemetry
  const [history, setHistory] = useState<GameHistoryEntry[]>([]);
  const [tokenStats, setTokenStats] = useState<{ prompt: number; candidates: number; total: number }>({
    prompt: 0,
    candidates: 0,
    total: 0,
  });

  // UI Modals & Sound
  const [showRules, setShowRules] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getIsMuted());

  const currentEncounter: Encounter = deck[currentEncounterIndex] || deck[0];
  const narrativeContext = getEncounterNarrativeContext(currentEncounter, narrativeMemory);

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  // Restart new match: completely restores all attributes, hours, deck and UI indicators, and wipes narrative memory
  const handleRestart = useCallback(() => {
    const newDeck = shuffleDeck();
    setDeck(newDeck);
    setCurrentEncounterIndex(0);
    const initial = getInitialState();
    setAttributes(initial);
    setNarrativeMemory(getInitialMemory());
    setPendingMemory(null);
    setPendingConsequenceDescription(undefined);
    setPhase('playing');
    setLastResolution(null);
    setChosenAction(null);
    setPendingOutcome(null);
    setGameOverReason(null);
    setApiError(null);
    setHistory([]);
    isResolvingRef.current = false;
  }, []);

  // Action selected by player
  const handleSelectAction = async (action: EncounterAction) => {
    // Prevent duplicate action triggers and race conditions
    if (isResolvingRef.current || isLoading || phase !== 'playing') {
      return;
    }

    isResolvingRef.current = true;
    setIsLoading(true);
    setApiError(null);
    setChosenAction(action);

    try {
      // 1. Calculate explicit narrative consequence of the action
      const consequence = recordActionConsequence(currentEncounter.id, action.id, narrativeMemory);

      // 2. Request AI narrative (with deterministic deltas guaranteed by action.deltas)
      const resolution = await requestActionResolution(
        currentEncounter,
        action,
        attributes,
        narrativeContext.relevantFacts
      );

      // 3. Accumulate real tokens from Gemini API
      if (resolution.tokens_used) {
        setTokenStats((prev) => ({
          prompt: prev.prompt + (resolution.tokens_used?.prompt || 0),
          candidates: prev.candidates + (resolution.tokens_used?.candidates || 0),
          total: prev.total + (resolution.tokens_used?.total || 0),
        }));
      }

      // 4. Apply state changes using code rules as final authority
      const outcome = applyResolution(attributes, {
        delta_fome: resolution.delta_fome,
        delta_humanidade: resolution.delta_humanidade,
        delta_suspeita: resolution.delta_suspeita,
      });

      setPendingMemory(consequence.newMemory);
      setPendingConsequenceDescription(consequence.description);
      setLastResolution(resolution);
      setPendingOutcome(outcome);
      setPhase('resolving');

      // Play heartbeat if critical threshold reached
      if (
        outcome.nextState.fome >= 4 ||
        outcome.nextState.suspeita >= 4 ||
        outcome.nextState.humanidade <= 1
      ) {
        sound.playHeartbeat();
      }
    } catch (err: any) {
      console.warn('Erro ao processar ação:', err);
      // On failure: DO NOT advance round, DO NOT lose resources, DO NOT mutate memory
      setApiError(err?.message || 'Falha na conexão com o servidor. O estado do jogo foi preservado.');
    } finally {
      setIsLoading(false);
      isResolvingRef.current = false;
    }
  };

  // Retry the chosen action after an API error
  const handleRetry = () => {
    if (chosenAction) {
      handleSelectAction(chosenAction);
    }
  };

  // User dismissed the resolution modal to continue
  const handleContinueFromResolution = () => {
    // Prevent duplicate effect application
    if (!pendingOutcome || !lastResolution || !chosenAction) return;

    const outcome = pendingOutcome;
    const memoryToCommit = pendingMemory || narrativeMemory;
    setPendingOutcome(null); // Clear synchronously
    setPendingMemory(null);
    setPendingConsequenceDescription(undefined);

    const { nextState, isGameOver, gameOverReason: reason, isVictory } = outcome;

    // Record history
    setHistory((prev) => [
      ...prev,
      {
        rodada: attributes.rodada,
        horario: attributes.horario,
        encounter: currentEncounter,
        actionChosen: chosenAction,
        resolution: lastResolution,
        stateAfter: nextState,
        memoryAfter: memoryToCommit,
      },
    ]);

    // Check terminal conditions
    if (isGameOver) {
      setGameOverReason(reason);
      setFinalStateForEndScreen(nextState);
      setNarrativeMemory(memoryToCommit);
      setPhase('game_over');
    } else if (isVictory) {
      setFinalStateForEndScreen(nextState);
      setNarrativeMemory(memoryToCommit);
      setPhase('victory');
    } else {
      // Advance to next round & encounter
      setAttributes(nextState);
      setNarrativeMemory(memoryToCommit);
      setCurrentEncounterIndex((prev) => prev + 1);
      setPhase('playing');
      setLastResolution(null);
      setChosenAction(null);
    }
  };

  // Next hour label for the resolution button
  const nextHourIndex = Math.min(attributes.rodada, ROUND_HOURS.length - 1);
  const nextHourLabel = ROUND_HOURS[nextHourIndex];

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-200 flex flex-col justify-between selection:bg-red-950 selection:text-red-200 relative overflow-hidden">
      {/* Gothic Metropolis Atmospheric Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-950/20 via-[#070709] to-[#040406]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,_rgba(60,10,20,0.15),transparent_70%)] animate-fog" />
        <div
          className="absolute inset-0 opacity-[0.035] mix-blend-screen"
          style={{
            backgroundImage:
              'repeating-linear-gradient(105deg, transparent, transparent 15px, rgba(255,255,255,0.4) 16px, transparent 17px)',
          }}
        />
        <div className="absolute bottom-0 inset-x-0 h-40 bg-gradient-to-t from-black via-zinc-950/80 to-transparent opacity-90" />
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col">
        {/* Top Header */}
        <Header
          rodada={attributes.rodada}
          maxRodadas={MAX_ROUNDS}
          horario={attributes.horario}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setShowRules(true)}
          tokensTotal={tokenStats.total}
          tokensPrompt={tokenStats.prompt}
          tokensCandidates={tokenStats.candidates}
        />

        {/* API Error Banner if request failed (ensures state is preserved and allows retry) */}
        {apiError && (
          <div className="w-full max-w-2xl mx-auto px-4 mt-2">
            <div className="p-3 rounded-xl bg-red-950/70 border border-red-800 text-red-200 flex items-center justify-between gap-3 text-xs shadow-lg shadow-red-950/40">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{apiError}</span>
              </div>
              <button
                onClick={handleRetry}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-900 hover:bg-red-800 text-white font-mono text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Tentar Novamente</span>
              </button>
            </div>
          </div>
        )}

        {/* Permanent 3 Attribute Status Meters */}
        <div className="my-1">
          <StatusMeters
            attributes={attributes}
            highlightedDeltas={
              phase === 'resolving' && lastResolution
                ? {
                    delta_fome: lastResolution.delta_fome,
                    delta_humanidade: lastResolution.delta_humanidade,
                    delta_suspeita: lastResolution.delta_suspeita,
                  }
                : null
            }
          />
        </div>

        {/* Center Stage: Current Encounter Card */}
        <main className="flex-1 flex flex-col justify-center my-auto">
          {currentEncounter && (
            <EncounterCard
              encounter={currentEncounter}
              isLoading={isLoading}
              contextNote={narrativeContext.contextNote}
            />
          )}

          {/* 3 Available Actions */}
          {currentEncounter && (
            <ActionControls
              acoes={currentEncounter.acoes}
              onSelectAction={handleSelectAction}
              isLoading={isLoading}
            />
          )}
        </main>
      </div>

      {/* Footer info */}
      <footer className="relative z-10 py-3 text-center border-t border-zinc-900/80 bg-black/60 backdrop-blur-xs text-[11px] text-zinc-600 font-mono">
        <p>
          A Caçada Noturna • Sobreviva das 23h às 05h na Metrópole • Camarilla
        </p>
      </footer>

      {/* Resolution Modal (Displays 2 sentences + attribute deltas + consequence hint) */}
      {phase === 'resolving' && lastResolution && chosenAction && pendingOutcome && (
        <ResolutionModal
          resolution={lastResolution}
          actionChosen={chosenAction}
          onContinue={handleContinueFromResolution}
          nextHour={nextHourLabel}
          isTerminal={pendingOutcome.isGameOver || pendingOutcome.isVictory}
          consequenceDescription={pendingConsequenceDescription}
        />
      )}

      {/* Game Over Modal */}
      {phase === 'game_over' && (
        <GameOverModal
          reason={gameOverReason}
          finalAttributes={finalStateForEndScreen}
          onRestart={handleRestart}
        />
      )}

      {/* Victory Modal */}
      {phase === 'victory' && (
        <VictoryModal
          finalAttributes={finalStateForEndScreen}
          onRestart={handleRestart}
        />
      )}

      {/* Rules & Lore Modal */}
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
