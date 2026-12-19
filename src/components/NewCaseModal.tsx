import React, { useState } from 'react';
import { X, Search, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { searchProcess } from '../services/datajud';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Client } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  userId: string;
  onAddNewClient?: () => void;
}

export function NewCaseModal({ isOpen, onClose, clients, userId, onAddNewClient }: Props) {
  const [step, setStep] = useState(1);
  const [caseNumber, setCaseNumber] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [dataJudResult, setDataJudResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    clientId: '',
    court: '',
    status: 'active' as const
  });

  const handleSearch = async () => {
    if (!caseNumber) return;
    setIsSearching(true);
    setError(null);
    
    let result;
    try { result = await searchProcess(caseNumber); }
    catch (e) {
      setError(e instanceof Error ? e.message : 'Falha na consulta.');
      setIsSearching(false);
      setStep(2);
      return;
    }
    setIsSearching(false);
    
    if (result) {
      setDataJudResult(result);
      // Extract subjects if available
      const subjects = result.assuntos?.map((a: any) => a.nome).join(', ') || '';
      const orgao = result.orgaoJulgador?.nome || '';
      
      // Extract parties for a better title
      const parties = result.partes?.map((p: any) => p.nome).join(' x ') || '';
      const valor = result.valorCausa ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(result.valorCausa) : '';
      
      let dataAjuizamento = '';
      if (result.dataAjuizamento) {
        const date = new Date(result.dataAjuizamento);
        if (!isNaN(date.getTime())) {
          dataAjuizamento = date.toLocaleDateString('pt-BR');
        }
      }
      
      setFormData(prev => ({
        ...prev,
        title: parties || result.classe?.nome || prev.title,
        court: result.tribunal ? `${result.tribunal}${orgao ? ` - ${orgao}` : ''}` : prev.court,
        description: [
          subjects ? `Assuntos: ${subjects}` : '',
          valor ? `Valor da Causa: ${valor}` : '',
          dataAjuizamento ? `Data de Ajuizamento: ${dataAjuizamento}` : ''
        ].filter(Boolean).join('\n') || prev.description
      }));
      setStep(2);
    } else {
      setError('Processo não encontrado no DataJud. Você ainda pode inserir os detalhes manualmente.');
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'cases'), {
        ...formData,
        caseNumber,
        dataJudInfo: dataJudResult,
        createdBy: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      onClose();
      // Reset
      setStep(1);
      setCaseNumber('');
      setDataJudResult(null);
      setFormData({ title: '', description: '', clientId: '', court: '', status: 'active' });
    } catch (err) {
      console.error('Error adding case:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="p-8 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-serif font-medium text-gray-900">Novo Processo</h2>
            <p className="text-sm text-gray-500">Passo {step} de 2</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={24} className="text-gray-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100">
                  <h3 className="text-indigo-900 font-medium flex items-center gap-2 mb-2">
                    <Search size={18} />
                    Integração DataJud
                  </h3>
                  <p className="text-sm text-indigo-700 mb-4">
                    Insira o número do processo CNJ para buscar automaticamente os detalhes no banco de dados nacional.
                  </p>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      placeholder="0000000-00.0000.0.00.0000"
                      value={caseNumber} disabled={isSearching}
                      onChange={(e) => {setCaseNumber(e.target.value);setDataJudResult(null);}}
                      className="flex-1 px-4 py-3 rounded-xl border border-indigo-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm"
                    />
                    <button 
                      onClick={handleSearch}
                      disabled={isSearching || !caseNumber}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                      {isSearching ? <Loader2 className="animate-spin" size={18} /> : 'Buscar'}
                    </button>
                  </div>
                </div>

                <div className="text-center">
                  <div className="h-px bg-gray-100 w-full mb-6 relative">
                    <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 text-xs text-gray-400 uppercase tracking-widest font-bold">Ou</span>
                  </div>
                  <button 
                    onClick={() => setStep(2)}
                    className="text-sm text-gray-500 hover:text-gray-900 font-medium underline underline-offset-4"
                  >
                    Pular e inserir detalhes manualmente
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                {dataJudResult ? (
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex items-center gap-3">
                    <CheckCircle2 className="text-emerald-500" size={20} />
                    <p className="text-sm text-emerald-700 font-medium">Informações do DataJud recuperadas com sucesso!</p>
                  </div>
                ) : error ? (
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex items-center gap-3">
                    <AlertCircle className="text-amber-500" size={20} />
                    <p className="text-sm text-amber-700 font-medium">{error}</p>
                  </div>
                ) : null}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Título do Processo</label>
                    <input 
                      required
                      type="text" 
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm"
                      placeholder="ex: Silva vs. Município"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Cliente</label>
                        {onAddNewClient && (
                          <button 
                            type="button"
                            onClick={onAddNewClient}
                            className="text-[10px] font-bold text-indigo-600 uppercase hover:text-indigo-700"
                          >
                            + Novo Cliente
                          </button>
                        )}
                      </div>
                      <select 
                        required
                        value={formData.clientId}
                        onChange={(e) => setFormData({...formData, clientId: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm appearance-none"
                      >
                        <option value="">Selecione um cliente</option>
                        {clients.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      {clients.length === 0 && (
                        <p className="mt-1 text-[10px] text-amber-600 font-medium">Nenhum cliente cadastrado. Adicione um cliente primeiro.</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Tribunal</label>
                      <input 
                        type="text" 
                        value={formData.court}
                        onChange={(e) => setFormData({...formData, court: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm"
                        placeholder="ex: TJSP - 1ª Vara Cível"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Descrição</label>
                    <textarea 
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm resize-none"
                      placeholder="Breve resumo do caso..."
                    />
                  </div>

                  <div className="pt-4 flex gap-3">
                    <button 
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex-1 py-4 px-6 bg-gray-100 text-gray-600 rounded-2xl font-medium hover:bg-gray-200 transition-all"
                    >
                      Voltar
                    </button>
                    <button 
                      type="submit"
                      className="flex-[2] py-4 px-6 bg-gray-900 text-white rounded-2xl font-medium hover:bg-gray-800 transition-all shadow-lg"
                    >
                      Criar Processo
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
