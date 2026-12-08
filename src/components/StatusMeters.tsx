import React from 'react';
import { Droplet, Heart, Eye, AlertCircle } from 'lucide-react';
import { PlayerAttributes } from '../types/game';

interface StatusMetersProps {
  attributes: PlayerAttributes;
  highlightedDeltas?: {
    delta_fome?: number;
    delta_humanidade?: number;
    delta_suspeita?: number;
  } | null;
}

export const StatusMeters: React.FC<StatusMetersProps> = ({ attributes, highlightedDeltas }) => {
  const { fome, humanidade, suspeita } = attributes;

  // Warnings when 1 point away from death
  const isHungerDanger = fome >= 4;
  const isHumanityDanger = humanidade <= 1;
  const isSuspicionDanger = suspeita >= 4;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-2">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* FOME (HUNGER): 1 to 5 */}
        <div
          className={`relative p-3 rounded-xl border transition-all duration-300 ${
            isHungerDanger
              ? 'bg-red-950/40 border-red-600 shadow-lg shadow-red-950/50 animate-pulse'
              : 'bg-zinc-950/70 border-zinc-800/90 hover:border-red-950'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <Droplet className={`w-4 h-4 ${isHungerDanger ? 'text-red-500 fill-red-500' : 'text-red-400'}`} />
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Fome</span>
            </div>
            <div className="flex items-center gap-1 font-mono text-sm">
              <span className={`font-bold ${isHungerDanger ? 'text-red-400 text-base' : 'text-zinc-200'}`}>
                {fome}
              </span>
              <span className="text-zinc-600 text-xs">/ 5</span>
              {highlightedDeltas?.delta_fome !== undefined && highlightedDeltas.delta_fome !== 0 && (
                <span
                  className={`text-xs font-bold ml-1 ${
                    highlightedDeltas.delta_fome > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {highlightedDeltas.delta_fome > 0 ? `+${highlightedDeltas.delta_fome}` : highlightedDeltas.delta_fome}
                </span>
              )}
            </div>
          </div>

          {/* Segmented pips (1 to 5) */}
          <div className="grid grid-cols-5 gap-1.5 mb-1.5">
            {[1, 2, 3, 4, 5].map((level) => {
              const active = level <= fome;
              const isDangerPip = level === 5;
              return (
                <div
                  key={level}
                  className={`h-2.5 rounded-sm transition-all duration-300 ${
                    active
                      ? isDangerPip
                        ? 'bg-red-600 shadow-md shadow-red-500/80 animate-ping'
                        : level >= 4
                        ? 'bg-red-500 shadow-sm shadow-red-500/50'
                        : 'bg-red-800'
                      : 'bg-zinc-900 border border-zinc-800/60'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-zinc-500">
            <span>Saciado (1)</span>
            <span className={isHungerDanger ? 'text-red-400 font-semibold flex items-center gap-0.5' : ''}>
              {isHungerDanger && <AlertCircle className="w-2.5 h-2.5 inline" />}
              Frenesi (5)
            </span>
          </div>
        </div>

        {/* HUMANIDADE (HUMANITY): 0 to 5 */}
        <div
          className={`relative p-3 rounded-xl border transition-all duration-300 ${
            isHumanityDanger
              ? 'bg-amber-950/40 border-amber-600 shadow-lg shadow-amber-950/50 animate-pulse'
              : 'bg-zinc-950/70 border-zinc-800/90 hover:border-amber-950'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <Heart className={`w-4 h-4 ${isHumanityDanger ? 'text-amber-500' : 'text-amber-400'}`} />
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Humanidade</span>
            </div>
            <div className="flex items-center gap-1 font-mono text-sm">
              <span className={`font-bold ${isHumanityDanger ? 'text-amber-400 text-base' : 'text-zinc-200'}`}>
                {humanidade}
              </span>
              <span className="text-zinc-600 text-xs">/ 5</span>
              {highlightedDeltas?.delta_humanidade !== undefined && highlightedDeltas.delta_humanidade !== 0 && (
                <span
                  className={`text-xs font-bold ml-1 ${
                    highlightedDeltas.delta_humanidade > 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {highlightedDeltas.delta_humanidade > 0 ? `+${highlightedDeltas.delta_humanidade}` : highlightedDeltas.delta_humanidade}
                </span>
              )}
            </div>
          </div>

          {/* Segmented pips (1 to 5) */}
          <div className="grid grid-cols-5 gap-1.5 mb-1.5">
            {[1, 2, 3, 4, 5].map((level) => {
              const active = level <= humanidade;
              return (
                <div
                  key={level}
                  className={`h-2.5 rounded-sm transition-all duration-300 ${
                    active
                      ? level <= 1
                        ? 'bg-amber-600 shadow-sm shadow-amber-500/50'
                        : 'bg-amber-500 shadow-sm shadow-amber-500/30'
                      : 'bg-zinc-900 border border-zinc-800/60'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-zinc-500">
            <span className={isHumanityDanger ? 'text-amber-400 font-semibold flex items-center gap-0.5' : ''}>
              {isHumanityDanger && <AlertCircle className="w-2.5 h-2.5 inline" />}
              Besta (0)
            </span>
            <span>Mortal (5)</span>
          </div>
        </div>

        {/* SUSPEITA (SUSPICION): 1 to 5 */}
        <div
          className={`relative p-3 rounded-xl border transition-all duration-300 ${
            isSuspicionDanger
              ? 'bg-blue-950/40 border-blue-600 shadow-lg shadow-blue-950/50 animate-pulse'
              : 'bg-zinc-950/70 border-zinc-800/90 hover:border-blue-950'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <Eye className={`w-4 h-4 ${isSuspicionDanger ? 'text-blue-400' : 'text-blue-400/90'}`} />
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Suspeita</span>
            </div>
            <div className="flex items-center gap-1 font-mono text-sm">
              <span className={`font-bold ${isSuspicionDanger ? 'text-blue-400 text-base' : 'text-zinc-200'}`}>
                {suspeita}
              </span>
              <span className="text-zinc-600 text-xs">/ 5</span>
              {highlightedDeltas?.delta_suspeita !== undefined && highlightedDeltas.delta_suspeita !== 0 && (
                <span
                  className={`text-xs font-bold ml-1 ${
                    highlightedDeltas.delta_suspeita > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {highlightedDeltas.delta_suspeita > 0 ? `+${highlightedDeltas.delta_suspeita}` : highlightedDeltas.delta_suspeita}
                </span>
              )}
            </div>
          </div>

          {/* Segmented pips (1 to 5) */}
          <div className="grid grid-cols-5 gap-1.5 mb-1.5">
            {[1, 2, 3, 4, 5].map((level) => {
              const active = level <= suspeita;
              const isDangerPip = level === 5;
              return (
                <div
                  key={level}
                  className={`h-2.5 rounded-sm transition-all duration-300 ${
                    active
                      ? isDangerPip
                        ? 'bg-blue-600 shadow-md shadow-blue-500/80 animate-ping'
                        : level >= 4
                        ? 'bg-blue-500 shadow-sm shadow-blue-500/50'
                        : 'bg-blue-800'
                      : 'bg-zinc-900 border border-zinc-800/60'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-zinc-500">
            <span>Oculto (1)</span>
            <span className={isSuspicionDanger ? 'text-blue-400 font-semibold flex items-center gap-0.5' : ''}>
              {isSuspicionDanger && <AlertCircle className="w-2.5 h-2.5 inline" />}
              Inquisição (5)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
