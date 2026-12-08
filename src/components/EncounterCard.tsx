import React from 'react';
import {
  MapPin,
  Flame,
  Eye,
  ShieldAlert,
  Radio,
  Wine,
  Camera,
  Crosshair,
  Crown,
  Users,
  AlertTriangle,
  Cross,
  Skull,
  HeartPulse,
  UserX,
  Compass,
  History,
} from 'lucide-react';
import { Encounter } from '../types/game';

interface EncounterCardProps {
  encounter: Encounter;
  isLoading?: boolean;
  contextNote?: string;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  UserX: <UserX className="w-8 h-8 text-red-400" />,
  ShieldAlert: <ShieldAlert className="w-8 h-8 text-amber-400" />,
  Flame: <Flame className="w-8 h-8 text-orange-400" />,
  Eye: <Eye className="w-8 h-8 text-indigo-400" />,
  Radio: <Radio className="w-8 h-8 text-blue-400" />,
  Wine: <Wine className="w-8 h-8 text-rose-400" />,
  Camera: <Camera className="w-8 h-8 text-cyan-400" />,
  Crosshair: <Crosshair className="w-8 h-8 text-red-500" />,
  Crown: <Crown className="w-8 h-8 text-yellow-500" />,
  Users: <Users className="w-8 h-8 text-zinc-300" />,
  AlertTriangle: <AlertTriangle className="w-8 h-8 text-amber-500" />,
  Cross: <Cross className="w-8 h-8 text-rose-500" />,
  Skull: <Skull className="w-8 h-8 text-purple-400" />,
  HeartPulse: <HeartPulse className="w-8 h-8 text-red-400" />,
};

export const EncounterCard: React.FC<EncounterCardProps> = ({
  encounter,
  isLoading,
  contextNote,
}) => {
  const icon = ICON_MAP[encounter.icone] || <Compass className="w-8 h-8 text-red-400" />;

  return (
    <div className="w-full max-w-2xl mx-auto px-4 my-2">
      <div className="relative overflow-hidden rounded-2xl border border-red-950/60 bg-gradient-to-b from-zinc-900/90 via-zinc-950/95 to-black p-6 md:p-8 shadow-2xl shadow-black/80 backdrop-blur-md">
        {/* Subtle gothic background filigree / glow */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-red-950/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-60 h-60 bg-purple-950/15 rounded-full blur-3xl pointer-events-none" />

        {/* Location & category header */}
        <div className="flex items-center justify-between gap-2 mb-4 border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2 text-xs font-mono text-red-400/90">
            <MapPin className="w-3.5 h-3.5 text-red-500" />
            <span className="tracking-wide">{encounter.localizacao}</span>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-zinc-900 text-zinc-400 border border-zinc-800">
            Incidente
          </span>
        </div>

        {/* Encounter Icon & Title */}
        <div className="flex items-start gap-4 mb-3">
          <div className="p-3 rounded-2xl bg-zinc-900/90 border border-red-950/60 shadow-inner shrink-0">
            {icon}
          </div>
          <div>
            <h2 className="font-serif text-xl md:text-2xl font-bold text-zinc-100 tracking-wide leading-tight">
              {encounter.titulo}
            </h2>
            <p className="text-xs text-zinc-400 font-mono mt-1">
              Decisão necessária sob as leis da Máscara
            </p>
          </div>
        </div>

        {/* Discreet Narrative Continuity Cue */}
        {contextNote && (
          <div className="my-3 px-3.5 py-2 rounded-xl bg-amber-950/30 border border-amber-800/40 text-amber-200/90 text-xs flex items-center gap-2.5 shadow-inner">
            <History className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-mono text-[11px] leading-relaxed tracking-wide">
              {contextNote}
            </span>
          </div>
        )}

        {/* Narrative Description */}
        <div className="relative mt-2 p-4 rounded-xl bg-zinc-950/60 border border-zinc-900 shadow-inner">
          <p className="text-sm md:text-base text-zinc-300 leading-relaxed font-sans">
            {encounter.descricao}
          </p>
        </div>

        {/* Loading overlay when resolving */}
        {isLoading && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 z-10 transition-all">
            <div className="w-8 h-8 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
            <p className="text-xs font-mono text-red-400 tracking-widest uppercase animate-pulse">
              Consultando os oráculos da noite...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
