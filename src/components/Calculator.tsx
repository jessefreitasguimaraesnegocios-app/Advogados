import React,{useState} from 'react';

const formulas={
  'Pensão percentual':['Base mensal (R$)','Percentual (%)'],
  'Partilha proporcional':['Patrimônio líquido (R$)','Quota (%)'],
  'Honorários de êxito':['Proveito econômico (R$)','Percentual contratado (%)'],
  'Juros simples':['Principal (R$)','Taxa mensal (%)','Meses'],
  'Correção monetária':['Principal (R$)','Fator acumulado'],
  'Horas extras':['Salário base (R$)','Divisor mensal','Horas','Adicional (%)'],
  'Benefício em atraso':['Parcela mensal constante (R$)','Parcelas devidas']
};
type Mode=keyof typeof formulas;
export function Calculator(){
  const [mode,setMode]=useState<Mode>('Pensão percentual');
  const [values,setValues]=useState<string[]>([]);
  const [a,b,c,d]=values.map(Number);
  const result=mode==='Horas extras'?a/b*c*(1+d/100):mode==='Juros simples'?a*(1+b*c/100):
    formulas[mode][1].includes('%')?a*b/100:a*b;
  return <details className="rounded-2xl bg-white p-5 border border-gray-200">
    <summary className="cursor-pointer text-lg font-medium">Calculadoras</summary>
    <select aria-label="Cálculo" className="my-4 p-2 border rounded-lg" value={mode} onChange={e=>{setMode(e.target.value as Mode);setValues([]);}}>
      {Object.keys(formulas).map(k=><option key={k}>{k}</option>)}</select>
    <div className="grid gap-3 md:grid-cols-2">{formulas[mode].map((name,i)=>
      <label key={name}>{name}<input className="w-full p-2 border rounded-lg" type="number" step="any" min="0" value={values[i]??''} onChange={e=>{const next=[...values];next[i]=e.target.value;setValues(next);}}/></label>)}</div>
    <p className="my-3 text-gray-600">Simulação com parâmetros informados. Confira índices, bases, reflexos e descontos separadamente.</p>
    {formulas[mode].every((_,i)=>values[i]&&Number(values[i])>=0)&&Number.isFinite(result)&&
      <strong>{mode==='Juros simples'?'Total com juros':'Resultado'} · {result.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong>}
  </details>
}
