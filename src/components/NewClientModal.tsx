import React, { useState } from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

export function NewClientModal({ isOpen, onClose, userId }: Props) {
  const [formData, setFormData] = useState({
    name: '',
    documentNumber: '', email: '',
    phone: '',
    address: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'clients'), {
        ...formData,
        createdBy: userId,
        createdAt: new Date().toISOString()
      });
      onClose();
      setFormData({ name: '', documentNumber: '', email: '', phone: '', address: '' });
    } catch (err) {
      console.error('Error adding client:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden"
      >
        <div className="p-8 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-2xl font-serif font-medium text-gray-900">Novo Cliente</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={24} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Nome Completo</label>
            <input 
              required
              type="text" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm"
              placeholder="Nome do Cliente"
            />
          </div>
          <div>
            <label className="block mb-4 text-sm">CPF ou CNPJ (opcional)
              <input className="block w-full mt-2 border border-gray-200 rounded-xl p-3" maxLength={18}
                value={formData.documentNumber} onChange={e => setFormData({...formData,documentNumber:e.target.value})} />
            </label>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">E-mail</label>
            <input 
              type="email" 
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm"
              placeholder="cliente@exemplo.com"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Telefone</label>
            <input 
              type="tel" 
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm"
              placeholder="+55 (11) 99999-9999"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Endereço</label>
            <textarea 
              rows={2}
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm resize-none"
              placeholder="Endereço completo..."
            />
          </div>

          <button 
            type="submit"
            className="w-full py-4 px-6 bg-gray-900 text-white rounded-2xl font-medium hover:bg-gray-800 transition-all shadow-lg mt-4"
          >
            Adicionar Cliente
          </button>
        </form>
      </motion.div>
    </div>
  );
}
