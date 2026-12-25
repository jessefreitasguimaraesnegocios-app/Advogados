import { PublicQueries } from './PublicQueries';
import React from 'react';
import type { Case, Client } from '../types';
import { ExternalLink } from 'lucide-react';

const sources = [
  ['CPF', 'Receita Federal', 'Consulte a situação cadastral conforme os requisitos do serviço. O comprovante não informa residência ou bens.', 'https://www.gov.br/pt-br/servicos/consultar-cadastro-de-pessoas-fisicas'],
  ['Imóveis e direitos reais', 'RI Digital · ONR', 'Use Pesquisa Qualificada com CPF ou CNPJ. Confira estados, cartórios, custos e cobertura. Confirme a titularidade por certidão atualizada.', 'https://ridigital.org.br/'],
  ['Endereço para citação', 'CPC · art. 319, § 1º', 'Confira os documentos do caso. Se faltarem dados para a inicial, avalie requerer diligências ao juízo. Propriedade não comprova residência.', 'https://planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105compilada.htm#art319'],
  ['Pesquisa patrimonial', 'CNJ · acesso judicial', 'Conheça o Sniper. Registre as tentativas anteriores e avalie um pedido fundamentado ao juízo.', 'https://www.cnj.jus.br/tecnologia-da-informacao-e-comunicacao/justica-4-0/sniper/perguntas-frequentes/'],
  ['Veículos', 'CNJ · acesso judicial', 'Veja como funciona o Renajud para consultas e restrições judiciais de veículos.', 'https://www.cnj.jus.br/renajud/'],
  ['Ativos financeiros', 'CNJ · acesso judicial', 'Consulte as orientações do Sisbajud sobre ordens judiciais dirigidas a instituições financeiras.', 'https://www.cnj.jus.br/sistemas/Sisbajud/'],
];

