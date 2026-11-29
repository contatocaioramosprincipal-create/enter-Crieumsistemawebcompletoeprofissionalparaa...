import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Activity, ArrowUpRight, BellRing, Bot, ChevronDown, ChevronUp, CircleCheck, Clock3, FileWarning, Radar, RefreshCw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import AMCFDirectorDesk from './AMCFDirectorDesk';

type Props = { memberId:string; name:string; role:string; overview:boolean; canManage:boolean };
type CountResult = { count:number|null; error:unknown };
const numberOrNull=(r:CountResult)=>r.error?null:r.count;
const dateTime=(value:string|number|null|undefined)=>{if(!value)return 'Não registrado';const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('pt-BR',{timeZone:'America/Bahia',dateStyle:'short',timeStyle:'short'}):'Não registrado';};
const today=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bahia',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value||'').join('-');};
const plusDays=(day:string,n:number)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const countLabel=(n:number|null|undefined)=>n==null?'—':String(n);
export default function AMCFCommandCenter({memberId,name,role,overview,canManage}:Props){
 const [override,setOverride]=useState<boolean|null>(null);
 const [mode,setMode]=useState<'operations'|'direction'>(()=>canManage&&role!=='assistant'&&!/^sara\b/i.test(name)?'direction':'operations');
 const open=override??overview;
 const lastNotice=useRef<number|null>(null);
 const day=today();
 const data=useQuery({queryKey:['amcf-v11-copilot',memberId,day],staleTime:60000,refetchInterval:120000,refetchIntervalInBackground:false,refetchOnWindowFocus:true,queryFn:async()=>{
  const [mine,overdue,upcoming,notices,radar,runs,documents,movements]=await Promise.all([
   supabase.from('amcf_tasks').select('id',{count:'exact',head:true}).in('status',['pending','in_progress']).eq('responsible_id',memberId),
   supabase.from('amcf_tasks').select('id',{count:'exact',head:true}).in('status',['pending','in_progress']).lt('due_on',day),
   supabase.from('amcf_tasks').select('id',{count:'exact',head:true}).in('status',['pending','in_progress']).gte('due_on',day).lte('due_on',plusDays(day,7)),
   supabase.from('amcf_notifications').select('id,kind,title,created_at,case_id,resource',{count:'exact'}).eq('member_id',memberId).is('read_at',null).order('created_at',{ascending:false}).limit(5),
   supabase.from('amcf_appointment_leads').select('id',{count:'exact',head:true}).in('status',['pendente','em_analise','confirmada']),
   supabase.from('amcf_appointment_search_runs').select('id,status,started_at,finished_at,found,inserted,truncated').order('started_at',{ascending:false}).limit(3),
   supabase.from('amcf_documents').select('id',{count:'exact',head:true}).in('text_status',['falha','ocr_pendente','nao_suportado']),
   supabase.from('amcf_movements').select('id',{count:'exact',head:true}).eq('review_state','nova').in('classification',['requer_acao','possivel_prazo','agenda']),
  ]);
  return {mine:numberOrNull(mine),overdue:numberOrNull(overdue),upcoming:numberOrNull(upcoming),unread:numberOrNull(notices),radar:numberOrNull(radar),documents:numberOrNull(documents),movements:numberOrNull(movements),noticeRows:notices.error?null:notices.data||[],runs:runs.error?null:runs.data||[],partial:[mine,overdue,upcoming,notices,radar,runs,documents,movements].some(r=>!!r.error)};
 }});
 const d=data.data;
 useEffect(()=>{
  if(!d||d.noticeRows===null||data.isError)return;
  const times=d.noticeRows.map(row=>Date.parse(row.created_at)).filter(Number.isFinite);
  const newest=times.length?Math.max(...times):0;
  if(lastNotice.current!==null&&newest>lastNotice.current){
   const added=times.filter(t=>t>lastNotice.current!).length;
   if(added)toast.info(added===1?'AMCF: chegou um novo aviso.':'AMCF: chegaram '+added+' novos avisos.',{description:'Confira a Central operacional.'});
  }
  lastNotice.current=Math.max(lastNotice.current??0,newest);
 },[d,data.isError]);
 const ready=!!d&&!data.isError;
 const partial=!ready||d?.partial===true;
 const metrics=[
  {label:'Minhas tarefas',n:d?.mine,to:'/tarefas',icon:Clock3},
  {label:'Tarefas atrasadas',n:d?.overdue,to:'/tarefas',icon:Clock3,urgent:true},
  {label:'Próximos 7 dias',n:d?.upcoming,to:'/tarefas',icon:Clock3},
  {label:'Radar para conferência',n:d?.radar,to:'/nomeacoes',icon:Radar},
  {label:'Movimentações a revisar',n:d?.movements,to:'/central',icon:Activity,urgent:true},
  {label:'Documentos a revisar',n:d?.documents,to:'/documentos',icon:FileWarning,urgent:true},
 ];
 const sorted=mode==='operations'?metrics:[metrics[1],metrics[4],metrics[3],metrics[2],metrics[5],metrics[0]];
 const statusText=data.isPending?'Conectando aos dados…':data.isError?'Consulta indisponível':d?.partial?'Consulta parcial — confira as fontes':'Dados consultados com sucesso';
 const first=name.trim().split(/\s+/)[0]||'equipe';
 const next=sorted.find(x=>x.urgent&&x.n!=null&&x.n>0)||sorted.find(x=>x.n!=null&&x.n>0);
 return <section className="amcf-command-surface mb-5 overflow-hidden rounded-xl border border-gold/30 bg-card text-card-foreground shadow-sm" aria-label="Copiloto operacional AMCF">
  <div className="amcf-command-head flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3 sm:px-5">
   <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open} onClick={()=>setOverride(!open)}>
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-[#0e2039] text-[#e8d4a6]"><Bot size={21}/></span>
    <span className="min-w-0"><span className="block text-[10px] font-semibold tracking-[.15em] text-muted-foreground">AMCF INTELLIGENCE · DIRETORA DIGITAL</span><span className="mt-1 block text-sm font-semibold">{next&&ready?'Atenção: '+next.label:partial?statusText:'Acompanhamento da sua operação'}</span></span>
    {open?<ChevronUp size={16} className="shrink-0 text-muted-foreground"/>:<ChevronDown size={16} className="shrink-0 text-muted-foreground"/>}
   </button>
   <div className="flex shrink-0 flex-wrap items-center gap-2">
    <Button variant="outline" size="sm" asChild><Link to="/central"><BellRing size={15}/><span className="sr-only">Avisos não lidos: </span>{countLabel(d?.unread)}</Link></Button>
    <Button variant="outline" size="sm" onClick={()=>void data.refetch()} disabled={data.isFetching} aria-label="Atualizar dados do copiloto"><RefreshCw size={14} className={data.isFetching?'animate-spin':''}/></Button>
    <Button size="sm" asChild><Link to="/assistente-pericia"><Bot size={14}/>Conversar com a IA</Link></Button>
   </div>
  </div>
  {open&&<div className="space-y-4 p-4 sm:p-5">
   <div className="flex flex-wrap items-start justify-between gap-3">
    <div><p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{mode==='operations'?'Coordenação operacional':'Supervisão de casos'}</p><h2 className="mt-1 text-xl font-semibold tracking-tight">{first}, {ready?'organizei os indicadores disponíveis.':'estou consultando os indicadores.'}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Acompanhe o que precisa de ação, os registros do sistema e a situação das fontes oficiais.</p></div>
    {canManage&&<div className="flex gap-1 rounded-md border p-1" aria-label="Perspectiva do painel"><Button size="sm" variant={mode==='operations'?'default':'ghost'} aria-pressed={mode==='operations'} onClick={()=>setMode('operations')}>Operação</Button><Button size="sm" variant={mode==='direction'?'default':'ghost'} aria-pressed={mode==='direction'} onClick={()=>setMode('direction')}>Direção</Button></div>}
   </div>
   <div role="status" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className={'h-2 w-2 rounded-full '+(partial?'bg-amber-500':'bg-emerald-500')}/>{statusText}{data.dataUpdatedAt>0&&<span>· Última leitura: {dateTime(data.dataUpdatedAt)}</span>}<span>· Atualização a cada 2 minutos com o aplicativo aberto</span></div>
   {partial&&<p role="alert" className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-xs">Alguns indicadores podem estar indisponíveis ou desatualizados. Um traço não significa zero. Atualize antes de decidir.</p>}
   <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
    {sorted.map(({label,n,to,icon:Icon,urgent})=><Link key={label} to={to} className="min-w-0 rounded-lg border p-3 transition-colors hover:bg-muted/40"><div className="flex items-center justify-between"><Icon size={17} className={urgent&&n!=null&&n>0?'text-amber-600':'text-muted-foreground'}/><ArrowUpRight size={13} className="text-muted-foreground"/></div><strong className="mt-2 block text-2xl font-semibold tabular-nums">{countLabel(n)}</strong><span className="mt-1 block text-[11px] leading-4 text-muted-foreground">{label}</span></Link>)}
   </div>
   <AMCFDirectorDesk memberId={memberId}/>
   <div className="grid gap-3 lg:grid-cols-2">
    <section className="rounded-lg border p-4"><h3 className="flex items-center gap-2 text-sm font-semibold"><BellRing size={16}/>O que merece atenção agora</h3>
     {next&&ready?<div className="mt-3 rounded-md bg-muted/40 p-3"><p className="text-sm font-medium">{countLabel(next.n)} · {next.label}</p><p className="mt-1 text-xs text-muted-foreground">{next.to==='/nomeacoes'?'Confira o ato oficial antes de confirmar a nomeação.':next.to==='/documentos'?'Revise as falhas de leitura e os arquivos que exigem conferência.':'Revise a fila correspondente e as datas efetivamente registradas.'}</p><Link className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary underline" to={next.to}>Abrir prioridade <ArrowUpRight size={12}/></Link></div>:<p className="mt-3 text-xs text-muted-foreground">{partial?'Não foi possível confirmar todas as prioridades.':'Não encontrei pendências nestes indicadores. Continue acompanhando os casos.'}</p>}
     <div className="mt-3 space-y-2">{d?.noticeRows?.map(n=><Link key={n.id} to="/central" className="block rounded-md border px-3 py-2 hover:bg-muted/40"><span className="block break-words text-xs font-medium">{n.title}</span><span className="mt-1 block text-[11px] text-muted-foreground">{dateTime(n.created_at)} · {n.kind}</span></Link>)}{d?.noticeRows?.length===0&&<p className="text-xs text-muted-foreground">Nenhum aviso não lido na sua conta.</p>}</div>
     <Link to="/central" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary underline">Ver caixa de avisos <ArrowUpRight size={12}/></Link>
    </section>
    <section className="rounded-lg border p-4"><h3 className="flex items-center gap-2 text-sm font-semibold"><Activity size={16}/>Trabalho registrado pelo sistema</h3>
     <p className="mt-1 text-xs text-muted-foreground">Histórico real do Radar judicial. Não é uma simulação de atividade da IA.</p>
     {d?.runs===null?<p className="mt-3 text-xs text-muted-foreground">Histórico indisponível.</p>:d?.runs?.length===0?<p className="mt-3 text-xs text-muted-foreground">Nenhuma execução registrada.</p>:<div className="mt-3 space-y-2">{d?.runs?.map(r=><div key={r.id} className="flex items-start gap-3 rounded-md border p-3">{r.status==='ok'||r.status==='no_results'?<CircleCheck size={17} className="mt-0.5 shrink-0 text-emerald-600"/>:<Activity size={17} className="mt-0.5 shrink-0 text-amber-600"/>}<div className="min-w-0 flex-1"><p className="text-xs font-medium">{r.status==='ok'?'Consulta registrada':r.status==='no_results'?'Consulta sem ocorrências':'Consulta: '+r.status}</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">{dateTime(r.finished_at||r.started_at)} · {r.found??'—'} menções · {r.inserted??'—'} novos registros{r.truncated?' · cobertura parcial':''}</p></div></div>)}</div>}
     <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground"><ShieldCheck size={14}/> Ações e decisões judiciais exigem conferência humana.</div>
     <Link to="/nomeacoes" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary underline">Acompanhar Radar <ArrowUpRight size={12}/></Link>
    </section>
   </div>
  </div>}
 </section>;
}
