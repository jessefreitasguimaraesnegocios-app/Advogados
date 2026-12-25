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
    <OabSearch clients={clients} cases={cases} openCase={openCase} />
    <PublicQueries renderImport={row=>{
      const number=String(row.Processo||'').replace(/\D/g,'');
      if(number.length!==20)return null;
      const saved=cases.find(c=>c.caseNumber?.replace(/\D/g,'')===number);
      return saved?<button className="text-indigo-700" onClick={()=>openCase(saved.id)}>Abrir cadastro</button>:
        <ImportCase key={number} hit={{number,subject:row.Classe,unit:row.Órgão,day:row.Disponibilização}} court={row.Tribunal||''} clients={clients}/>;
    }}/>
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
type Hit={number:string,names?:string[],day?:string,subject?:string,unit?:string};
const mask=(n:string)=>n.replace(/^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$/,'$1-$2.$3.$4.$5.$6');
const day=(d:Date)=>format(d,'yyyy-MM-dd');
function OabSearch({clients,cases,openCase}:Pick<Props,'clients'|'cases'|'openCase'>){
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
 function clear(){setSummary('');setRows([]);setMsg('');setFilter('');}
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
           const prev=found.get(hit.number);
           found.set(hit.number,{...(!prev||!prev.day||prev.day<hit.day?hit:prev),
             names:Array.from(new Set<string>([...(prev?.names||[]),...(hit.names||[])]))});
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
 const [importing,setImporting]=React.useState(false);
 const [summary,setSummary]=React.useState('');
 const hits=rows.filter(r=>r.day);
 const fresh=hits.filter(r=>!known.has(r.number));
 const single=fresh.filter(r=>parties(r).length===1);
 async function importAll(){
   if(importing||busy)return;
   setImporting(true);
   setSummary('Verificando cadastros…');
   try{
     const result=await saveAll(hits,tj,uf,oab,setSummary);
     setSummary(result);
   }catch{
     setSummary('Importação interrompida. Confira sua conexão e tente de novo. Os processos já salvos serão ignorados.');
   }finally{setImporting(false);}
 }
 const visible=rows.filter(r=>r.number.includes(filter.replace(/\D/g,'')));
 return <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 text-sm">
   <h2 className="font-serif text-2xl">Processos por OAB</h2>
   <p className="text-gray-600">Busca nas publicações do DJEN do tribunal estadual escolhido. Uma publicação não confirma representação atual. Processos sem publicação no período ou em sigilo podem não aparecer.</p>
   <form onSubmit={e=>{e.preventDefault();search()}} onChange={clear}>
    <fieldset disabled={busy||importing} className="grid grid-cols-2 lg:grid-cols-6 gap-3 items-end">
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
     <button disabled={busy||importing||!report} className="mt-2 text-indigo-700 disabled:opacity-50" onClick={merge}>Incluir na lista</button>
    </details>
   </div>
   <p role="status" className="text-slate-600">{msg}</p>
   {(msg||rows.length>0)&&<strong className="block">{rows.length} processos distintos</strong>}
   {!busy&&hits.length>0&&<div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-2">
     <h3 className="font-semibold">Importação em lote · {tj} · OAB {uf} {oab}</h3>
     <p>{fresh.length} novos · {hits.length-fresh.length} já cadastrados · {single.length} com um único nome sugerido</p>
     <p>Inclui toda a busca por OAB, mesmo com filtro. Números colados de relatórios ficam de fora. Os processos entram como pendentes. Confira os vínculos em Clientes.</p>
     <button disabled={importing||!fresh.length} className="bg-indigo-700 text-white px-4 py-3 rounded-xl disabled:opacity-50" onClick={importAll}>
       {importing?'Importando…':fresh.length?'Importar todos e preencher Clientes ('+fresh.length+')':'Todos os resultados já estão cadastrados'}
     </button>
     <p role="status" className="font-medium">{summary}</p>
   </div>}
   {!!rows.length&&<>
    <div className="flex items-center flex-wrap gap-4"><input className={field+' max-w-xs'} placeholder="Filtrar por número" aria-label="Filtrar por número" value={filter} onChange={e=>setFilter(e.target.value)}/>
    <a className="text-indigo-700" download={tj+'-processos.csv'} href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeffProcesso;Fonte;Última publicação\r\n'+visible.map(r=>[mask(r.number),r.day?'DJEN':'Relatório',r.day||''].join(';')).join('\r\n'))}>Exportar CSV ({visible.length})</a></div>
    <div className="max-h-96 overflow-auto divide-y">{visible.map(r=>{
      const saved=known.get(r.number);
      return <div className="py-3" key={r.number}><strong>{mask(r.number)}</strong> · {r.day?'DJEN · '+r.day.split('-').reverse().join('/'):'Relatório · vínculo não verificado'}
      <p>{[r.subject,r.unit].filter(Boolean).join(' · ')}</p>
      {!saved&&!busy&&!importing&&<ImportCase hit={r} court={tj} clients={clients}/> }
      {saved&&<button className="text-indigo-700" onClick={()=>openCase(saved.id)}>Abrir cadastro</button>}</div>
    })}</div>
   </>}
 </section>
}

