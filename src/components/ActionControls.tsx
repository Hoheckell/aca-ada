import React, { useEffect } from 'react';
import { Swords, EyeOff, MessageSquare, Sparkles } from 'lucide-react';
import { EncounterAction, ActionStyle } from '../types/game';
import { sound } from '../utils/soundEffects';

interface ActionControlsProps {
  acoes: [EncounterAction, EncounterAction, EncounterAction];
  onSelectAction: (action: EncounterAction) => void;
  isLoading: boolean;
}

const STYLE_BADGES: Record<ActionStyle, { label: string; color: string; border: string; bg: string; icon: React.ReactNode }> = {
  sutil: {
    label: 'Sutil',
    color: 'text-emerald-400',
    border: 'border-emerald-900/60',
    bg: 'bg-emerald-950/20',
    icon: <EyeOff className="w-3.5 h-3.5 text-emerald-400" />,
  },
  violento: {
    label: 'Violento',
    color: 'text-red-400',
    border: 'border-red-900/60',
    bg: 'bg-red-950/20',
    icon: <Swords className="w-3.5 h-3.5 text-red-400" />,
  },
  social: {
    label: 'Social',
    color: 'text-amber-400',
    border: 'border-amber-900/60',
    bg: 'bg-amber-950/20',
    icon: <MessageSquare className="w-3.5 h-3.5 text-amber-400" />,
  },
  sobrenatural: {
    label: 'Disciplinas',
    color: 'text-purple-400',
    border: 'border-purple-900/60',
    bg: 'bg-purple-950/20',
    icon: <Sparkles className="w-3.5 h-3.5 text-purple-400" />,
  },
};

export const ActionControls: React.FC<ActionControlsProps> = ({ acoes, onSelectAction, isLoading }) => {
  // Support keyboard shortcuts 1, 2, 3
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLoading) return;
      if (e.key === '1' && acoes[0]) {
        sound.playActionSelect();
        onSelectAction(acoes[0]);
      } else if (e.key === '2' && acoes[1]) {
        sound.playActionSelect();
        onSelectAction(acoes[1]);
      } else if (e.key === '3' && acoes[2]) {
        sound.playActionSelect();
        onSelectAction(acoes[2]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [acoes, onSelectAction, isLoading]);

  return (
    <div className="w-full max-w-2xl mx-auto px-4 mt-2 mb-6">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-[11px] font-mono tracking-widest text-zinc-500 uppercase">
          Escolha sua reação
        </span>
        <span className="hidden sm:inline text-[10px] font-mono text-zinc-600">
          Atalhos do teclado: [1] [2] [3]
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {acoes.map((action, index) => {
          const styleInfo = STYLE_BADGES[action.estilo] || STYLE_BADGES.sutil;

          return (
            <button
              key={action.id}
              disabled={isLoading}
              onClick={() => {
                if (!isLoading) {
                  sound.playActionSelect();
                  onSelectAction(action);
                }
              }}
              className={`group relative text-left p-4 rounded-xl border transition-all duration-200 ${
                isLoading
                  ? 'opacity-40 cursor-not-allowed bg-zinc-950/50 border-zinc-900'
                  : 'bg-zinc-950/80 hover:bg-zinc-900/90 border-zinc-800 hover:border-red-800/80 hover:shadow-lg hover:shadow-red-950/30 active:scale-[0.99] cursor-pointer'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex items-center justify-center w-5 h-5 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-mono font-bold text-zinc-400 group-hover:text-red-400 group-hover:border-red-900/70 transition-colors">
                      {index + 1}
                    </span>
                    <h3 className="font-serif font-bold text-sm md:text-base text-zinc-200 group-hover:text-white transition-colors">
                      {action.label}
                    </h3>
                  </div>
                  <p className="text-xs text-zinc-400 pl-7 leading-relaxed font-sans">
                    {action.descricao}
                  </p>
                </div>

                <div
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono shrink-0 uppercase tracking-wider ${styleInfo.color} ${styleInfo.border} ${styleInfo.bg}`}
                >
                  {styleInfo.icon}
                  <span>{styleInfo.label}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
