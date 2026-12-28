'use client';
import { useState, useMemo, useEffect } from 'react';

const TIPO_LABEL: Record<string, string> = {
  particulares_novas: 'Particulares · Nova',
  particulares_anuladas: 'Particulares · Anulada',
  empresas_novas: 'Empresas · Nova',
  empresas_anuladas: 'Empresas · Anulada',
  diversificacao: 'Diversificação · Venda',
};

export default function ApoliceForm3cc({
  colaboradores, ramosPart, ramosEmp, ramosDiv, v1DataFim,
}: {
  colaboradores: Array<{ id: number; nome: string; loja: string }>;
  ramosPart: string[]; ramosEmp: string[]; ramosDiv: string[];
  v1DataFim: string | null;
}) {
  const ramosPartUteis = useMemo(
    () => ramosPart.filter(r => r !== 'Financeiros'),
    [ramosPart]
  );

  const ramoMap = useMemo(() => ({
    particulares_novas: ramosPartUteis,
    particulares_anuladas: ramosPartUteis,
    empresas_novas: ramosEmp,
    empresas_anuladas: ramosEmp,
    diversificacao: ramosDiv,
  } as const), [ramosPartUteis, ramosEmp, ramosDiv]);

  const [colab, setColab] = useState<number | ''>('');
  const [tipo, setTipo] = useState<keyof typeof ramoMap>('particulares_novas');
  const [ramo, setRamo] = useState(ramoMap.particulares_novas[0] ?? '');
  const [num, setNum] = useState('');
  const [produto, setProduto] = useState('');
  const [notas, setNotas] = useState('');
  const [qty, setQty] = useState(1);
  const [contaV1, setContaV1] = useState(false);
  const [contaDiv, setContaDiv] = useState(false);
  const [ramoDiv, setRamoDiv] = useState(ramosDiv[0] ?? '');
  const [status, setStatus] = useState<'idle'|'sending'|'done'|'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const showV1Checkbox = !!v1DataFim && (tipo === 'particulares_novas' || tipo === 'particulares_anuladas');
  const showDivCheckbox = tipo === 'particulares_novas' || tipo === 'empresas_novas';

  // Sugerir família div automaticamente baseada no ramo
  useEffect(() => {
    if (!contaDiv || !ramo) return;
    const map: Record<string,string> = {
      'Financeiros': 'Financeiros',
      'Vida Risco': 'Vida Risco', 'PVF': 'Vida Risco', 'Vida Gerações+': 'Vida Risco',
      'Responsabilidade Civil': 'Responsabilidade Civil',
      'Proteção Jurídica': 'Responsabilidade Civil',
    };
    const sug = map[ramo];
    if (sug && ramosDiv.includes(sug)) setRamoDiv(sug);
  }, [contaDiv, ramo, ramosDiv]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!colab) return;
    setStatus('sending'); setError(null);
    const body: Record<string, any> = {
      colaborador_id: colab, tipo_movimento: tipo, ramo,
      num_apolice: num || null, produto: produto || null, notas: notas || null,
      quantidade: qty,
    };
    if (showV1Checkbox && contaV1 && v1DataFim) {
      body.data_lancamento = v1DataFim;
    }
    const res = await fetch('/api/apolices-3cc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setStatus('error'); setError(d.error || 'Erro');
      return;
    }

    // Diversificação espelho — sempre quantidade 1
    if (showDivCheckbox && contaDiv && ramoDiv) {
      try {
        await fetch('/api/apolices-3cc', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            colaborador_id: colab,
            tipo_movimento: 'diversificacao',
            ramo: ramoDiv,
            num_apolice: num || null,
            produto: produto || null,
            notas: (notas || '') + ' [div espelho]',
            quantidade: 1,
          }),
        });
      } catch {}
    }

    setStatus('done');
    setNum(''); setProduto(''); setNotas(''); setQty(1); setContaDiv(false);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Colaborador</label>
        <select value={colab} onChange={e => setColab(Number(e.target.value))} required
                className="w-full border rounded px-2 py-1.5">
          <option value="">— escolher —</option>
          {colaboradores.map(c => (
            <option key={c.id} value={c.id}>{c.loja} · {c.nome}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Tipo</label>
        <select value={tipo} onChange={e => {
          const t = e.target.value as keyof typeof ramoMap;
          setTipo(t); setRamo(ramoMap[t][0] ?? '');
        }} className="w-full border rounded px-2 py-1.5">
          {Object.keys(TIPO_LABEL).map(k => <option key={k} value={k}>{TIPO_LABEL[k]}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Ramo / Produto</label>
        <select value={ramo} onChange={e => setRamo(e.target.value)} className="w-full border rounded px-2 py-1.5">
          {ramoMap[tipo].map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Quantidade (UR)</label>
        <input type="number" min="1" max="500" value={qty}
               onChange={e => setQty(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
               className="w-full border rounded px-2 py-1.5"/>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Nº apólice (opcional)</label>
        <input value={num} onChange={e => setNum(e.target.value)}
               className="w-full border rounded px-2 py-1.5"/>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Produto (opcional)</label>
        <input value={produto} onChange={e => setProduto(e.target.value)}
               className="w-full border rounded px-2 py-1.5"/>
      </div>
      <div className="md:col-span-2">
        <label className="block text-sm font-medium mb-1">Notas (opcional)</label>
        <input value={notas} onChange={e => setNotas(e.target.value)}
               className="w-full border rounded px-2 py-1.5"/>
      </div>

      {showV1Checkbox && (
        <div className="md:col-span-2 border border-amber-200 bg-amber-50/30 rounded p-3">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={contaV1} onChange={e => setContaV1(e.target.checked)} className="mt-1"/>
            <div>
              <div><strong>Correção V1</strong> — esta apólice conta para a Velocidade (fechada em {v1DataFim}).</div>
              <div className="text-xs text-slate4 mt-1">
                Marcado: grava com data {v1DataFim} → conta em V1 e Ciclo Actual.<br/>
                Desmarcado: grava com data de hoje → conta só no Ciclo Actual (pós-V1).
              </div>
            </div>
          </label>
        </div>
      )}

      {showDivCheckbox && (
        <div className="md:col-span-2 border border-head/20 bg-head/5 rounded p-3">
          <label className="flex items-center gap-2 text-sm flex-wrap">
            <input type="checkbox" checked={contaDiv} onChange={e => setContaDiv(e.target.checked)}/>
            <span>Conta também para <strong>Diversificação (V4)</strong></span>
            {contaDiv && (
              <>
                <span className="text-xs text-slate4 ml-2">Família:</span>
                <select value={ramoDiv} onChange={e => setRamoDiv(e.target.value)}
                        className="border rounded px-2 py-1 text-sm">
                  {ramosDiv.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </>
            )}
          </label>
          {contaDiv && (
            <div className="text-xs text-slate4 italic mt-2">
              Conta sempre como <strong>1 apólice</strong> na Diversificação, independentemente da quantidade do ciclo.
            </div>
          )}
        </div>
      )}

      <div className="md:col-span-2">
        <button type="submit" disabled={status==='sending'}
                className="bg-head text-white px-6 py-2 rounded font-semibold hover:bg-headDark disabled:opacity-50">
          {status==='sending' ? 'A enviar…' : 'Adicionar'}
        </button>
        {status==='done' && <span className="ml-3 text-green-700 text-sm">✓ Apólice adicionada</span>}
        {status==='error' && <span className="ml-3 text-red-700 text-sm">Erro: {error}</span>}
      </div>
    </form>
  );
}
