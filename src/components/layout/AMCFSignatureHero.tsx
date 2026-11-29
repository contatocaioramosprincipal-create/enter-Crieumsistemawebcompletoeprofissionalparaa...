import { Link } from 'react-router-dom';
import { TeamProfiles } from '@/pages/TeamCollaboration';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AMCFExecutiveScene from './AMCFExecutiveScene';
import { ArrowUpRight, Bot, Brain, Radar, ShieldCheck, Sparkles } from 'lucide-react';

export default function AMCFSignatureHero({name,memberId}:{name:string;memberId:string}){
 const first=name.trim().split(/\s+/)[0]||'Equipe';
 const briefing=useQuery({queryKey:['amcf-core-v17-briefing',memberId],refetchInterval:120000,queryFn:async()=>{const [a,b,c]=await Promise.all([supabase.from('amcf_director_assignments').select('id',{count:'exact',head:true}).eq('member_id',memberId).eq('state','open'),supabase.from('amcf_appointment_leads').select('id',{count:'exact',head:true}).in('status',['pendente','em_analise','confirmada']),supabase.from('amcf_tasks').select('id',{count:'exact',head:true}).eq('responsible_id',memberId).in('status',['pending','in_progress'])]);return {assignments:a.error?null:a.count,radar:b.error?null:b.count,tasks:c.error?null:c.count};}});
 return <><section className="amcf-signature-hero" aria-label="AMCF Intelligence">
  <div className="amcf-hero-copy">
   <div className="amcf-hero-kicker"><Sparkles size={14}/> AMCF INTELLIGENCE <span>V18</span></div>
   <h1>{first}, sua inteligência operacional.</h1>
   <p>Acompanhe o plano do dia, as prioridades e o trabalho registrado pela diretora digital.</p>
   <div className="amcf-hero-actions">
    <Link to="/assistente-pericia" className="amcf-hero-primary"><Bot size={17}/> Conversar com a IA <ArrowUpRight size={14}/></Link>
    <Link to="/nomeacoes" className="amcf-hero-secondary"><Radar size={17}/> Radar judicial</Link>
   </div>
   <div className="amcf-core-briefing"><Link to="/central"><strong>{briefing.data?.assignments??'—'}</strong><span>Minhas orientações</span></Link><Link to="/nomeacoes"><strong>{briefing.data?.radar??'—'}</strong><span>Radar para revisão</span></Link><Link to="/tarefas"><strong>{briefing.data?.tasks??'—'}</strong><span>Minhas tarefas</span></Link></div>
   <div className="amcf-hero-foot"><ShieldCheck size={14}/> Acesso protegido · Inteligência orientada por evidências</div>
  </div>
  <div className="amcf-orbit-stage">
   <div className="amcf-orbit-grid" aria-hidden="true"/>
   <div className="amcf-orbit-base" aria-hidden="true"/>
   <div className="amcf-orbit-system" aria-hidden="true">
    <div className="amcf-orbit-ring ring-one"/><div className="amcf-orbit-ring ring-two"/><div className="amcf-orbit-ring ring-three"/>
    <div className="amcf-core"><div className="amcf-core-glass"/><div className="amcf-core-equator"/><div className="amcf-core-meridian"/><div className="amcf-core-center"><Brain size={44} strokeWidth={1.3}/></div></div>
    <div className="amcf-orbit-node node-a"><Radar size={20}/></div>
    <div className="amcf-orbit-node node-b"><ShieldCheck size={19}/></div>
    <div className="amcf-orbit-node node-c"><Sparkles size={18}/></div>
   </div>
   <AMCFExecutiveScene/>
   <div className="amcf-orbit-label" aria-hidden="true"><span/> INTELIGÊNCIA MÉDICO-PERICIAL</div>
  </div>
 </section><p className="mb-3 text-right text-[10px] text-muted-foreground">Modelo anatômico ilustrativo: <a className="underline" href="https://github.com/organui/brain-3d" target="_blank" rel="noopener noreferrer">OrganUI</a> · BodyParts3D © DBCLS · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · Materiais e escala adaptados pelo AMCF.</p><TeamProfiles memberId={memberId}/></>;
}
