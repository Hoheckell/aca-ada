import React, { useEffect } from 'react';
import { RotateCcw, Sunrise, Trophy, Droplet, Heart, Eye, CheckCircle2 } from 'lucide-react';
import { PlayerAttributes } from '../types/game';
import { sound } from '../utils/soundEffects';

interface VictoryModalProps {
  finalAttributes: PlayerAttributes;
  onRestart: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  finalAttributes,
  onRestart,
}) => {
  useEffect(() => {
    sound.playVictory();
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-lg flex items-center justify-center p-4">
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border-2 border-amber-600/60 bg-gradient-to-b from-zinc-950 via-zinc-900 to-black p-6 md:p-8 shadow-2xl shadow-amber-950/60">
        {/* Golden dawn glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-44 bg-amber-500/15 blur-3xl rounded-full pointer-events-none" />

        <div className="text-center mb-6">
          <div className="inline-flex p-4 rounded-full bg-zinc-900/90 border border-amber-500/40 shadow-2xl mb-4">
            <Sunrise className="w-12 h-12 text-amber-400 animate-pulse" />
          </div>
          <span className="block text-xs font-mono uppercase tracking-widest text-amber-400 mb-1">
            05:00 • Alvorada nos Céus
          </span>
          <h2 className="font-serif text-2xl md:text-3xl font-extrabold text-zinc-100 tracking-wide">
            Sobrevivência Garantida
          </h2>
          <p className="text-xs md:text-sm text-zinc-400 font-mono mt-1">
            Você resistiu a todas as 7 rodadas da madrugada
          </p>
        </div>

        {/* Narrative */}
        <div className="p-5 rounded-xl bg-zinc-950/90 border border-amber-950/50 mb-6 shadow-inner space-y-3">
          <p className="text-sm md:text-base text-zinc-200 leading-relaxed font-sans text-justify">
            Os primeiros reflexos da aurora tocam o topo dos arranha-céus na metrópole gótica.
            Você desce as escadas de concreto até as entranhas blindadas do seu refúgio, trancando os três ferrolhos de aço.
          </p>
          <p className="text-sm md:text-base text-zinc-300 leading-relaxed font-sans text-justify">
            Nem o xerife da Camarilla, nem a fúria da Segunda Inquisição e nem a Besta do Sangue puderam reclamar sua cinza nesta noite.
            A Máscara foi mantida intacta e seu lugar na corte das trevas está assegurado por mais um ciclo.
          </p>
        </div>

        {/* Final Status Scorecard */}
        <div className="mb-6">
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
            Balanço da Madrugada
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-zinc-400 mb-1">
                <Droplet className="w-3.5 h-3.5 text-red-400" />
                <span>Fome Final</span>
              </div>
              <span className="font-mono text-base font-bold text-zinc-200">
                {finalAttributes.fome} / 5
              </span>
            </div>

            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-zinc-400 mb-1">
                <Heart className="w-3.5 h-3.5 text-amber-400" />
                <span>Humanidade</span>
              </div>
              <span className="font-mono text-base font-bold text-zinc-200">
                {finalAttributes.humanidade} / 5
              </span>
            </div>

            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-zinc-400 mb-1">
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                <span>Suspeita</span>
              </div>
              <span className="font-mono text-base font-bold text-zinc-200">
                {finalAttributes.suspeita} / 5
              </span>
            </div>
          </div>
        </div>

        {/* Play Again Button */}
        <button
          onClick={() => {
            sound.playCardFlip();
            onRestart();
          }}
          className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-700 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-zinc-950 font-serif font-bold text-sm md:text-base tracking-wider uppercase flex items-center justify-center gap-2 border border-amber-400/60 shadow-lg shadow-amber-950/80 hover:shadow-amber-900/80 transition-all cursor-pointer active:scale-[0.99]"
        >
          <RotateCcw className="w-4 h-4 text-zinc-950" />
          <span>Jogar Outra Noite</span>
        </button>
      </div>
    </div>
  );
};
