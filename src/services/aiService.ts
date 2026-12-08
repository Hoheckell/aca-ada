import { Encounter, EncounterAction, PlayerAttributes, ResolutionResponse } from '../types/game';

export async function requestActionResolution(
  encounter: Encounter,
  action: EncounterAction,
  currentState: PlayerAttributes,
  relevantFacts?: string[]
): Promise<ResolutionResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch('/api/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        encounter: {
          id: encounter.id,
          titulo: encounter.titulo,
          descricao: encounter.descricao,
        },
        action: {
          id: action.id,
          label: action.label,
          descricao: action.descricao,
          deltas: action.deltas,
        },
        currentState: {
          fome: currentState.fome,
          humanidade: currentState.humanidade,
          suspeita: currentState.suspeita,
          rodada: currentState.rodada,
          horario: currentState.horario,
        },
        relevantFacts: relevantFacts || [],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMsg = `Erro na comunicação com o servidor (${response.status})`;
      try {
        const errJson = await response.json();
        if (errJson?.error) {
          errorMsg = errJson.error;
        }
      } catch {
        // Fallback to HTTP status message
      }
      throw new Error(errorMsg);
    }

    const data = await response.json();

    // Validate that narrativa is an array of strings
    if (!data || !Array.isArray(data.narrativa) || data.narrativa.length === 0) {
      throw new Error('Resposta inválida recebida: narrativa ausente ou corrompida.');
    }

    const narrativa: [string, string] = [
      String(data.narrativa[0] || 'A noite reage friamente à sua escolha nas sombras.'),
      String(data.narrativa[1] || 'O silêncio sombrio da madrugada volta a imperar.'),
    ];

    // Mechanical deltas strictly validated from action.deltas
    const delta_fome = typeof data.delta_fome === 'number' && !isNaN(data.delta_fome)
      ? Math.max(-2, Math.min(2, Math.round(data.delta_fome)))
      : action.deltas.delta_fome;

    const delta_humanidade = typeof data.delta_humanidade === 'number' && !isNaN(data.delta_humanidade)
      ? Math.max(-2, Math.min(2, Math.round(data.delta_humanidade)))
      : action.deltas.delta_humanidade;

    const delta_suspeita = typeof data.delta_suspeita === 'number' && !isNaN(data.delta_suspeita)
      ? Math.max(-2, Math.min(2, Math.round(data.delta_suspeita)))
      : action.deltas.delta_suspeita;

    return {
      narrativa,
      delta_fome,
      delta_humanidade,
      delta_suspeita,
      tokens_used: data.tokens_used,
      fallback: data.fallback,
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('A requisição excedeu o tempo limite. Verifique sua conexão e tente novamente.');
    }
    // Re-throw so state is preserved and turn is not advanced
    throw error;
  }
}
