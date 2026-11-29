import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

// CNJ can be entered with or without its punctuation. Never bypass the caller's RLS.
function caseSearchFilters(term: string): string {
  const clean = term.trim().replace(/[%_\\,()"*]/g, '');
  if (!clean) return '';
  const filters = ['title', 'reference', 'cnj_number', 'claimant', 'defendant'].map(field => field + '.ilike.%' + clean + '%');
  if (/^[0-9.\-\s]+$/.test(clean)) {
    const digits = clean.replace(/\D/g, '');
    if (digits.length === 20) {
      const canonical = digits.slice(0, 7) + '-' + digits.slice(7, 9) + '.' + digits.slice(9, 13) + '.' + digits.slice(13, 14) + '.' + digits.slice(14, 16) + '.' + digits.slice(16);
      filters.push('cnj_number.eq.' + canonical, 'cnj_number.eq.' + digits);
    }
  }
  return [...new Set(filters)].join(',');
}

type LookupTable = 'amcf_contacts' | 'amcf_cases' | 'amcf_organizations' | 'amcf_opportunities';
export default function LookupInput({ table, value, onChange, disabled, required, label }: { table: LookupTable; value: string; onChange: (id: string) => void; disabled?: boolean; required?: boolean; label: string }) {
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const column = table === 'amcf_cases' || table === 'amcf_opportunities' ? 'title' : 'name';
  const selection = table === 'amcf_cases' ? 'id,reference,title,cnj_number,claimant,defendant,court_unit' : table === 'amcf_organizations' ? 'id,name' : table === 'amcf_opportunities' ? 'id,title' : 'id,name';
  const selected = useQuery({ queryKey: ['lookup-selected', table, value], enabled: !!value, queryFn: async () => { const result = await supabase.from(table).select(selection).eq('id', value).maybeSingle(); if (result.error) throw result.error; return result.data as unknown as Record<string, string> | null; } });
  const options = useQuery({ queryKey: ['lookup', table, term], enabled: !disabled, queryFn: async () => { let query = supabase.from(table).select(selection).order(column).limit(30); if (term) { const clean = term.replace(/[%_\\,()]/g, ''); if (table === 'amcf_cases') { const filters = caseSearchFilters(term); if (filters) query = query.or(filters); } else if (clean) query = query.ilike(column, `%${clean}%`); } const result = await query; if (result.error) throw result.error; return result.data as unknown as Record<string, string>[]; } });
  const all = [...(selected.data ? [selected.data] : []), ...(options.data || []).filter(o => o.id !== value)];
  return <div className="space-y-2">{!disabled && <div className="flex gap-2"><Input aria-label={`Buscar ${label.toLowerCase()}`} placeholder={table === 'amcf_cases' ? 'Número CNJ, referência ou parte…' : 'Busque por nome…'} value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setTerm(search); } }} /><Button type="button" variant="outline" onClick={() => setTerm(search)}>Buscar</Button></div>}<select className="native-select" aria-label={label} required={required} disabled={disabled} value={value} onChange={e => onChange(e.target.value)}><option value="">Selecione…</option>{all.map(o => <option key={o.id} value={o.id}>{table === 'amcf_cases' ? `${o.cnj_number || o.reference || 'Sem nº'} · ${o.title}` : o[column]}</option>)}</select>{options.isError && <p className="text-xs text-destructive">Não foi possível buscar opções. Tente novamente.</p>}{!disabled && <p className="text-[11px] text-muted-foreground">Até 30 resultados por busca.</p>}</div>;
}