function normalize(value = '') {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

interface Props {
  clients: Client[];
  cases: Case[];
  term: string;
  setTerm: (term: string) => void;
  openCase: (id: string) => void;
}

export function Consultas({ clients, cases, term, setTerm, openCase }: Props) {
  const key = normalize(term);
  const people = key ? clients.filter(c =>
    [c.name, c.phone, c.email, c.documentNumber, c.address].some(field => normalize(field).includes(key))) : [];
  const ids = new Set(people.map(c => c.id));
  const matters = key ? cases.filter(c => ids.has(c.clientId) ||
    [c.title, c.caseNumber].some(field => normalize(field).includes(key))) : [];

  return <section className="space-y-6">
    <h1 className="font-serif text-3xl font-medium">Central de consultas</h1>
    <OabSearch cases={cases} openCase={openCase} />
    <PublicQueries />
    <div className="bg-white rounded-2xl p-5 border border-gray-200 space-y-3">
      <label className="block font-medium" htmlFor="lookup">Buscar nos registros da minha conta</label>
      <input id="lookup" className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500"
        placeholder="Nome, CPF, CNPJ, telefone, e-mail, endereço ou processo" autoComplete="off"
        value={term} onChange={e => setTerm(e.target.value)} />
      {key && <div className="divide-y divide-gray-100 text-sm">
        <p role="status" className="py-2 text-gray-500">Clientes encontrados {people.length} · Processos {matters.length}</p>
        {people.map(c => <details className="py-3" key={c.id}>
          <summary className="cursor-pointer font-medium">{c.name}</summary>
          <p className="my-2">{[c.documentNumber,c.phone,c.email].filter(Boolean).join(' · ')}</p>
          <p>Endereço informado no cadastro — {c.address || 'Não informado'}</p>
        </details>)}
        {matters.map(c => <button key={c.id} onClick={() => openCase(c.id)}
          className="block w-full py-3 text-left text-indigo-700 hover:underline">{c.title} · {c.caseNumber}</button>)}
      </div>}
    </div>
    <div>
      <h2 className="text-2xl font-serif font-medium">Serviços externos e orientações judiciais</h2>
      <p className="text-sm text-gray-600 mt-1">Os links abrem em outra aba sem enviar a busca. Confira a finalidade e a base legal antes de consultar dados pessoais.</p>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {sources.map(([title, provider, description, url]) =>
        <a key={title} href={url} target="_blank" rel="noopener noreferrer"
          className="rounded-2xl border border-gray-200 bg-white p-5 hover:border-indigo-400">
          <span className="text-xs font-semibold text-indigo-700">{provider}</span>
          <h3 className="flex justify-between items-center font-medium mt-2">{title}<ExternalLink size={16} /></h3>
          <p className="text-sm text-gray-600 mt-2">{description}</p>
        </a>)}
    </div>
  </section>;
}

import {format,subDays} from 'date-fns';
import {consult} from '../services/datajud';

const regions='AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const portals:Record<string,Record<string,string>>={
 AC:{Consultas:'www.tjac.jus.br/servicos/consultas/'},
 AL:{'e-SAJ':'www2.tjal.jus.br/cpopg/open.do'},
 AP:{'PJe 1º grau':'pje.tjap.jus.br/1g/ConsultaPublica/listView.seam','PJe 2º grau':'pje.tjap.jus.br/2g/ConsultaPublica/listView.seam'},
 AM:{Serviços:'www.tjam.jus.br/index.php/portal-de-servicos?categoria=publicos'},
 BA:{PJe:'www.tjba.jus.br/portal/pje/',eproc:'www.tjba.jus.br/portaleproc/','e-SAJ':'www.tjba.jus.br/portal/e-saj/'},
 CE:{PJe:'pje-consulta.tjce.jus.br/pje1grau/ConsultaPublica/listView.seam','e-SAJ':'esaj.tjce.jus.br/esaj/'},
 DF:{'PJe 2º grau':'pje2i-consultapublica.tjdft.jus.br/'},
 ES:{Consultas:'www.tjes.jus.br/consultas/processos/'},
 GO:{Projudi:'projudi.tjgo.jus.br/'},
 MA:{Jurisconsult:'jurisconsult.tjma.jus.br/'},
 MT:{Consulta:'consultaprocessual.tjmt.jus.br/'},
 MS:{'e-SAJ':'esaj.tjms.jus.br/'},
 MG:{eproc:'www.tjmg.jus.br/portal-tjmg/processos/eproc/eproc.htm',PJe:'www.tjmg.jus.br/pje/',JPe:'www.tjmg.jus.br/portal-tjmg/processos/jpe-themis-processo-eletronico-de-2-instancia/'},
 PA:{'Consulta unificada':'consultas.tjpa.jus.br/consultaunificada/consulta/principal'},
 PB:{Consultas:'www.tjpb.jus.br/servicos/consulta-processual'},
 PR:{Projudi:'consulta.tjpr.jus.br/projudi_consulta/paginaPrincipal.jsp'},
 PE:{Sistemas:'portal.tjpe.jus.br/'},
 PI:{PJe:'pje.tjpi.jus.br/1g/ConsultaPublica/listView.seam'},
 RJ:{Consultas:'www.tjrj.jus.br/web/guest/consultas/processos_jud/processos_jud'},
 RN:{PJe:'pje1g.tjrn.jus.br/pje/ConsultaPublica/listView.seam'},
 RS:{eproc:'www.tjrs.jus.br/novo/eproc/'},
 RO:{'PJe 2º grau':'pjesg-consulta.tjro.jus.br/consulta/ConsultaPublica/listView.seam'},
 RR:{Projudi:'www.tjrr.jus.br/index.php/consulta-processual-projudi'},
 SC:{eproc:'www.tjsc.jus.br/web/processo-eletronico-eproc'},
 SP:{eproc:'www.tjsp.jus.br/eproc','e-SAJ':'esaj.tjsp.jus.br/cpopg/open.do'},
 SE:{eproc:'www.tjse.jus.br/portal/servicos/judiciais/eproc'},
 TO:{eproc:'www.tjto.jus.br/eproc'}
};
type Hit={number:string,day?:string,subject?:string,unit?:string};
const mask=(n:string)=>n.replace(/^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$/,'$1-$2.$3.$4.$5.$6');
const day=(d:Date)=>format(d,'yyyy-MM-dd');
function OabSearch({cases,openCase}:Pick<Props,'cases'|'openCase'>){
 const [uf,setUf]=React.useState('MG'),[state,setState]=React.useState('MG');
 const [oab,setOab]=React.useState(''),[start,setStart]=React.useState(day(subDays(new Date(),29))),[end,setEnd]=React.useState(day(new Date()));
 const [rows,setRows]=React.useState<Hit[]>([]),[msg,setMsg]=React.useState(''),[busy,setBusy]=React.useState(false);
 const [report,setReport]=React.useState(''),[filter,setFilter]=React.useState('');
 const cancel=React.useRef(false);
 React.useEffect(()=>()=>{cancel.current=true},[]);
 const tj=state==='DF'?'TJDFT':'TJ'+state;
 const links={[tj]:'www.'+tj.toLowerCase()+'.jus.br/',...portals[state]};
 const field='mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm';
 const known=new Map(cases.map(c=>[c.caseNumber?.replace(/\D/g,''),c]));
 function clear(){setRows([]);setMsg('');setFilter('');}
 async function search(){
   clear();
   if(!Number(oab)||start>end)return setMsg('Confira o número da OAB e as datas.');
   cancel.current=false;setBusy(true);
   const found=new Map<string,Hit>();
   let ignored=0;
   try{
     for(let last=new Date(end+'T12:00:00');day(last)>=start;last=subDays(last,31)){
       const from=day(subDays(last,30))<start?start:day(subDays(last,30));
       let seen=0;
       for(let page=1;page<=100;page++){
         if(cancel.current)return;
         setMsg('Consultando '+tj+' · '+from+' a '+day(last)+' · página '+page);
         const data=await consult('oab',oab,{uf,state,from,to:day(last),page});
         if(cancel.current)return;
         for(const hit of data.items){
           if((found.get(hit.number)?.day||'')<hit.day)found.set(hit.number,hit);
         }
         seen+=data.received;
         ignored+=data.received-data.items.length;
         setRows([...found.values()].sort((a,b)=>b.day!.localeCompare(a.day!)));
         if(seen>=data.total)break;
         if(!data.received||page===100)throw Error('Reduza o intervalo de datas para continuar.');
         await new Promise(r=>setTimeout(r,1100));
       }
       if(from===start)break;
       await new Promise(r=>setTimeout(r,1100));
     }
     setMsg('Busca concluída no DJEN · '+tj+' · OAB '+uf+' '+oab+'. '+(ignored?ignored+' publicações sem correspondência confirmada foram descartadas.':''));
   }catch(e){setMsg('Busca incompleta. '+(e instanceof Error?e.message:'Falha de conexão.'));}
   finally{if(cancel.current)setMsg('Busca interrompida. Resultados parciais.');setBusy(false);}
 }
 function merge(){
   const found=new Map(rows.map(r=>[r.number,r]));
   const numbers=report.match(/\b\d{7}-?\d{2}\.?\d{4}\.?8\.?\d{2}\.?\d{4}\b/g)||[];
   for(const raw of numbers){
     const n=raw.replace(/\D/g,'');
     if(Number(n.slice(14,16))!==regions.indexOf(state)+1||found.has(n))continue;
     const base=n.slice(0,7)+n.slice(9)+'00';
     if(98-Number(BigInt(base)%97n)===Number(n.slice(7,9)))found.set(n,{number:n});
   }
   setMsg(m=>m+' Relatório · '+(found.size-rows.length)+' novos números válidos do '+tj+'.');
   setRows([...found.values()]);setReport('');setFilter('');
 }
 const visible=rows.filter(r=>r.number.includes(filter.replace(/\D/g,'')));
 return <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 text-sm">
   <h2 className="font-serif text-2xl">Processos por OAB</h2>
   <p className="text-gray-600">Busca nas publicações do DJEN do tribunal estadual escolhido. Uma publicação não confirma representação atual. Processos sem publicação no período ou em sigilo podem não aparecer.</p>
   <form onSubmit={e=>{e.preventDefault();search()}} onChange={clear}>
    <fieldset disabled={busy} className="grid grid-cols-2 lg:grid-cols-6 gap-3 items-end">
     <label className="col-span-2">Inscrição da OAB<input required className={field} placeholder="Somente números" inputMode="numeric" value={oab} maxLength={9} onChange={e=>setOab(e.target.value.replace(/\D/g,''))}/></label>
     <label>UF da OAB<select className={field} value={uf} onChange={e=>setUf(e.target.value)}>{regions.map(u=><option key={u}>{u}</option>)}</select></label>
     <label>Estado do TJ<select className={field} value={state} onChange={e=>{setState(e.target.value);setReport('')}}>{regions.map(u=><option key={u}>{u}</option>)}</select></label>
     <label className="min-w-0">De<input required className={field} type="date" min="2020-01-01" max={end} value={start} onChange={e=>setStart(e.target.value)}/></label>
     <label className="min-w-0">Até<input required className={field} type="date" min={start} max={day(new Date())} value={end} onChange={e=>setEnd(e.target.value)}/></label>
     <button className="col-span-2 bg-gray-900 text-white rounded-xl py-3 disabled:opacity-50">{busy?'Consultando…':'Buscar processos'}</button>
    </fieldset>
   </form>
   {busy&&<button onClick={()=>{cancel.current=true;setMsg('Interrompendo…')}}>Interromper busca</button>}
   <div className="bg-slate-50 p-4 rounded-xl space-y-2">
    <p className="font-medium">Conferir diretamente no tribunal · {state}</p>
    <div className="flex gap-4 flex-wrap">{Object.entries(links).map(([label,url])=><a className="text-indigo-700 inline-flex gap-1 items-center hover:underline" key={label} target="_blank" rel="noreferrer" href={'https://'+url}>{label}<ExternalLink size={14}/></a>)}</div>
    <details><summary className="cursor-pointer">Adicionar números de um relatório do tribunal</summary>
     <p className="my-2">Cole a lista do seu painel de advogado. A leitura é local e verifica o número CNJ e o tribunal, sem confirmar o vínculo com a OAB. Os resultados são temporários.</p>
     <textarea className={field} aria-label="Relatório do tribunal" value={report} onChange={e=>setReport(e.target.value)}/>
     <button disabled={busy||!report} className="mt-2 text-indigo-700 disabled:opacity-50" onClick={merge}>Incluir na lista</button>
    </details>
   </div>
   <p role="status" className="text-slate-600">{msg}</p>
   {(msg||rows.length>0)&&<strong className="block">{rows.length} processos distintos</strong>}
   {!!rows.length&&<>
    <div className="flex items-center flex-wrap gap-4"><input className={field+' max-w-xs'} placeholder="Filtrar por número" aria-label="Filtrar por número" value={filter} onChange={e=>setFilter(e.target.value)}/>
    <a className="text-indigo-700" download={tj+'-processos.csv'} href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeffProcesso;Fonte;Última publicação\r\n'+visible.map(r=>[mask(r.number),r.day?'DJEN':'Relatório',r.day||''].join(';')).join('\r\n'))}>Exportar CSV ({visible.length})</a></div>
    <div className="max-h-96 overflow-auto divide-y">{visible.map(r=>{
      const saved=known.get(r.number);
      return <div className="py-3" key={r.number}><strong>{mask(r.number)}</strong> · {r.day?'DJEN · '+r.day.split('-').reverse().join('/'):'Relatório · vínculo não verificado'}
      <p>{[r.subject,r.unit].filter(Boolean).join(' · ')}</p>
      {saved&&<button className="text-indigo-700" onClick={()=>openCase(saved.id)}>Abrir cadastro</button>}</div>
    })}</div>
   </>}
 </section>
}
