import React from 'react';
import { Moon, Volume2, VolumeX, BookOpen, Clock, Activity } from 'lucide-react';
import { sound } from '../utils/soundEffects';

interface HeaderProps {
  rodada: number;
  maxRodadas: number;
  horario: string;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  tokensTotal: number;
  tokensPrompt?: number;
  tokensCandidates?: number;
}

export const Header: React.FC<HeaderProps> = ({
  rodada,
  maxRodadas,
  horario,
  isMuted,
  onToggleMute,
  onOpenRules,
  tokensTotal,
  tokensPrompt = 0,
  tokensCandidates = 0,
}) => {
  return (
    <header className="w-full max-w-4xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-red-950/40 bg-zinc-950/80 backdrop-blur-md rounded-b-2xl shadow-2xl shadow-red-950/20">
      {/* Title & Lore Tag */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-900 to-black border border-red-700/50 flex items-center justify-center shadow-lg shadow-red-900/30">
          <Moon className="w-5 h-5 text-red-400" />
        </div>
        <div>
          <h1 className="font-serif text-lg md:text-xl font-bold tracking-wider text-zinc-100 flex items-center gap-2">
            A CAÇADA NOTURNA
          </h1>
          <p className="text-xs text-red-400/80 tracking-widest font-mono uppercase">
            Vampiro: A Máscara • Camarilla
          </p>
        </div>
      </div>

      {/* Clock & Round progression */}
      <div className="flex items-center gap-2 md:gap-4 bg-zinc-900/90 border border-zinc-800 px-3 py-1.5 rounded-xl shadow-inner">
        <div className="flex items-center gap-1.5 text-red-400 font-mono font-semibold text-sm">
          <Clock className="w-4 h-4 text-red-500 animate-pulse" />
          <span>{horario}</span>
        </div>
        <div className="h-4 w-px bg-zinc-800" />
        <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-mono">
          <span>RODADA</span>
          <span className="text-zinc-100 font-bold text-sm bg-red-950/70 border border-red-800/60 px-2 py-0.5 rounded-md">
            {Math.min(rodada, maxRodadas)}/{maxRodadas}
          </span>
        </div>
      </div>

      {/* Utility buttons */}
      <div className="flex items-center gap-2">
        {tokensTotal > 0 && (
          <div
            title={`Consumo Real da API Gemini: ${tokensTotal} tokens (Entrada/Prompt: ${tokensPrompt} • Saída: ${tokensCandidates})`}
            className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 bg-zinc-900/80 border border-zinc-800 px-2.5 py-1 rounded-lg"
          >
            <Activity className="w-3 h-3 text-red-500/80" />
            <span>{tokensTotal} tokens</span>
          </div>
        )}

        <button
          onClick={onToggleMute}
          title={isMuted ? 'Ativar Efeitos Sonoros' : 'Silenciar'}
          className="p-2 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-red-400" />}
        </button>

        <button
          onClick={() => {
            sound.playCardFlip();
            onOpenRules();
          }}
          title="Ver Regras e Tradições"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/50 text-red-300 border border-red-800/50 hover:border-red-600 text-xs font-medium transition-all shadow-sm"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Regras</span>
        </button>
      </div>
    </header>
  );
};
