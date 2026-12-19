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
