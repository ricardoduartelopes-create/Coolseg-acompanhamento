'use client';
import { useState } from 'react';

// Zerar incentivo (3CC): usado quando a Coolseg deixa de cumprir o ciclo.
// Todo o incentivo está condicionado a, no fim dos 4 meses, os saldos estarem cumpridos.
export default function ZerarIncentivoToggle3cc({ initial }: { initial: boolean }) {
  const [zerado, setZerado] = useState(initial);
  const [status, setStatus] = useState<'idle'|'saving'|'saved'|'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    const want = !zerado;
    const palavra = want ? 'ZERAR' : 'REPOR';
    const phrase = prompt(
      want
        ? `Confirmar: ZERAR todos os incentivos do 3.º CC?\n\nO site passa a mostrar 0 € e o valor que seria pago se o ciclo for cumprido.\n\nEscreve: ${palavra}`
        : `Confirmar: REPOR os incentivos do 3.º CC?\n\nEscreve: ${palavra}`
    );
    if (phrase !== palavra) return;

    setStatus('saving'); setError(null);
    const res = await fetch('/api/settings', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'incentivo_zerado_3cc', value: want ? '1' : '' }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setStatus('error'); setError(d.error ?? 'erro'); return;
    }
    setZerado(want); setStatus('saved');
    setTimeout(() => window.location.reload(), 800);
  }

  return (
    <div className={`bg-white rounded-xl shadow p-5 border-2 ${zerado ? 'border-red-400 bg-red-50/40' : 'border-slate3'}`}>
      <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
        <div className="text-sm uppercase text-slate4">Cumprimento de ciclo · 3CC</div>
        <span className={`text-xs px-2 py-0.5 rounded font-semibold ${zerado ? 'bg-red-200 text-red-900' : 'bg-green-100 text-green-800'}`}>
          {zerado ? 'Incentivo a 0 €' : 'Incentivo activo'}
        </span>
      </div>
      <div className="text-xl font-bold mt-1">Zerar incentivo (ciclo não cumprido)</div>
      <p className="text-sm text-slate4 mt-2 mb-3">
        Todo o incentivo depende de a Coolseg chegar ao fim dos 4 meses com os saldos cumpridos.
        Ao zerar, o Resumo e as Lojas mostram <strong>0 €</strong>, o valor que <strong>seria pago se cumprido</strong> e
        a lista do que falta. As vertentes continuam a mostrar o potencial. Pode ser reposto a qualquer momento.
      </p>
      <button onClick={toggle} disabled={status==='saving'}
              className={`px-4 py-2 rounded font-semibold text-sm disabled:opacity-50 ${
                zerado ? 'bg-green-700 text-white hover:bg-green-800' : 'bg-red-600 text-white hover:bg-red-700'}`}>
        {status==='saving' ? 'A guardar…' : status==='saved' ? '✓ Guardado' : zerado ? 'Repor incentivo' : 'Zerar incentivo'}
      </button>
      {error && <p className="text-sm text-red-700 mt-2">Erro: {error}</p>}
    </div>
  );
}
