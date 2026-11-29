// AMCF V10: only official institutional contacts, with exact unit matching and provenance.
// Do not infer a case's magistrate from a court coordinator or directory.
type Contact={email:string;source:string;scope:string;checked:string};
const checked='2026-11-29';
const consumptionSources=[
 {units:[2,5,10,11],email:'1cartoriointegrado@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/1o-cartorio-integrado-relacoes-de-consumo-2a-5a-10a-e-11a-varas-de-relacoes-de-consumo/'},
 {units:[8,9,15,19],email:'2cartoriointegrado@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/2o-cartorio-integrado-relacoes-de-consumo-8a-9a-15a-e-19a-varas-de-relacoes-de-consumo/'},
 {units:[3,6,14,16],email:'3cartoriointegrado@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/3o-cartorio-integrado-relacoes-de-consumo-3a-6a-14a-e-16a-varas-de-relacoes-de-consumo/'},
 {units:[1,7,12,13],email:'4cartoriointegrado@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/4o-cartorio-integrado-relacoes-de-consumo-1a-7a-12a-e-13a-varas-de-relacoes-de-consumo-2/'}
];
export function institutionalContact(tribunal:string|null,unit:string|null):Contact|null{
 if(tribunal?.toUpperCase()!=='TJBA')return null;
 const s=String(unit||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
 const number=/^(\d+)[ªºA ]/.exec(s);
 if(s.includes('SALVADOR')&&s.includes('RELACOES DE CONSUMO')&&!s.includes('JUIZADO')&&!s.includes('CIVEL')&&number){
  const record=consumptionSources.find(x=>x.units.includes(Number(number[1])));
  return record?{email:record.email,source:record.source,scope:'Cartório integrado da unidade',checked}:null;
 }
 if(s==='3ª V CIVEL E COMERCIAL DE SALVADOR')return {email:'salvador3vcivel@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/3a-vara-civel-de-salvador-antiga-3a-vara-civel-e-comercial/',scope:'Correspondência da antiga 3ª Vara Cível e Comercial',checked};
 if(s==='8ª V CIVEL E COMERCIAL DE SALVADOR')return {email:'salvador2vcivel@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/2a-vara-civel-de-salvador-antiga-8a-vara-civel-e-comercial/',scope:'Correspondência da antiga 8ª Vara Cível e Comercial — conferir renumeração',checked};
 if(/^2[ªºA ]/.test(s)&&s.includes('SENHOR DO BONFIM')&&s.includes('CIVE'))return {email:'sdobonfim2vcivel@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/2a-vara-civel-de-senhor-do-bonfim/',scope:'Unidade cível — conferir competência atual',checked};
 if(s.startsWith('VARA DOS FEITOS')&&s.includes('CAPIM GROSSO')&&s.includes('CIVE'))return {email:'capimgrossovrcccom@tjba.jus.br',source:'https://www.tjba.jus.br/contatos/contato/629/',scope:'Unidade cível — conferir competência atual',checked};
 return null;
}
export const officialDirectory=(tribunal:string|null)=>tribunal?.toUpperCase()==='TJBA'?'https://www.tjba.jus.br/contatos/':tribunal?.toUpperCase()==='STJ'?'https://cartadeservicos.stj.jus.br/atendimento-judicial/atendimento-publico-coordenadoria-processamento-feitos-direito-penal/':null;
const topics=[
 {label:'Menções à perícia e nomeação',pattern:/\b(?:perit[oa]s?|per[ií]cia|nomea[cç][aã]o|nomead[oa]|designad[oa])\b/i},
 {label:'Objeto e quesitos',pattern:/\b(?:quesitos?|objeto da per[ií]cia|objeto da a[cç][aã]o|prova pericial)\b/i},
 {label:'Prazos e providências mencionados',pattern:/\b(?:prazo|dias [úu]teis|intim[ea]|manifesta[cç][aã]o|apresenta[cç][aã]o)\b/i},
 {label:'Honorários e pagamentos mencionados',pattern:/\b(?:honor[áa]rios|dep[oó]sito|pagamento|arbitramento)\b/i},
 {label:'Referências a magistrado ou assinatura',pattern:/\b(?:ju[ií]z(?:a)? de direito|magistrad[oa]|assinado eletronicamente|desembargador(?:a)?|ministro(?:a)?)\b/i},
];
export function extractEvidence(text:string){
 const lines=String(text||'').replace(/\r/g,'').split(/\n+/).flatMap(x=>x.trim().split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú])/)).map(x=>x.trim()).filter(Boolean);
 return topics.map(({label,pattern})=>({label,quotes:lines.filter(x=>pattern.test(x)).slice(0,3).map(x=>x.length>800?x.slice(0,800)+' […]':x)}));
}
