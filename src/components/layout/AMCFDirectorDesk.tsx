import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, ClipboardList, Clock3, ListChecks, RefreshCw, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
const kinds:Record<string,string>={radar_triage:'Conferência administrativa',radar_review:'Revisão técnica',document:'Documento',task:'Tarefa cadastrada'};
const fmt=(v:string)=>new Date(v).toLocaleString('pt-BR',{timeZone:'America/Bahia',dateStyle:'short',timeStyle:'short'});
export default function AMCFDirectorDesk({memberId}:{memberId:string}){
 const [page,setPage]=useState(0);
 const [history,setHistory]=useState(false);
 const q=useQuery({queryKey:['amcf-director-v12',memberId,history,page],staleTime:60000,refetchInterval:120000,refetchOnWindowFocus:true,queryFn:async()=>{
  const [list,open,closed,reports]=await Promise.all([
   supabase.from('amcf_director_assignments').select('id,source_kind,source_id,case_id,title,guidance,priority,state,first_seen_at,last_seen_at,resolved_at',{count:'exact'}).eq('member_id',memberId).eq('state',history?'resolved':'open').order('priority',{ascending:true}).order('first_seen_at').range(page*10,page*10+9),
   supabase.from('amcf_director_assignments').select('id',{count:'exact',head:true}).eq('member_id',memberId).eq('state','open'),
   supabase.from('amcf_director_assignments').select('id',{count:'exact',head:true}).eq('member_id',memberId).eq('state','resolved'),
   supabase.from('amcf_notifications').select('id,title,body,created_at').eq('member_id',memberId).in('resource',['amcf_v12_daily','amcf_v12_followup','amcf_v12_supervision']).order('created_at',{ascending:false}).limit(4)
  ]);
  if(list.error||open.error||closed.error||reports.error)throw new Error('Não foi possível consultar a fila individual.');
  return {items:list.data||[],total:list.count||0,open:open.count||0,closed:closed.count||0,reports:reports.data||[]};
 }});
 const d=q.data;
 return <section className="amcf-director-desk overflow-hidden rounded-xl border border-gold/30" aria-label="Diretora digital: fila individual">
  <div className="amcf-director-head flex flex-wrap items-center justify-between gap-3 bg-[#0e2039] px-4 py-4 text-[#f1e4c6]"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e8d4a6]/40"><Sparkles size={20}/></span><div><p className="text-[10px] font-semibold tracking-widest opacity-75">AMCF INTELLIGENCE V12</p><h3 className="mt-1 text-base font-semibold">Minha diretora operacional</h3><p className="mt-1 text-xs opacity-75">Distribuição e acompanhamento a cada 15 minutos</p></div></div><Button variant="outline" size="sm" onClick={()=>void q.refetch()} disabled={q.isFetching} className="text-foreground" aria-label="Atualizar minha fila"><RefreshCw size={14}/></Button></div>
  <div className="space-y-4 p-4">
   {q.isError&&<p role="alert" className="text-xs text-destructive">Fila indisponível. Não considere ausência de dados como ausência de pendências.</p>}
   <div className="grid gap-2 sm:grid-cols-2">
    <div className="rounded-lg border p-3"><ClipboardList size={17}/><strong className="mt-2 block text-2xl tabular-nums">{d?.open??'—'}</strong><p className="text-xs text-muted-foreground">Orientações abertas</p></div>
    <div className="rounded-lg border p-3"><CheckCircle2 size={17}/><strong className="mt-2 block text-2xl tabular-nums">{d?.closed??'—'}</strong><p className="text-xs text-muted-foreground">Orientações encerradas pela origem</p></div>
   </div>
   <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 text-sm font-semibold"><ListChecks size={16}/>Minha fila de trabalho</h4><div className="flex gap-1"><Button size="sm" variant={!history?'default':'outline'} onClick={()=>{setHistory(false);setPage(0);}}>Abertas</Button><Button size="sm" variant={history?'default':'outline'} onClick={()=>{setHistory(true);setPage(0);}}>Histórico</Button></div></div>
   {q.isPending&&<p className="text-xs text-muted-foreground">Consultando atividades…</p>}
   {d?.items.length===0&&!q.isError&&<p className="text-xs text-muted-foreground">{history?'Nenhuma orientação encerrada.':'Nenhuma orientação aberta atribuída à sua conta neste ciclo.'}</p>}
   <div className="space-y-2">{d?.items.map(a=>{
     const route=a.source_kind.startsWith('radar')?'/nomeacoes?ocorrencia='+encodeURIComponent(a.source_id):a.source_kind==='document'&&a.case_id?'/casos/'+encodeURIComponent(a.case_id):'/tarefas';
     return <article key={a.id} className="rounded-md border p-3"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{kinds[a.source_kind]||a.source_kind} · {a.state==='resolved'?'Encerrada':a.priority==='high'?'Prioritária':'Em acompanhamento'}</p><h5 className="mt-1 text-sm font-medium">{a.title}</h5><p className="mt-1 text-xs leading-5 text-muted-foreground">{a.guidance}</p><p className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground"><Clock3 size={11}/>Identificada em {fmt(a.first_seen_at)}{a.resolved_at?' · Encerrada em '+fmt(a.resolved_at):''}</p></div><Button asChild variant="outline" size="sm"><Link to={route}>Abrir origem<ArrowUpRight size={14}/></Link></Button></div></article>;
   })}</div>
   {d&&(d.total>10||page>0)&&<div className="flex items-center justify-between gap-2"><Button size="sm" variant="outline" disabled={page===0} onClick={()=>setPage(v=>v-1)}>Anterior</Button><span className="text-xs text-muted-foreground">{page+1} / {Math.max(1,Math.ceil(d.total/10))}</span><Button size="sm" variant="outline" disabled={(page+1)*10>=d.total} onClick={()=>setPage(v=>v+1)}>Próxima</Button></div>}
   <p className="text-[11px] leading-5 text-muted-foreground">A fila acompanha o estado real do registro original. Encerrada significa que o critério deixou de se aplicar; não comprova conclusão de uma perícia. Nenhuma decisão jurídica é tomada automaticamente.</p>
   <section className="border-t pt-3"><h4 className="text-sm font-semibold">Relatórios e acompanhamentos individuais</h4>{d?.reports.map(n=><article key={n.id} className="mt-2 rounded-md bg-muted/40 p-3"><p className="text-xs font-semibold">{n.title}</p><p className="mt-1 text-xs leading-5">{n.body}</p><p className="mt-1 text-[10px] text-muted-foreground">{fmt(n.created_at)}</p></article>)}{d?.reports.length===0&&<p className="mt-2 text-xs text-muted-foreground">Nenhum relatório registrado ainda.</p>}<Link to="/central" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary underline">Todos os avisos<ArrowUpRight size={12}/></Link></section>
  </div>
 </section>;
}
