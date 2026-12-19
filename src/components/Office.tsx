import {Calculator} from './Calculator';
import React,{useState} from 'react';
import {addDays,format,isWeekend,parseISO} from 'date-fns';
import {addDoc,collection,doc,updateDoc} from 'firebase/firestore';
import {db} from '../firebase';
import type {Case,Task,TimeEntry} from '../types';

const input='block mt-1 p-2.5 rounded-lg border border-gray-300 bg-white w-full text-sm';
const card='bg-white rounded-2xl border border-gray-200 p-5 space-y-4';
const money=(n:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
const iso=(d:Date)=>format(d,'yyyy-MM-dd');
const kinds=['Audiência','Prazo','Diligência','Bem identificado','Endereço informado','Atendimento','Honorários','Despesa','Reembolso','Repasse'];
const finance=kinds.slice(6);
export function due(start:string,days:number,excluded:string[]) {
  let d=parseISO(start);
  if(!Number.isFinite(d.getTime())||!Number.isInteger(days)||days<1||days>365)return '';
  while(days){
    d=addDays(d,1);
    const day=iso(d);
    const recess=day.slice(5)>='12-20'||day.slice(5)<='01-20';
    if(!isWeekend(d)&&!recess&&!excluded.includes(day))days--;
  }
  return iso(d);
}
export function Office({cases,tasks,timeEntries,uid}:{cases:Case[],tasks:Task[],timeEntries:TimeEntry[],uid:string}){
  const today=iso(new Date());
  const [caseId,select]=useState('');
  const [kind,setKind]=useState(kinds[0]);
  const [date,setDate]=useState(today);
  const [days,setDays]=useState(15);
  const [skip,setSkip]=useState<string[]>([]);
  const [holiday,setHoliday]=useState('');
  const [title,setTitle]=useState('');
  const [details,setDetails]=useState('');
  const [amount,setAmount]=useState('');
  const [hour,setHour]=useState('');
  const [status,setStatus]=useState('');
  const [saving,setSaving]=useState(false);
  const rows=tasks.filter(t=>!caseId||t.caseId===caseId);
  const open=rows.filter(t=>t.status!=='completed');
  const fees=rows.filter(t=>t.category==='Honorários');
  const sum=(items:Task[])=>money(items.reduce((a,t)=>a+(t.cents||0),0));
  const hours=timeEntries.filter(t=>!caseId||t.caseId===caseId).reduce((a,t)=>a+t.durationMinutes,0);
  const isMoney=finance.includes(kind);
  const deadline=kind==='Prazo'?due(date,days,skip):date;
  async function save(e:React.FormEvent){
    e.preventDefault();
    if(!caseId||!deadline||!title.trim()||saving)return;
    setSaving(true);
    try{
      await addDoc(collection(db,'tasks'),{createdBy:uid,createdAt:new Date().toISOString(),caseId,
        category:kind,title:kind+' · '+(kind==='Audiência'?hour+' ':'')+title.trim(),
        description:details,dueDate:deadline,status:'todo',cents:isMoney?Math.round(Number(amount)*100):0,
        ...(kind==='Prazo'?{startDate:date,days,excluded:skip}:{}),...(kind==='Audiência'?{hour}:{})});
      setTitle('');setDetails('');setAmount('');setStatus('Registro salvo na agenda.');
    }catch{setStatus('Falha ao salvar. Verifique a conexão e as permissões.');}
    finally{setSaving(false);}
  }
  return <section className="space-y-5 text-sm">
    <h1 className="text-3xl font-serif">Agenda e financeiro</h1>
    <label className="block">Processo<select className={input} value={caseId} onChange={e=>{select(e.target.value);setStatus('');setTitle('');setDetails('');setAmount('');}}>
      <option value="">Visão geral</option>{cases.map(c=><option key={c.id} value={c.id}>{c.title} · {c.caseNumber}</option>)}
    </select></label>
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {Object.entries({'Pendências':open.length,'Em atraso':open.filter(t=>t.dueDate<today).length,'Horas registradas':(hours/60).toFixed(1),
        'Honorários em aberto':sum(fees.filter(t=>t.status!=='completed')),'Honorários recebidos':sum(fees.filter(t=>t.status==='completed')),
        'Despesas pagas':sum(rows.filter(t=>t.category==='Despesa'&&t.status==='completed'))}).map(([k,v])=>
        <div className={card} key={k}>{k}<strong className="block mt-2 text-xl">{v}</strong></div>)}
    </div>
    <Calculator />
    {caseId?<form onSubmit={save} className={card}>
      <h2 className="text-xl font-serif">Novo registro</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <label>Tipo<select className={input} value={kind} onChange={e=>{setKind(e.target.value);setStatus('');}}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
        <label>{kind==='Prazo'?'Data inicial a excluir':'Data prevista'}<input type="date" className={input} required value={date} onChange={e=>setDate(e.target.value)}/></label>
        {kind==='Audiência'&&<label>Horário local<input type="time" required className={input} value={hour} onChange={e=>setHour(e.target.value)}/></label>}
        {isMoney&&<label>Valor em reais<input required className={input} type="number" min="0.01" max="9999999999" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label>}
      </div>
      {kind==='Prazo'&&<div className="bg-amber-50 p-4 rounded-xl space-y-3">
        <label>Dias úteis<input className={input} type="number" required min={1} max={365} value={days} onChange={e=>setDays(Number(e.target.value))}/></label>
        <label>Feriado ou suspensão adicional<input className={input} type="date" value={holiday} onChange={e=>setHoliday(e.target.value)}/></label>
        <button type="button" className="underline" onClick={()=>{if(holiday&&!skip.includes(holiday))setSkip([...skip,holiday]);setHoliday('');}}>Excluir data da contagem</button>
        {skip.map(d=><button className="ml-3" key={d} type="button" onClick={()=>setSkip(skip.filter(x=>x!==d))}>{d} ×</button>)}
        <p>Estimativa cível em dias úteis, excluindo fins de semana, 20/12 a 20/01 e datas adicionadas. Confira o termo inicial, os feriados e as regras do tribunal.</p>
        {deadline&&<label key={JSON.stringify([deadline,date,days,skip])}><input type="checkbox" required/> Conferi o vencimento em {format(parseISO(deadline),'dd/MM/yyyy')}</label>}
      </div>}
      <label className="block">Descrição curta<input className={input} required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <label className="block">Observações, finalidade e fonte<textarea className={input} maxLength={4000} value={details} onChange={e=>setDetails(e.target.value)}/></label>
      <button disabled={saving||!deadline} className="rounded-full bg-gray-900 text-white px-5 py-3">{saving?'Salvando…':'Registrar'}</button>
    </form>:<p>Selecione um processo para registrar audiências, prazos, diligências ou lançamentos.</p>}
    <p role="status">{status}</p>
    <div className={card}><h2 className="font-serif text-2xl">Histórico e compromissos</h2>
      {rows.length===0&&<p>Nenhum registro.</p>}
      {rows.map(t=><article key={t.id} className="border-t border-gray-100 pt-3">
        <p className={t.status==='completed'?'text-emerald-700':t.dueDate<today?'text-red-700':'text-indigo-700'}>
          {format(parseISO(t.dueDate),'dd/MM/yyyy')} · {t.status==='completed'?'Concluído':t.dueDate<today?'Em atraso':'Em aberto'} · {cases.find(c=>c.id===t.caseId)?.title}</p>
        <strong>{t.title} {t.cents?money(t.cents):''}</strong>
        <p className="whitespace-pre-wrap break-words">{t.description}</p>
        <button className="underline mt-2" onClick={async()=>{try{await updateDoc(doc(db,'tasks',t.id),{status:t.status==='completed'?'todo':'completed'});setStatus('Situação atualizada.');}catch{setStatus('Falha ao atualizar.');}}}>
          {t.status==='completed'?'Reabrir':t.cents?'Marcar como liquidado':'Concluir'}</button>
      </article>)}
    </div>
  </section>
}