import {auth,db} from '../firebase';
import {collection,doc,writeBatch,query,where,getDocsFromServer} from 'firebase/firestore';

function ImportCase({hit,court,clients}:{hit:Hit,court:string,clients:Client[]}){
 const [editing,setEditing]=React.useState(false);
 const [name,setName]=React.useState(hit.names?.length===1?hit.names[0]:'');
 const [client,setClient]=React.useState('');
 const [title,setTitle]=React.useState((hit.subject||'Processo '+mask(hit.number)).slice(0,499));
 const [saving,setSaving]=React.useState(false);
 const [error,setError]=React.useState('');
 const [active,setActive]=React.useState(false);
 const matching=clients.filter(c=>normalize(c.name)===normalize(name)&&normalize(name));
 const field='block w-full rounded-xl border border-gray-300 bg-white p-2.5 mt-1';
 async function save(e:React.FormEvent){
   e.preventDefault();
   if(saving)return;
   setError('');setSaving(true);
   try{
     const uid=auth.currentUser?.uid;
     if(!uid)throw Error('Entre na sua conta para importar.');
     if(!title.trim()||(!client&&!name.trim()))throw Error('Confira o título e o cliente.');
     const owned=(path:string)=>getDocsFromServer(query(collection(db,path),where('createdBy','==',uid)));
     const [people,matters]=await Promise.all([owned('clients'),owned('cases')]);
     if(matters.docs.some(d=>String(d.data().caseNumber).replace(/\D/g,'')===hit.number))
       throw Error('Processo já cadastrado. Confira a aba Processos.');
     if(client&&!people.docs.some(d=>d.id===client))throw Error('Selecione um cliente disponível.');
     if(!client&&people.docs.some(d=>normalize(d.data().name)===normalize(name)))
       throw Error('Nome já cadastrado. Confira a identidade e selecione o cliente existente.');
     if(auth.currentUser?.uid!==uid)throw Error('A conta foi alterada. Consulte novamente.');
     const batch=writeBatch(db),now=new Date().toISOString();
     const person=client?doc(db,'clients',client):doc(collection(db,'clients'));
     if(!client)batch.set(person,{name:name.trim(),createdBy:uid,createdAt:now});
     batch.set(doc(collection(db,'cases')),{
       caseNumber:mask(hit.number),title:title.trim(),clientId:person.id,
       court:[court,hit.unit].filter(Boolean).join(' · '),
       description:hit.day?'Publicação no DJEN em '+hit.day:'Importado pela Central de consultas',
       status:active?'active':'pending',createdBy:uid,createdAt:now,updatedAt:now
     });
     await batch.commit();
     setEditing(false);
   }catch(e:any){setError(e?.code?'Não foi possível confirmar a gravação. Confira a conexão e as permissões.':e.message);}
   finally{setSaving(false);}
 }
 if(!editing)return <button className="mt-2 font-medium text-indigo-700 hover:underline" onClick={()=>setEditing(true)}>Importar processo e vincular cliente</button>;
 return <form onSubmit={save} className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm">
  <fieldset disabled={saving} className="space-y-3">
   <legend className="font-semibold">Revisar cadastro · {mask(hit.number)}</legend>
   <p>{[court,hit.unit].filter(Boolean).join(' · ')}</p>
   <label className="block">Título do processo<input required className={field} maxLength={499} value={title} onChange={e=>setTitle(e.target.value)}/></label>
   <label className="block">Cliente<select className={field} value={client} onChange={e=>{setClient(e.target.value);setError('')}}>
     <option value="">Criar cliente</option>
     {clients.map(c=><option key={c.id} value={c.id}>{[c.name,c.documentNumber||c.email||c.phone||c.id.slice(-6)].join(' · ')}</option>)}
   </select></label>
   {!client&&<>
     {!!hit.names?.length&&<div><p>Destinatários do DJEN · confirme quem você representa.</p>
       <div className="flex gap-2 flex-wrap mt-2">{hit.names.map(n=><button type="button" key={n} className="bg-white border border-indigo-200 rounded-lg px-3 py-2 text-indigo-800" onClick={()=>{setName(n);setError('')}}>{n}</button>)}</div>
     </div>}
     <label className="block">Nome do novo cliente<input required maxLength={199} className={field} value={name} onChange={e=>{setName(e.target.value);setError('')}} placeholder="Informe a parte que você representa"/></label>
     {matching.length>0&&<div>Já existe um cadastro com esse nome. {matching.map(c=><button key={c.id} type="button" className="underline text-indigo-700" onClick={()=>{setClient(c.id);setError('')}}>Usar {c.name} · {c.documentNumber||c.email||c.phone||c.id.slice(-6)}</button>)}</div>}
   </>}
   <label className="block"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/> Processo ativo (se desmarcado, fica pendente)</label>
   {error&&<p role="alert" className="text-red-700">{error}</p>}
   <div className="flex flex-wrap items-center gap-4"><button disabled={!client&&!!matching.length} className="bg-gray-900 text-white px-4 py-2 rounded-xl disabled:opacity-50">{saving?'Salvando…':client?'Salvar processo':'Salvar cliente e processo'}</button>
   <button type="button" onClick={()=>setEditing(false)}>Cancelar</button></div>
  </fieldset>
 </form>
}

