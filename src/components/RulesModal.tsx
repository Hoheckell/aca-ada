import React, { useEffect } from 'react';
import { X, Droplet, Heart, Eye, Clock, ShieldCheck, Skull } from 'lucide-react';
import { sound } from '../utils/soundEffects';

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playCardFlip();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-red-950/70 bg-gradient-to-b from-zinc-950 via-zinc-900 to-black p-6 md:p-8 shadow-2xl shadow-red-950/50">
        {/* Close Button */}
        <button
          onClick={() => {
            sound.playCardFlip();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 border border-zinc-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <span className="text-[11px] font-mono uppercase tracking-widest text-red-500">
            Códice da Máscara
          </span>
          <h2 className="font-serif text-2xl font-bold text-zinc-100 mt-1">
            Regras de Sobrevivência
          </h2>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Sobreviva das 23h às 05h na metrópole gótica
          </p>
        </div>

        {/* Core Attributes */}
        <div className="space-y-4 mb-6">
          <h3 className="font-serif text-sm font-bold text-zinc-300 uppercase tracking-wider border-b border-zinc-800 pb-1">
            Os Três Atributos Vitais
          </h3>

          <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-red-950/50">
            <div className="flex items-center gap-2 text-red-400 font-serif font-bold text-sm mb-1">
              <Droplet className="w-4 h-4" />
              <span>Fome (1 a 5 • Início: 2)</span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              Mede a sede de sangue da Besta. Alimentar-se reduz a Fome; usar certas Disciplinas ou passar a noite sem sangue pode aumentá-la.{' '}
              <strong className="text-red-400">Ao atingir 5, você entra em Frenesi incontrolável e é destruído pela Camarilla (Game Over).</strong>
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-amber-950/50">
            <div className="flex items-center gap-2 text-amber-400 font-serif font-bold text-sm mb-1">
              <Heart className="w-4 h-4" />
              <span>Humanidade (0 a 5 • Início: 4)</span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              Sua âncora moral contra a monstruosidade. Matar inocentes ou agir com crueldade desmedida corrói sua alma.{' '}
              <strong className="text-amber-400">Ao atingir 0, a Besta assume totalmente o controle e você se torna um monstro irracional (Game Over).</strong>
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-blue-950/50">
            <div className="flex items-center gap-2 text-blue-400 font-serif font-bold text-sm mb-1">
              <Eye className="w-4 h-4" />
              <span>Suspeita (1 a 5 • Início: 1)</span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              O nível de alerta dos mortais e das forças de segurança. Quebrar a Máscara, exibir poderes em público ou deixar testemunhas eleva este risco.{' '}
              <strong className="text-blue-400">Ao atingir 5, a Segunda Inquisição cerca seu rastro e incinera seu corpo (Game Over).</strong>
            </p>
          </div>
        </div>

        {/* Rounds and Flow */}
        <div className="space-y-3 mb-6">
          <h3 className="font-serif text-sm font-bold text-zinc-300 uppercase tracking-wider border-b border-zinc-800 pb-1">
            Jornada Noturna
          </h3>

          <div className="flex items-start gap-3 text-xs text-zinc-300 leading-relaxed">
            <Clock className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p>
              A noite é composta por <strong>7 rodadas consecutivas</strong>, iniciando às <strong>23h</strong> e avançando uma hora a cada encontro resolvido até as <strong>05h</strong>.
            </p>
          </div>

          <div className="flex items-start gap-3 text-xs text-zinc-300 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              Se você sobreviver à 7ª rodada mantendo Fome menor que 5, Humanidade acima de 0 e Suspeita abaixo de 5, alcançará seu refúgio antes da alvorada e conquistará a <strong>Vitória</strong>.
            </p>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={() => {
            sound.playCardFlip();
            onClose();
          }}
          className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 font-serif font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
        >
          Retornar às Sombras
        </button>
      </div>
    </div>
  );
};
