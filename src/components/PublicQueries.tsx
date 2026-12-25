import React,{useState} from 'react';
import {format,subDays} from 'date-fns';
import {consult} from '../services/datajud';

const sources={
  cnpj:['CNPJ','CNPJ.ws · até 3 consultas por minuto','00.000.000/0001-91'],
  cep:['CEP','ViaCEP · endereço postal, sem identificação de moradores','01001-000'],
  processo:['Processo','DataJud · TJ, TRT e TRF · pode levar até 75 segundos','0000832-35.2018.4.01.3202'],
  djen:['Publicações','DJEN · consulta por OAB e UF ou número de processo','Número da OAB ou do processo']
};
type Kind=keyof typeof sources;
const field='w-full min-w-0 rounded-xl border border-gray-300 px-3 py-2.5 bg-white text-sm';
const date=(d:Date)=>format(d,'yyyy-MM-dd');

export function PublicQueries({initial='',renderImport}:{initial?:string,renderImport?:(row:any)=>React.ReactNode}){
  const [kind,setKind]=useState<Kind>(initial?'processo':'cnpj');
  const [value,setValue]=useState(initial);
  const [uf,setUf]=useState('');
  const [from,setFrom]=useState(date(subDays(new Date(),6)));
  const [to,setTo]=useState(date(new Date()));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [result,setResult]=useState<{rows:any[],total:number,page:number,at:string}>();
  const [watch,setWatch]=useState(false);
  const [changed,setChanged]=useState(false);
  function clear(){setWatch(false);setChanged(false);setResult(undefined);setError('');}
  React.useEffect(()=>{
    if(!watch||busy||!result)return;
    const id=setTimeout(()=>run(result.page,true),15*60*1000);
    return ()=>clearTimeout(id);
  },[watch,busy,result]);
  async function run(page=1,refresh=false){
    if(!refresh)clear();
    else setError('');
    setBusy(true);
    try {
      const data=await consult(kind,value,kind==='djen'?{uf,from,to,page}:{});
      const rows=kind==='djen'?data.items:kind==='processo'?data.map((d:any)=>({
        Processo:d.numeroProcesso,Tribunal:d.tribunal,Grau:d.grau,Classe:d.classe?.nome,
        Órgão:d.orgaoJulgador?.nome,Assuntos:d.assuntos?.map((a:any)=>a.nome).join(', '),
        Ajuizamento:d.dataAjuizamento,Atualização:d.dataHoraUltimaAtualizacao,
        Movimentos:d.movimentos?.map((m:any)=>[m.dataHora,m.nome,...(m.complementosTabelados||[]).map((c:any)=>c.descricao)].join(' · ')).join('\n')
      })):[data];
      if(refresh&&JSON.stringify(result?.rows)!==JSON.stringify(rows))setChanged(true);
      setResult({rows,total:data.total??rows.length,page,at:new Date().toLocaleString('pt-BR')});
    }catch(e){setError(e instanceof Error?e.message:'Falha de conexão.');}
    finally{setBusy(false);}
  }
  return <section className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 text-left">
    <div className="flex flex-wrap gap-2">{(Object.keys(sources) as Kind[]).map(k=>
      <button key={k} disabled={busy} aria-pressed={kind===k} className={'rounded-full px-4 py-2 text-sm font-medium '+(kind===k?'bg-gray-900 text-white':'bg-gray-100 hover:bg-gray-200')}
        onClick={()=>{if(kind!==k){setKind(k);setValue('');clear();}}}>{sources[k][0]}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();run();}} onChange={clear}>
      <fieldset disabled={busy} className="space-y-3">
        <label className="block text-sm text-gray-600">{sources[kind][1]}
          <input className={field+' mt-2'} autoComplete="off" required maxLength={30} value={value} placeholder={sources[kind][2]} onChange={e=>setValue(e.target.value)}/>
        </label>
        {kind==='djen' && <div className="flex gap-3 flex-wrap text-sm">
          {value.replace(/\D/g,'').length!==20 && <label>UF da OAB<input className={field} required maxLength={2} value={uf} onChange={e=>setUf(e.target.value.toUpperCase())}/></label>}
          <label>De<input className={field} required type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
          <label>Até<input className={field} required type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
        </div>}
        <button className="rounded-xl bg-indigo-700 text-white py-2.5 px-5 text-sm disabled:opacity-60">{busy?'Consultando…':'Consultar'}</button>
      </fieldset>
    </form>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {result && (kind==='processo'||kind==='djen') && <div className="text-sm space-y-2">
      <label><input type="checkbox" checked={watch} onChange={e=>setWatch(e.target.checked)}/> Atualizar esta página de resultados a cada 15 minutos enquanto a consulta estiver aberta</label>
      {changed&&<p role="alert" className="text-indigo-700">A fonte retornou alterações. <button className="underline" onClick={()=>setChanged(false)}>Marcar como visto</button></p>}
      {error&&<p>Exibindo a última resposta disponível.</p>}
    </div>}
    {result && <div className="space-y-3 text-sm">
      <p role="status" className="text-gray-600">{result.total?result.total+' resultado(s)':'Nenhum registro retornado pela fonte'} · {result.at}</p>
      {result.rows.map((row,index)=><dl key={index} className="divide-y divide-gray-100 bg-gray-50 rounded-xl px-4">
        {Object.entries(row).filter(([,v])=>v!=null && v!=='').map(([label,v])=><div key={label} className="py-3 md:grid md:grid-cols-[10rem_1fr] gap-3">
          <dt className="font-medium text-gray-600">{label}</dt>
          <dd className="whitespace-pre-wrap break-words min-w-0 max-h-80 overflow-auto">{String(v)}</dd>
        </div>)}
        {(kind==='processo'||kind==='djen')&&renderImport&&<div className="py-3">{renderImport(row)}</div>}
      </dl>)}
      {kind==='djen' && <div className="flex gap-4 text-indigo-700"><button disabled={result.page===1} onClick={()=>run(result.page-1)}>Anterior</button>
        Página {result.page}<button disabled={result.page>=100||result.page*10>=result.total} onClick={()=>run(result.page+1)}>Próxima</button></div>}
      {result.rows.length>0 && <button className="text-indigo-700" onClick={()=>window.print()}>Imprimir ou salvar página em PDF</button>}
    </div>}
  </section>
}