type ImportedCase=Case & {reviewOab?:boolean,candidates?:string[],suggestedId?:string};
const personKey=(n:string)=>n.trim().replace(/\s+/g,' ').toLocaleUpperCase('pt-BR');
function parties(hit:Hit){
 const names=new Map<string,string>();
 for(const raw of hit.names||[]){
   const n=raw.trim();
   if(n.length<3||n.length>=200||!/[a-zÀ-ÿ]/i.test(n)||/\*|sigiloso|segredo de justiça|não informado/i.test(n))continue;
   names.set(personKey(n),n);
 }
 return [...names.values()];
}
async function saveAll(hits:Hit[],court:string,uf:string,oab:string,progress:(s:string)=>void){
 const uid=auth.currentUser?.uid;
 if(!uid)throw Error();
 const owned=(path:string)=>getDocsFromServer(query(collection(db,path),where('createdBy','==',uid)));
 const [people,matters]=await Promise.all([owned('clients'),owned('cases')]);
 const ids=new Map<string,string>();
 for(const d of people.docs){
   const k=personKey(d.data().name);
   ids.set(k,ids.has(k)?'':d.id);
 }
 const known=new Set(matters.docs.map(d=>String(d.data().caseNumber).replace(/\D/g,'')));
 const pending=hits.filter(h=>!known.has(h.number)&&known.add(h.number));
 let created=0,unassigned=0;
 for(let i=0;i<pending.length;i+=150){
   const chunk=pending.slice(i,i+150);
   const batch=writeBatch(db),now=new Date().toISOString();
   for(const h of chunk){
     const names=parties(h);
     let suggestedId='';
     if(names.length===1){
       const k=personKey(names[0]);
       if(!ids.has(k)){
         const person=doc(collection(db,'clients'));
         batch.set(person,{name:names[0],suggested:true,createdBy:uid,createdAt:now});
         ids.set(k,person.id);created++;
       }
       suggestedId=ids.get(k)||'';
     }
     if(!suggestedId)unassigned++;
     batch.set(doc(collection(db,'cases')),{
       caseNumber:mask(h.number),title:(h.subject||'Processo '+mask(h.number)).slice(0,499),
       court:[court,h.unit].filter(Boolean).join(' · '),status:'pending',
       description:'DJEN · '+h.day+' · OAB '+uf+' '+oab,
       clientId:'',suggestedId,reviewOab:true,candidates:names.slice(0,100),
       createdBy:uid,createdAt:now,updatedAt:now
     });
   }
   if(auth.currentUser?.uid!==uid)throw Error();
   await batch.commit();
   progress((i+chunk.length)+' de '+pending.length+' processos importados. Mantenha a página aberta.');
 }
 return pending.length+' processos importados · '+created+' novos clientes sugeridos · '+unassigned+' sem sugestão única · '+(hits.length-pending.length)+' já cadastrados.';
}

