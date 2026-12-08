import React, { useEffect } from 'react';
import { ArrowRight, Droplet, Heart, Eye, Sparkles } from 'lucide-react';
import { ResolutionResponse, EncounterAction } from '../types/game';
import { sound } from '../utils/soundEffects';

interface ResolutionModalProps {
  resolution: ResolutionResponse;
  actionChosen: EncounterAction;
  onContinue: () => void;
  nextHour: string;
  isTerminal: boolean; // if next is game over or victory
  consequenceDescription?: string;
}

export const ResolutionModal: React.FC<ResolutionModalProps> = ({
  resolution,
  actionChosen,
  onContinue,
  nextHour,
  isTerminal,
  consequenceDescription,
}) => {
  // Support Space or Enter to continue
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        sound.playCardFlip();
        onContinue();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onContinue]);

  return (
    <div className="fixed inset-0 z-40 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-red-900/60 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black p-6 md:p-8 shadow-2xl shadow-red-950/40 animate-in fade-in zoom-in-95 duration-200">
        {/* Glow header */}
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 mb-4">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <Sparkles className="w-4 h-4 text-red-500" />
            <span className="uppercase tracking-widest text-zinc-300">Consequência da Escolha</span>
          </div>
          <span className="text-[11px] font-mono text-red-400/90 bg-red-950/40 border border-red-900/50 px-2.5 py-0.5 rounded-full">
            {actionChosen.label}
          </span>
        </div>

        {/* Narrative consequence: exactly 2 sentences returned by the model */}
        <div className="my-5 p-5 rounded-xl bg-black/60 border border-red-950/40 space-y-3">
          <p className="font-serif text-base md:text-lg text-zinc-100 leading-relaxed italic">
            "{resolution.narrativa[0]}"
          </p>
          <p className="font-serif text-base md:text-lg text-zinc-300 leading-relaxed italic">
            "{resolution.narrativa[1]}"
          </p>
        </div>

        {/* Narrative Memory Consequence Alert if a flag was triggered */}
        {consequenceDescription && (
          <div className="mb-4 px-3.5 py-2 rounded-xl bg-amber-950/30 border border-amber-800/40 text-amber-200/90 text-xs flex items-center gap-2">
            <span className="font-mono text-[11px] leading-tight">
              ✦ <span className="font-semibold text-amber-300">Rastro Noturno:</span> {consequenceDescription}
            </span>
          </div>
        )}

        {/* Attribute Delta Badges */}
        <div className="my-4">
          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
            Efeitos nos Atributos
          </p>
          <div className="grid grid-cols-3 gap-2">
            {/* Fome Delta */}
            <div
              className={`p-2.5 rounded-xl border text-center transition-all ${
                resolution.delta_fome === 0
                  ? 'bg-zinc-900/40 border-zinc-800/60 text-zinc-500'
                  : resolution.delta_fome > 0
                  ? 'bg-red-950/40 border-red-700/60 text-red-400'
                  : 'bg-emerald-950/40 border-emerald-700/60 text-emerald-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-xs mb-1">
                <Droplet className="w-3.5 h-3.5" />
                <span className="font-semibold">Fome</span>
              </div>
              <div className="font-mono text-base font-bold">
                {resolution.delta_fome > 0
                  ? `+${resolution.delta_fome}`
                  : resolution.delta_fome === 0
                  ? '0'
                  : resolution.delta_fome}
              </div>
            </div>

            {/* Humanidade Delta */}
            <div
              className={`p-2.5 rounded-xl border text-center transition-all ${
                resolution.delta_humanidade === 0
                  ? 'bg-zinc-900/40 border-zinc-800/60 text-zinc-500'
                  : resolution.delta_humanidade > 0
                  ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-400'
                  : 'bg-amber-950/40 border-amber-700/60 text-amber-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-xs mb-1">
                <Heart className="w-3.5 h-3.5" />
                <span className="font-semibold">Humanidade</span>
              </div>
              <div className="font-mono text-base font-bold">
                {resolution.delta_humanidade > 0
                  ? `+${resolution.delta_humanidade}`
                  : resolution.delta_humanidade === 0
                  ? '0'
                  : resolution.delta_humanidade}
              </div>
            </div>

            {/* Suspeita Delta */}
            <div
              className={`p-2.5 rounded-xl border text-center transition-all ${
                resolution.delta_suspeita === 0
                  ? 'bg-zinc-900/40 border-zinc-800/60 text-zinc-500'
                  : resolution.delta_suspeita > 0
                  ? 'bg-red-950/40 border-red-700/60 text-red-400'
                  : 'bg-emerald-950/40 border-emerald-700/60 text-emerald-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-xs mb-1">
                <Eye className="w-3.5 h-3.5" />
                <span className="font-semibold">Suspeita</span>
              </div>
              <div className="font-mono text-base font-bold">
                {resolution.delta_suspeita > 0
                  ? `+${resolution.delta_suspeita}`
                  : resolution.delta_suspeita === 0
                  ? '0'
                  : resolution.delta_suspeita}
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6">
          <button
            onClick={() => {
              sound.playCardFlip();
              onContinue();
            }}
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-red-900 to-red-800 hover:from-red-800 hover:to-red-700 text-white font-serif font-bold text-sm md:text-base tracking-wider uppercase flex items-center justify-center gap-2 border border-red-600/50 shadow-lg shadow-red-950/60 hover:shadow-red-900/50 transition-all cursor-pointer active:scale-[0.99]"
          >
            <span>{isTerminal ? 'Ver Desfecho da Noite' : `Avançar para as ${nextHour}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-center text-[10px] text-zinc-500 font-mono mt-2">
            Pressione [Espaço] ou [Enter] para continuar
          </p>
        </div>
      </div>
    </div>
  );
};
