import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Radar, RefreshCw, Plus, Eye, CheckCircle2, XCircle, FilePlus2, ExternalLink, Database, History, Globe2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/features/auth/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/data-table/PageHeader';
import QueryState from '@/components/data-table/QueryState';
import PublicationFullText from '@/pages/PublicationFullText';
import { institutionalContact, officialDirectory } from './amcfJudicialIntelligence';
import { dateLabel, errorMessage } from '@/lib/format';

const statuses:Record<string,string>={
 pendente:'Pendente de conferência',em_analise:'Em análise',
 confirmada:'Confirmada pela equipe',descartada:'Menção descartada',vinculada:'Vinculada ao CRM'
};
const digits=(s:string)=>String(s||'').replace(/\D/g,'');
const fmt=(s:string)=>{
 const d=digits(s);
 return d.length===20?d.replace(/^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$/,'$1-$2.$3.$4.$5.$6'):s;
};
const trusted=(url:string)=>url.startsWith('https://comunicaapi.pje.jus.br/api/v1/comunicacao/');
export default function RadarNomeacoesPage(){
 const {access}=useAuth(),manager=!!access?.capabilities.manage,memberId=access?.member?.id||'';
 const [searchParams,setSearchParams]=useSearchParams();
 const rawOccurrence=searchParams.get('ocorrencia')||'';
 const occurrence=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawOccurrence)?rawOccurrence:'';
 const [newTerm,setNewTerm]=useState(''),[filter,setFilter]=useState('pendente');
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState('');
 const [checking,setChecking]=useState<string|null>(null);
 const [tribunal,setTribunal]=useState(''),[text,setText]=useState('');
 const terms=useQuery({queryKey:['appointment-search-terms'],queryFn:async()=>{
  const r=await supabase.from('amcf_appointment_search_terms').select('*').order('created_at');
  if(r.error)throw r.error;return r.data;
 }});
 const leads=useQuery({queryKey:['appointment-leads'],queryFn:async()=>{
  const r=await supabase.from('amcf_appointment_leads').select('*').order('created_at',{ascending:false}).limit(250);
  if(r.error)throw r.error;return r.data;
 },refetchInterval:90000});
 const occurrenceQuery=useQuery({queryKey:['amcf-director-occurrence',memberId,occurrence],enabled:!!occurrence,queryFn:async()=>{const r=await supabase.from('amcf_appointment_leads').select('*').eq('id',occurrence).maybeSingle();if(r.error)throw r.error;return r.data;}});
 const runs=useQuery({queryKey:['appointment-search-runs'],queryFn:async()=>{
  const r=await supabase.from('amcf_appointment_search_runs').select('*').order('started_at',{ascending:false}).limit(12);
  if(r.error)throw r.error;return r.data;
 }});
 const history=useQuery({queryKey:['appointment-history-progress'],queryFn:async()=>{
   const r=await supabase.from('amcf_appointment_history_progress')
    .select('term_id,next_end_on,finished_on,windows_checked').limit(15);
   if(r.error)throw r.error;return r.data;
 }});
 const cases=useQuery({queryKey:['appointment-existing-cases'],queryFn:async()=>{
  const r=await supabase.from('amcf_cases').select('id,cnj_number,title').not('cnj_number','is',null).is('archived_at',null).limit(500);
  if(r.error)throw r.error;return r.data;
 }});
 const matches=(cnj:string|null)=>{const n=digits(cnj||'');return n.length===20?(cases.data||[]).filter(c=>digits(c.cnj_number||'')===n):[];};
 const existing=(cnj:string|null)=>{const found=matches(cnj);return found.length===1?found[0]:undefined;};
 const refresh=async()=>{await Promise.all([terms.refetch(),leads.refetch(),runs.refetch(),cases.refetch(),history.refetch()]);};
 const scan=async(mode:'daily'|'history'='daily')=>{
  setBusy(true);setFeedback('');
  try{
   const r=await supabase.functions.invoke('amcf-appointment-discovery',{body:{mode}});
   if(r.error||r.data?.ok!==true)throw new Error(r.data?.error||'Falha na consulta ao DJEN.');
   setFeedback(
     (mode==='history'?'Varredura histórica (uma semana por execução)':'Pesquisa recente')+
     ': '+(r.data.windows||0)+' janela(s) consultada(s), '+(r.data.found||0)+
     ' menções, '+(r.data.newLeads||0)+' novas. '+(r.data.truncated?
     'Algumas consultas atingiram o limite de paginação do DJEN. ':'')+
     'Toda possível nomeação exige conferência no tribunal.'
   );
   await refresh();
  }catch(e){setFeedback(e instanceof Error?e.message:'Consulta indisponível.');}
  finally{setBusy(false);}
 };
 const enrich=async(id:string)=>{
  setChecking(id);setFeedback('');
  try{
   const r=await supabase.functions.invoke('amcf-appointment-enrich',{body:{leadId:id}});
   if(r.error||r.data?.ok!==true)throw new Error(r.data?.error||'Consulta DataJud indisponível');
   setFeedback(r.data.found?'Metadados públicos do DataJud vinculados à ocorrência.':
     r.data.unavailable?'DataJud indisponível ou limitando consultas; haverá nova tentativa automática.':
     r.data.notFound?'CNJ não localizado na fonte DataJud consultada.':
     'Consulta recente ou sem dados novos. Confira a fonte oficial.');
   await leads.refetch();if(occurrence)await occurrenceQuery.refetch();
  }catch(e){setFeedback(e instanceof Error?e.message:'Não foi possível consultar o DataJud.');}
  finally{setChecking(null);}
 };
 const add=async(e:React.FormEvent)=>{
  e.preventDefault();if(!manager||!memberId)return;
  const phrase=newTerm.trim().replace(/\s+/g,' ');
  if(phrase.length<10||phrase.length>120||phrase.split(' ').length<3){setFeedback('Informe o nome completo (ao menos 3 palavras, de 10 a 120 caracteres) para evitar homônimos.');return;}
  setBusy(true);setFeedback('');
  try{
   const r=await supabase.from('amcf_appointment_search_terms').insert({phrase,created_by:memberId}).select('id');
   if(r.error||!r.data?.length)throw r.error||new Error('Não foi possível cadastrar a grafia.');
   setNewTerm('');setFeedback('Grafia cadastrada para buscas futuras.');
   await terms.refetch();
  }catch(e){setFeedback(errorMessage(e));}finally{setBusy(false);}
 };
 const toggle=async(id:string,active:boolean)=>{
  if(!manager)return;
  const candidate=terms.data?.find(x=>x.id===id);
  if(!active&&candidate&&candidate.phrase.trim().split(/\s+/).length<3){setFeedback('A busca genérica por nome e sobrenome foi desativada porque gerou homônimos. Use o nome completo do médico.');return;}
  setBusy(true);
  try{
   const r=await supabase.from('amcf_appointment_search_terms').update({active:!active}).eq('id',id).select('id');
   if(r.error||!r.data?.length)throw r.error||new Error('Não autorizado.');
   await terms.refetch();
  }catch(e){setFeedback(errorMessage(e));}finally{setBusy(false);}
 };
 const review=async(id:string,next:string,linkCase?:string)=>{
  if(!memberId)return;
  const current=(occurrenceQuery.data?.id===id?occurrenceQuery.data:undefined)||leads.data?.find(c=>c.id===id);
  if(!current||current.status==='vinculada'){setFeedback('Atualize o Radar antes de continuar.');return;}
  if(next==='vinculada'){
   if(!manager||current.status!=='confirmada'||!linkCase||existing(current.cnj_number)?.id!==linkCase){setFeedback('Confirme a publicação oficial e selecione a correspondência única por CNJ antes de vincular.');return;}
  }
  setBusy(true);setFeedback('');
  try{
   const updates={status:next,reviewed_by:memberId,reviewed_at:new Date().toISOString(),
    ...(linkCase?{linked_case_id:linkCase}:{})};
   let query=supabase.from('amcf_appointment_leads').update(updates).eq('id',id).eq('status',current.status);
   if(next==='vinculada')query=query.is('linked_case_id',null);
   const r=await query.select('id');
   if(r.error||!r.data?.length)throw r.error||new Error('Não foi possível registrar a conferência.');
   setFeedback(next==='vinculada'?'Processo existente vinculado.':'Conferência registrada.');
   await leads.refetch();if(occurrence)await occurrenceQuery.refetch();
  }catch(e){setFeedback(errorMessage(e));}finally{setBusy(false);}
 };
 const normalized=text.trim().toLocaleLowerCase('pt-BR');
 const tribunals=[...new Set((leads.data||[]).map(c=>c.tribunal).filter(Boolean))].sort();
 const visible=occurrence?(occurrenceQuery.data?[occurrenceQuery.data]:[]):(leads.data||[]).filter(c=>(!filter||c.status===filter)&&
    (!tribunal||c.tribunal===tribunal)&&
    (!normalized||(digits(normalized).length===20&&digits(c.cnj_number||'')===digits(normalized))||[c.cnj_number,c.tribunal,c.court_unit,c.matched_term,c.excerpt]
      .some(value=>String(value||'').toLocaleLowerCase('pt-BR').includes(normalized))));
 const pending=(leads.data||[]).filter(c=>c.status==='pendente').length;
 const candidates=(leads.data||[]).filter(c=>!c.linked_case_id&&c.status!=='descartada'&&c.status!=='vinculada'&&!!existing(c.cnj_number)).length;
 const likely=(leads.data||[]).filter(c=>c.match_kind==='possivel_nomeacao'&&c.status!=='descartada').length;
 return <div className="space-y-6">
  <PageHeader eyebrow="AMCF / INTELIGÊNCIA PROCESSUAL" title="Radar de Nomeações"
    description="Busque possíveis nomeações ainda não cadastradas por meio de menções ao nome do perito no DJEN.">
    <Button variant="outline" disabled={busy||terms.isPending||!terms.data?.some(t=>t.active)} onClick={()=>void scan('daily')}><RefreshCw size={16}/>{busy?'Consultando…':'Pesquisar últimos 30 dias'}</Button>
    <Button variant="outline" disabled={busy||terms.isPending||!terms.data?.some(t=>t.active)} onClick={()=>void scan('history')}><History size={16}/>Ampliar histórico de 90 dias</Button>
  </PageHeader>
  {feedback&&<p role="status" className="rounded-md border p-3 text-sm">{feedback}</p>}
  <div className="notice"><Radar size={18} className="shrink-0"/><p>É uma busca de <strong>menções públicas</strong>, não uma certidão de nomeação. Confira o despacho no tribunal antes de confirmar. Processos sigilosos e nomeações que não aparecem no DJEN podem ficar de fora. O sistema não cria casos ou calcula prazos automaticamente.</p></div>
  <section className="data-panel p-5">
    <div className="flex items-center gap-2"><Globe2 size={18} className="text-primary"/><h2 className="text-sm font-semibold">Busca nacional com fontes públicas — sem assinatura de buscador comercial</h2></div>
    <p className="mt-2 text-xs leading-6 text-muted-foreground">O <strong>DJEN</strong> pesquisa menções ao nome em publicações públicas de tribunais participantes; o <strong>DataJud</strong> complementa os resultados com metadados a partir do número CNJ. O catálogo público do DataJud inclui Justiças estaduais, federais, trabalhistas, eleitorais, militares e tribunais superiores, com disponibilidade e cobertura variáveis. Não existe busca livre e completa por CPF do perito nessa API pública. Para sistemas PJe, eproc e Projudi que não publicam dados acessíveis nessas fontes, são necessárias consultas oficiais específicas e, em certos casos, acesso autorizado.</p>
    <div className="mt-3 flex flex-wrap gap-4 text-xs"><a className="text-primary underline" href="https://comunica.pje.jus.br/" target="_blank" rel="noreferrer noopener">Consulta oficial DJEN</a><a className="text-primary underline" href="https://datajud-wiki.cnj.jus.br/api-publica/endpoints/" target="_blank" rel="noreferrer noopener">Tribunais e endpoints DataJud</a></div>
    <p className="mt-3 text-xs text-muted-foreground">As pesquisas recentes rodam duas vezes ao dia. O histórico de 90 dias é examinado progressivamente, por semana, para respeitar limites da fonte. Custos de infraestrutura do AMCF continuam sujeitos ao uso normal.</p>
  </section>
  <div className="grid gap-3 sm:grid-cols-3">
   {[['Pendentes',pending],['Possíveis nomeações',likely],['Correspondências únicas com casos',cases.isPending||cases.isError?'—':candidates]].map(([name,value])=><div key={name} className="data-panel p-5"><p className="text-xs text-muted-foreground">{name}</p><strong className="mt-2 block text-2xl">{value}</strong></div>)}
  </div>
  <section className="data-panel p-6">
   <h2 className="text-sm font-semibold">Nomes monitorados</h2>
   <p className="mt-1 text-xs text-muted-foreground">Verificação automática a cada 12 horas. O médico pode acrescentar grafias alternativas do próprio nome.</p>
   <p className="mt-2 text-xs text-muted-foreground">Nome principal confirmado pelo doutor: <strong>ADILSON MACHADO COUTO FILHO</strong>. A busca anterior por “Adilson Couto” foi desativada por trazer homônimos.</p>
   {terms.isError&&<p role="alert" className="text-xs text-destructive">Erro ao carregar os nomes.</p>}
   <div className="mt-4 flex flex-wrap gap-2">{terms.data?.map(t=><div key={t.id} className="flex flex-wrap items-center gap-2 rounded-md border p-2 text-sm"><span>{t.phrase}</span><span className="text-xs text-muted-foreground">{t.active?'Ativo':t.phrase.trim().split(/\s+/).length<3?'Inativo (nome genérico)':'Pausado'}</span>{history.data?.find(h=>h.term_id===t.id)&&<span className="text-[11px] text-muted-foreground">Histórico: {history.data.find(h=>h.term_id===t.id)?.finished_on?'90 dias concluídos':(history.data.find(h=>h.term_id===t.id)?.windows_checked||0)+' semana(s) revisadas'}</span>}{manager&&<Button variant="outline" size="sm" disabled={busy||(!t.active&&t.phrase.trim().split(/\s+/).length<3)} onClick={()=>void toggle(t.id,t.active)}>{t.active?'Pausar':'Ativar'}</Button>}</div>)}</div>
   {manager&&<form onSubmit={e=>void add(e)} className="mt-4 flex flex-wrap items-end gap-2">
    <div className="min-w-52 flex-1"><label className="field-label" htmlFor="new-term">Outra grafia do nome profissional</label><Input id="new-term" value={newTerm} onChange={e=>setNewTerm(e.target.value)} maxLength={120} disabled={busy} placeholder="Nome completo, com pelo menos 3 palavras"/></div>
    <Button disabled={busy||newTerm.trim().length<10||newTerm.trim().split(/\s+/).length<3}><Plus size={16}/>Adicionar grafia</Button>
   </form>}
  </section>
  <section className="data-panel p-6">
   <h2 className="text-sm font-semibold">Menções localizadas e informações processuais</h2>
   {occurrence&&<div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-xs"><span>Ocorrência indicada pela diretora digital. {occurrenceQuery.isPending?'Consultando…':occurrenceQuery.isError?'Consulta indisponível.':!occurrenceQuery.data?'Registro não localizado ou não autorizado.':'Confira a íntegra antes de alterar a situação.'}</span><Button variant="outline" size="sm" onClick={()=>{setSearchParams({});setFilter('pendente');}}>Voltar ao Radar completo</Button></div>}
   <div className="mt-3 grid gap-2 md:grid-cols-3">
     <Input aria-label="Filtrar por nome, CNJ ou tribunal" placeholder="Nº CNJ, órgão, termo…" value={text} onChange={e=>setText(e.target.value)}/>
     <select className="native-select" aria-label="Filtrar por tribunal" value={tribunal} onChange={e=>setTribunal(e.target.value)}><option value="">Todos os tribunais</option>{tribunals.map(t=><option key={t} value={t}>{t}</option>)}</select>
     <select className="native-select" aria-label="Filtrar situação" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Todas as situações</option>{Object.entries(statuses).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select>
   </div>
   <p className="mt-2 text-xs text-muted-foreground">Exibindo até 250 ocorrências recentes. As informações do DataJud são complementares à publicação do DJEN.</p>
   <QueryState loading={leads.isPending} error={leads.isError} empty={!leads.isPending&&!leads.isError&&!visible.length} title="Nenhuma menção nesta visualização" description="Ausência de resultados não significa ausência de nomeações. Confira nomes e fontes oficiais." onRetry={()=>void leads.refetch()}/>
   <div className="mt-4 space-y-3">{visible.map(c=>{
     const found=existing(c.cnj_number),link=trusted(c.source_url)?c.source_url:'https://comunica.pje.jus.br/';
     const contact=institutionalContact(c.tribunal,c.court_unit),directory=officialDirectory(c.tribunal);
     const summary=(c.datajud_summary&&typeof c.datajud_summary==='object'&&!Array.isArray(c.datajud_summary))
       ? c.datajud_summary as {tribunal?:string;classe?:{nome?:string;codigo?:string};orgaoJulgador?:string;dataAjuizamento?:string;movimentos?:Array<{data?:string;nome?:string}>;assuntos?:Array<{nome?:string;codigo?:string}>}
       : null;
     return <article key={c.id} className="rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">{c.cnj_number?fmt(c.cnj_number):'Sem CNJ'} · {c.tribunal||'Tribunal não informado'}</p><p className="mt-1 text-xs text-muted-foreground">{c.court_unit||'Órgão não informado'} · {dateLabel(c.available_on)} · {c.communication_type}</p></div><span className="status-pill status-neutral">{statuses[c.status]||c.status}</span></div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs"><span className="rounded bg-muted px-2 py-1">{c.match_kind==='possivel_nomeacao'?'Possível nomeação — conferir':'Outra menção'}</span><span className="rounded bg-muted px-2 py-1">Termo: {c.matched_term}</span>{found&&<span className="rounded bg-muted px-2 py-1">CNJ corresponde a caso existente</span>}{matches(c.cnj_number).length>1&&<span className="rounded border px-2 py-1">CNJ duplicado — conferir casos</span>}</div>
      <div className="mt-3 rounded-md bg-muted/40 p-3"><p className="text-xs font-semibold text-muted-foreground">Prévia da publicação</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{c.excerpt?'“'+c.excerpt+'”':'Sem trecho disponível'}</p></div>
      <PublicationFullText leadId={c.id} sourceUrl={link} />
      <section className="mt-3 rounded-md border p-3 text-sm" aria-label="Ficha de conferência processual">
       <h3 className="font-semibold">Ficha de conferência processual</h3>
       <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Processo / CNJ</dt><dd>{c.cnj_number?fmt(c.cnj_number):'Não informado'}</dd></div>
        <div><dt className="text-muted-foreground">Tribunal / unidade</dt><dd>{c.tribunal||'Não informado'} · {c.court_unit||'Não informada'}</dd></div>
        <div><dt className="text-muted-foreground">Publicação</dt><dd>{dateLabel(c.available_on)} · {c.communication_type||'Não informado'}</dd></div>
        <div><dt className="text-muted-foreground">Situação</dt><dd>{statuses[c.status]||c.status}</dd></div>
        <div><dt className="text-muted-foreground">Magistrado responsável</dt><dd>Não verificado — consultar ato oficial</dd></div>
        <div><dt className="text-muted-foreground">E-mail institucional da unidade</dt><dd>{contact?<><span className="break-all font-medium">{contact.email}</span><span className="block text-muted-foreground">{contact.scope} · conferido em 29/11/2026</span><a className="text-primary underline" target="_blank" rel="noopener noreferrer" href={contact.source}>Fonte oficial</a></>:<>Não verificado{directory&&<> · <a className="text-primary underline" target="_blank" rel="noopener noreferrer" href={directory}>Consultar diretório oficial</a></>}</>}</dd></div>
       </dl>
       <p className="mt-3 text-xs text-muted-foreground">Fonte: publicação DJEN e metadados DataJud quando disponíveis. A menção ao nome do perito não prova nomeação, prazo ou obrigação. Confira o texto integral e a decisão antes de vincular ou anexar documentos.</p>
       {found&&!c.linked_case_id&&c.status!=='descartada'&&<p className="mt-2 text-xs font-medium">Caso correspondente encontrado. Confirme o ato oficial para habilitar a vinculação.</p>}
      </section>
      {c.status==='descartada'&&c.discard_reason&&<p className="mt-3 rounded-md border p-3 text-xs text-muted-foreground">Motivo do descarte: {c.discard_reason}</p>}
      <div className="mt-3 rounded-md border p-3 text-xs">
       <div className="flex flex-wrap items-center justify-between gap-2"><span className="inline-flex items-center gap-2 font-semibold"><Database size={15}/>Metadados DataJud</span><span className="text-muted-foreground">{c.datajud_status==='localizado'?'Localizado':c.datajud_status==='nao_localizado'?'Sem registro público encontrado':c.datajud_status==='indisponivel'?'Fonte temporariamente indisponível':c.datajud_status==='nao_suportado'?'Tribunal sem consulta automática configurada':'Aguardando pesquisa'}</span></div>
       {c.datajud_status==='localizado'&&summary&&<div className="mt-3 space-y-2 text-muted-foreground"><p>Classe: {summary.classe?.nome||summary.classe?.codigo||'Não informada'} · Órgão: {summary.orgaoJulgador||'Não informado'}</p><p>Ajuizamento: {dateLabel(summary.dataAjuizamento||null)} · Tribunal: {summary.tribunal||c.datajud_tribunal_alias||c.tribunal}</p>{Array.isArray(summary.assuntos)&&summary.assuntos.length>0&&<p>Assuntos: {summary.assuntos.map(a=>a.nome||a.codigo).filter(Boolean).join('; ')}</p>}{Array.isArray(summary.movimentos)&&summary.movimentos.length>0&&<div><p className="font-medium">Últimas movimentações públicas:</p>{summary.movimentos.slice(0,3).map((m,i)=><p key={i} className="mt-1">{dateLabel(m.data||null)} · {m.nome}</p>)}</div>}</div>}
       <Button size="sm" variant="outline" className="mt-3" type="button" disabled={checking===c.id||busy} onClick={()=>void enrich(c.id)}><RefreshCw size={14}/>{checking===c.id?'Consultando…':'Consultar detalhes pelo CNJ'}</Button>
       <p className="mt-2 text-[11px] text-muted-foreground">Não consulta CPF, não acessa autos sigilosos e não substitui a fonte oficial.</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 items-center"><a className="inline-flex items-center gap-1 text-xs text-primary underline" href={link} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>Conferir certidão oficial</a>{c.official_case_url&&/^https:\/\/([\w.-]+\.)?jus\.br(\/|$)/i.test(c.official_case_url)&&<a className="inline-flex items-center gap-1 text-xs text-primary underline" href={c.official_case_url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>Abrir consulta no tribunal</a>}{c.linked_case_id&&<Link className="text-xs text-primary underline" to={'/casos/'+c.linked_case_id}>Processo vinculado</Link>}{c.linked_case_id&&c.status==='vinculada'&&<Button size="sm" variant="outline" asChild><Link to={'/documentos?caso='+encodeURIComponent(c.linked_case_id)}><FilePlus2 size={14}/>Anexar documento ao caso</Link></Button>}{found&&!c.linked_case_id&&<Link className="text-xs text-primary underline" to={'/casos/'+found.id}>Caso já cadastrado</Link>}</div>
      {c.status!=='vinculada'&&<div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
       {c.status!=='em_analise'&&<Button size="sm" variant="outline" disabled={busy} onClick={()=>void review(c.id,'em_analise')}><Eye size={14}/>Em análise</Button>}
       {c.status!=='confirmada'&&<Button size="sm" variant="outline" disabled={busy} onClick={()=>void review(c.id,'confirmada')}><CheckCircle2 size={14}/>Confirmar após verificar</Button>}
       {found?<Button size="sm" disabled={busy||!manager||c.status!=='confirmada'||!!c.linked_case_id} onClick={()=>void review(c.id,'vinculada',found.id)}><FilePlus2 size={14}/>Vincular ao caso confirmado</Button>
       :manager&&c.cnj_number&&c.status==='confirmada'&&<Button asChild size="sm"><Link to={'/casos?cnj='+encodeURIComponent(c.cnj_number)+'&nomeacao='+encodeURIComponent(c.id)}><FilePlus2 size={14}/>Cadastrar no CRM</Link></Button>}
       {c.status!=='descartada'&&<Button size="sm" variant="ghost" disabled={busy} onClick={()=>void review(c.id,'descartada')}><XCircle size={14}/>Descartar</Button>}
      </div>}
     </article>;
   })}</div>
  </section>
  <section className="data-panel p-6"><h2 className="text-sm font-semibold">Histórico de busca</h2>
   <div className="mt-3 space-y-2">{runs.data?.map(r=><div key={r.id} className="flex flex-wrap justify-between gap-3 rounded-md border p-3 text-xs"><span>{r.matched_term} · {r.scan_mode==='history'?'Histórico':'Recente'} · {dateLabel(r.date_from)} a {dateLabel(r.date_to)}</span><span>{r.status} · {r.inserted} nova(s) / {r.found} menção(ões){r.truncated?' · Paginação limitada':''}{r.error_note?' · '+r.error_note:''}</span></div>)}</div>
   {!runs.isPending&&!runs.data?.length&&<p className="mt-3 text-xs text-muted-foreground">Nenhuma consulta registrada ainda.</p>}

   <p className="mt-3 text-xs text-muted-foreground">Fonte: DJEN/CNJ. Apenas processos públicos com menções identificáveis, respeitando limites da API. WhatsApp não é utilizado.</p>
  </section>
 </div>;
}
