import type { Case, Client } from '../types';
const sections:Record<string,string[]>={
  'Petição Inicial':['Qualificação das partes','Fatos e documentos','Fundamentos jurídicos','Pedidos e provas','Valor da causa e opção sobre conciliação'],
  'Procuração':['Outorgante e qualificação','Outorgado, OAB e endereço profissional','Objeto e limites do mandato','Poderes específicos autorizados e prazo'],
  'Contrato de Honorários':['Contratantes','Escopo e etapas incluídas','Honorários, êxito e vencimentos','Custas e despesas','Prestação de contas e rescisão'],
  'Contestação':['Tempestividade','Síntese dos pedidos','Preliminares cabíveis','Impugnação dos fatos e fundamentos','Provas e requerimentos'],
  'Recurso':['Decisão recorrida','Cabimento, prazo e preparo','Razões de reforma ou anulação','Pedidos'],
  'Pedido de diligência':['Parte e finalidade','Tentativas anteriores e respectivas provas','Fundamento e necessidade da medida','Limites da consulta e tratamento sigiloso','Requerimento ao juízo'],
  'Relatório do caso':['Resumo dos fatos','Movimentos relevantes','Riscos e pendências','Próximas providências']
};
export const documentTypes=Object.keys(sections);
export function draft(type:string,c:Case,client:Client){
  return ['# '+type,'Minuta para revisão profissional','Cliente — '+client.name,
    'Referência — '+c.title+' · '+c.caseNumber+' · '+(c.court||'[juízo]'),
    ...sections[type].map(s=>'## '+s+'\n\n[Preencher]'),'[Local e data]','[Assinaturas]'].join('\n\n');
}
export async function generateLegalDocument(type:string,c:Case,client:Client){
  const response=await fetch('/api/minuta',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({type,description:c.description||'',court:c.court||''})});
  const data=await response.json();
  if(!response.ok) throw new Error(data.error||'IA indisponível.');
  return data.text;
}
