import { Link } from 'react-router-dom';
import AMCFExecutiveScene from './AMCFExecutiveScene';
import { ArrowUpRight, Bot, Radar, ShieldCheck, Sparkles } from 'lucide-react';

export default function AMCFSignatureHero({name}:{name:string}){
 const first=name.trim().split(/\s+/)[0]||'Equipe';
 return <section className="amcf-signature-hero" aria-label="AMCF Intelligence">
  <div className="amcf-hero-copy">
   <div className="amcf-hero-kicker"><Sparkles size={14}/> AMCF INTELLIGENCE <span>V16</span></div>
   <h1>{first}, seu centro de<br className="hidden sm:inline"/> inteligência.</h1>
   <p>Gestão médico-pericial, inteligência operacional e acompanhamento judicial em um único ambiente.</p>
   <div className="amcf-hero-actions">
    <Link to="/assistente-pericia" className="amcf-hero-primary"><Bot size={17}/> Conversar com a IA <ArrowUpRight size={14}/></Link>
    <Link to="/nomeacoes" className="amcf-hero-secondary"><Radar size={17}/> Radar judicial</Link>
   </div>
   <div className="amcf-hero-foot"><ShieldCheck size={14}/> Acesso protegido · Inteligência orientada por evidências</div>
  </div>
  <div className="amcf-orbit-stage">
   <div className="amcf-orbit-grid" aria-hidden="true"/>
   <div className="amcf-orbit-base" aria-hidden="true"/>
   <div className="amcf-orbit-system" aria-hidden="true">
    <div className="amcf-orbit-ring ring-one"/><div className="amcf-orbit-ring ring-two"/><div className="amcf-orbit-ring ring-three"/>
    <div className="amcf-core"><div className="amcf-core-glass"/><div className="amcf-core-equator"/><div className="amcf-core-meridian"/><div className="amcf-core-center"><Bot size={44} strokeWidth={1.3}/></div></div>
    <div className="amcf-orbit-node node-a"><Radar size={20}/></div>
    <div className="amcf-orbit-node node-b"><ShieldCheck size={19}/></div>
    <div className="amcf-orbit-node node-c"><Sparkles size={18}/></div>
   </div>
   <AMCFExecutiveScene/>
   <div className="amcf-orbit-label" aria-hidden="true"><span/> INTELIGÊNCIA MÉDICO-PERICIAL</div>
  </div>
 </section>;
}
