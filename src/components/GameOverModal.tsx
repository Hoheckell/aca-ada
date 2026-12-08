import React, { useEffect } from 'react';
import { RotateCcw, Skull, Droplets, Ghost, Crosshair, Clock, ShieldAlert } from 'lucide-react';
import { GameOverReason, PlayerAttributes } from '../types/game';
import { getGameOverDetails } from '../rules/gameRules';
import { sound } from '../utils/soundEffects';

interface GameOverModalProps {
  reason: GameOverReason;
  finalAttributes: PlayerAttributes;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  reason,
  finalAttributes,
  onRestart,
}) => {
  const details = getGameOverDetails(reason);

  useEffect(() => {
    sound.playGameOver();
  }, []);

  const renderIcon = () => {
    switch (reason) {
      case 'fome':
        return <Droplets className="w-12 h-12 text-red-500 animate-pulse" />;
      case 'humanidade':
        return <Ghost className="w-12 h-12 text-amber-500 animate-pulse" />;
      case 'suspeita':
        return <Crosshair className="w-12 h-12 text-blue-500 animate-pulse" />;
      default:
        return <Skull className="w-12 h-12 text-zinc-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-lg flex items-center justify-center p-4">
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border-2 border-red-950/80 bg-gradient-to-b from-zinc-950 via-black to-zinc-950 p-6 md:p-8 shadow-2xl shadow-red-950/80">
        {/* Glow vignette */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-40 bg-red-900/20 blur-3xl rounded-full pointer-events-none" />

        <div className="text-center mb-6">
          <div className="inline-flex p-4 rounded-full bg-zinc-900/90 border border-zinc-800 shadow-2xl mb-4">
            {renderIcon()}
          </div>
          <span className="block text-xs font-mono uppercase tracking-widest text-red-500 mb-1">
            Fim da Não-Vida
          </span>
          <h2 className="font-serif text-2xl md:text-3xl font-extrabold text-zinc-100 tracking-wide">
            {details.titulo}
          </h2>
          <p className="text-xs md:text-sm text-zinc-400 font-mono mt-1">
            {details.subtitulo}
          </p>
        </div>

        {/* Narrative explanation */}
        <div className="p-5 rounded-xl bg-zinc-950/90 border border-red-950/50 mb-6 shadow-inner">
          <p className="text-sm md:text-base text-zinc-300 leading-relaxed font-sans text-justify">
            {details.descricao}
          </p>
        </div>

        {/* Match Statistics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
          <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-400 mb-1">
              <Clock className="w-3 h-3 text-red-400" />
              <span>Hora</span>
            </div>
            <span className="font-mono text-sm font-bold text-zinc-200">
              {finalAttributes.horario}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-400 mb-1">
              <ShieldAlert className="w-3 h-3 text-red-400" />
              <span>Rodadas</span>
            </div>
            <span className="font-mono text-sm font-bold text-zinc-200">
              {finalAttributes.rodada} / 7
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-400 mb-1">
              <span>Fome</span>
            </div>
            <span className={`font-mono text-sm font-bold ${finalAttributes.fome >= 5 ? 'text-red-400' : 'text-zinc-300'}`}>
              {finalAttributes.fome}/5
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-400 mb-1">
              <span>Suspeita</span>
            </div>
            <span className={`font-mono text-sm font-bold ${finalAttributes.suspeita >= 5 ? 'text-blue-400' : 'text-zinc-300'}`}>
              {finalAttributes.suspeita}/5
            </span>
          </div>
        </div>

        {/* Restart Button */}
        <button
          onClick={() => {
            sound.playCardFlip();
            onRestart();
          }}
          className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-red-950 via-red-900 to-red-950 hover:from-red-900 hover:to-red-800 text-white font-serif font-bold text-sm md:text-base tracking-wider uppercase flex items-center justify-center gap-2 border border-red-700/60 shadow-lg shadow-red-950/80 hover:shadow-red-900/80 transition-all cursor-pointer active:scale-[0.99]"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Despertar em uma Nova Noite</span>
        </button>
      </div>
    </div>
  );
};