export function ReviewClients({clients,cases}:{clients:Client[],cases:Case[]}){
 const [busy,setBusy]=React.useState(false),[message,setMessage]=React.useState('');
 const [choices,setChoices]=React.useState<Record<string,string>>({});
 const [custom,setCustom]=React.useState<Record<string,string>>({});
 const [expanded,setExpanded]=React.useState('');
 const groups=new Map<string,ImportedCase[]>();
 for(const c of cases as ImportedCase[]){
   if(!c.reviewOab||c.clientId)continue;
   const k=c.suggestedId?'person:'+c.suggestedId:c.candidates?.length?'names:'+JSON.stringify([...c.candidates].sort()):'case:'+c.id;
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k)!.push(c);
 }
 const clientIds=new Set(clients.map(c=>c.id));
 const selected=(k:string,list:ImportedCase[])=>choices[k]??(list[0].suggestedId&&clientIds.has(list[0].suggestedId)?list[0].suggestedId:'');
 const ready=[...groups].filter(([k,list])=>selected(k,list)&& (selected(k,list)!=='new'||custom[k]?.trim()));
 async function confirmLinks(){
   if(busy)return;
   setBusy(true);setMessage('Salvando vínculos…');
   try{
     const uid=auth.currentUser?.uid;
     if(!uid)throw Error();
     const names=new Map<string,string>();
     for(const p of clients){
       const k=personKey(p.name);names.set(k,names.has(k)?'':p.id);
     }
     let count=0,ops=0,batch=writeBatch(db);
     async function flush(){
       if(!ops)return;
       if(auth.currentUser?.uid!==uid)throw Error();
       await batch.commit();
       batch=writeBatch(db);ops=0;
     }
     for(const [k,list] of ready){
       const choice=selected(k,list);
       const name=custom[k]?.trim()||'';
       const id=choice==='new'?names.get(personKey(name)):choice;
       if(id===''){await flush();setMessage('Há clientes com o mesmo nome. Selecione o cadastro correto.');return;}
       const ref=id?doc(db,'clients',id):doc(collection(db,'clients'));
       for(let i=0;i<list.length;i+=200){
         const now=new Date().toISOString();
         if(!i){
           ops++;
           if(!id)batch.set(ref,{name,createdAt:now,createdBy:uid});
           else batch.update(ref,{suggested:false});
         }
         const chunk=list.slice(i,i+200);
         for(const c of chunk)batch.update(doc(db,'cases',c.id),{clientId:ref.id,reviewOab:false,suggestedId:'',candidates:[],updatedAt:now});
         ops+=chunk.length;
         if(ops>=180)await flush();
         count+=chunk.length;
         if(!id)names.set(personKey(name),ref.id);
       }
     }
     await flush();
     setChoices({});setCustom({});setMessage(count+' vínculos confirmados.');
   }catch{setMessage('Não foi possível concluir. Confira os vínculos restantes antes de tentar novamente.');}
   finally{setBusy(false);}
 }
 if(!groups.size&&!message)return null;
 return <section className="bg-white rounded-2xl border border-indigo-100 p-5 text-sm space-y-3">
   <h2 className="font-serif text-xl">Clientes sugeridos pela OAB</h2>
   {groups.size>0&&<>
    <p>Os nomes vêm das publicações e podem incluir a parte contrária. Revise as sugestões agrupadas. Escolha “Deixar pendente” para excluir um grupo da confirmação.</p>
    <fieldset disabled={busy} className="divide-y max-h-96 overflow-y-auto">
    {[...groups].map(([k,list])=><div key={k} className="py-3 space-y-2">
      <details><summary className="cursor-pointer font-medium">{list[0].candidates?.join(' · ')||'Sem nome publicado'} ({list.length})</summary>
       {list.map(c=><p key={c.id}>{c.caseNumber} · {c.title}</p>)}</details>
      <select onFocus={()=>setExpanded(k)} aria-label={'Cliente de '+list[0].caseNumber} className="border p-2 rounded-xl w-full" value={selected(k,list)} onChange={e=>setChoices({...choices,[k]:e.target.value})}>
       <option value="">Deixar pendente</option><option value="new">Informar nome do cliente</option>
       {clients.filter(c=>expanded===k||c.id===selected(k,list)).map(c=><option key={c.id} value={c.id}>{c.name} · {c.documentNumber||c.email||c.id.slice(-6)}</option>)}
      </select>
      {selected(k,list)==='new'&&<><input placeholder="Nome do cliente" className="w-full border p-2 rounded-xl" maxLength={199} value={custom[k]||''} onChange={e=>setCustom({...custom,[k]:e.target.value})}/>
       {list[0].candidates?.map(n=><button key={n} className="text-indigo-700 mr-3" onClick={()=>setCustom({...custom,[k]:n})}>{n}</button>)}</>}
    </div>)}
    </fieldset>
    <button disabled={busy||!ready.length} onClick={confirmLinks} className="rounded-xl bg-indigo-700 text-white px-4 py-2 disabled:opacity-50">Confirmar vínculos selecionados ({ready.reduce((n,[,list])=>n+list.length,0)})</button>
   </>}
   <p role="status">{message}</p>
 </section>
}
