import { Office } from './components/Office';
import { PublicQueries } from './components/PublicQueries';
import { Consultas, ReviewClients } from './components/Consultas';
import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User
} from 'firebase/auth';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  getDoc, 
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, Case, Client, Task, TimeEntry } from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NewCaseModal } from './components/NewCaseModal';
import { NewClientModal } from './components/NewClientModal';
import { NewTaskModal } from './components/NewTaskModal';
import { NewTimeEntryModal } from './components/NewTimeEntryModal';
import { generateLegalDocument, draft, documentTypes } from './services/docGen';

import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  CheckSquare, 
  Clock, 
  BarChart3, 
  Settings, 
  LogOut, 
  Search,
  Plus,
  Bell,
  ChevronRight,
  FileText,
  Calendar as CalendarIcon,
  ArrowLeft,
  ExternalLink,
  Wand2,
  Download,
  Loader2,
  CheckCircle2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ptBR } from 'date-fns/locale';
import { format, parseISO } from 'date-fns';

// Views
type View = 'consultas' | 'dashboard' | 'cases' | 'clients' | 'tasks' | 'billing' | 'analytics' | 'case-detail';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const [term, setTerm] = useState('');
  const [publicMode,setPublicMode] = useState(false);
  // Modals
  const [isCaseModalOpen, setIsCaseModalOpen] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);

  // Data state
  const [cases, setCases] = useState<Case[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);

  const selectedCase = cases.find(c => c.id === selectedCaseId);
  const selectedClient = clients.find(c => c.id === selectedCase?.clientId);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setCases([]); setClients([]); setTasks([]); setTimeEntries([]);
      setTerm(''); setCurrentView('dashboard');
      setUser(firebaseUser);
      if (firebaseUser) {
        // Fetch or create profile
        const profileRef = doc(db, 'users', firebaseUser.uid);
        const profileSnap = await getDoc(profileRef);
        
        if (profileSnap.exists()) {
          setProfile(profileSnap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'User',
            role: 'lawyer',
            createdAt: new Date().toISOString()
          };
          await setDoc(profileRef, newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time data listeners
  useEffect(() => {
    if (!user) return;

    const casesQuery = query(collection(db, 'cases'), where('createdBy', '==', user.uid));
    const clientsQuery = query(collection(db, 'clients'), where('createdBy', '==', user.uid));
    const tasksQuery = query(collection(db, 'tasks'), where('createdBy', '==', user.uid));
    const timeEntriesQuery = query(collection(db, 'timeEntries'), where('userId', '==', user.uid));

    const unsubCases = onSnapshot(casesQuery, (snap) => {
      setCases(snap.docs.map(d => ({ id: d.id, ...d.data() } as Case)).sort((a,b) => String(b.updatedAt).localeCompare(String(a.updatedAt), 'pt-BR')));
    });

    const unsubClients = onSnapshot(clientsQuery, (snap) => {
      setClients(snap.docs.map(d => ({ id: d.id, ...d.data() } as Client)).sort((a,b) => String(a.name).localeCompare(String(b.name), 'pt-BR')));
    });

    const unsubTasks = onSnapshot(tasksQuery, (snap) => {
      setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() } as Task)).sort((a,b) => String(a.dueDate).localeCompare(String(b.dueDate), 'pt-BR')));
    });

    const unsubTimeEntries = onSnapshot(timeEntriesQuery, (snap) => {
      setTimeEntries(snap.docs.map(d => ({ id: d.id, ...d.data() } as TimeEntry)).sort((a,b) => String(b.date).localeCompare(String(a.date), 'pt-BR')));
    });

    return () => {
      unsubCases();
      unsubClients();
      unsubTasks();
      unsubTimeEntries();
    };
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleCloseCase = async (caseId: string) => {
    try {
      const caseRef = doc(db, 'cases', caseId);
      await setDoc(caseRef, { status: 'closed', updatedAt: new Date().toISOString() }, { merge: true });
    } catch (err) {
      console.error('Error closing case:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-gray-900 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-600 font-medium">Carregando LexisFlow...</p>
        </div>
      </div>
    );
  }

  if (!user && publicMode) return <main className="mx-auto max-w-4xl px-5 py-10 space-y-6">
    <button onClick={()=>setPublicMode(false)}>← Voltar ao login</button>
    <h1 className="font-serif text-4xl">Consultas públicas</h1>
    <PublicQueries />
  </main>;
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F5F0] flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-[32px] shadow-xl p-12 text-center border border-gray-100"
        >
          <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <Briefcase className="text-white w-8 h-8" />
          </div>
          <h1 className="text-4xl font-serif font-medium text-gray-900 mb-4">LexisFlow</h1>
          <p className="text-gray-600 mb-10 leading-relaxed">
            O sistema operacional profissional para escritórios de advocacia modernos. Gerencie processos, clientes e integração com o DataJud em um só lugar.
          </p>
          <button
            onClick={handleLogin}
            className="w-full py-4 px-6 bg-gray-900 text-white rounded-full font-medium hover:bg-gray-800 transition-all flex items-center justify-center gap-3 shadow-lg hover:shadow-xl active:scale-[0.98]"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5 bg-white rounded-full p-0.5" alt="Google" />
            Continuar com Google
          </button>
          <button className="mt-7 text-indigo-700 font-medium" onClick={()=>setPublicMode(true)}>Consultas públicas</button>
        </motion.div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F5F5F0] flex">
        {/* Sidebar */}
        <aside className="w-72 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-8 flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center">
              <Briefcase className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-serif font-medium text-gray-900">LexisFlow</span>
          </div>

          <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
            <NavItem 
              icon={<LayoutDashboard size={20} />} 
              label="Painel" 
              active={currentView === 'dashboard'} 
              onClick={() => setCurrentView('dashboard')} 
            />
            <NavItem 
              icon={<Briefcase size={20} />} 
              label="Processos" 
              active={currentView === 'cases'} 
              onClick={() => setCurrentView('cases')} 
            />
            <NavItem icon={<Search size={20} />} label="Consultas" active={currentView === 'consultas'} onClick={() => setCurrentView('consultas')} />
            <NavItem
              icon={<Users size={20} />} 
              label="Clientes" 
              active={currentView === 'clients'} 
              onClick={() => setCurrentView('clients')} 
            />
            <NavItem 
              icon={<CheckSquare size={20} />} 
              label="Tarefas" 
              active={currentView === 'tasks'} 
              onClick={() => setCurrentView('tasks')} 
            />
            <NavItem 
              icon={<Clock size={20} />} 
              label="Horas" 
              active={currentView === 'billing'} 
              onClick={() => setCurrentView('billing')} 
            />
            <NavItem 
              icon={<BarChart3 size={20} />} 
              label="Agenda e financeiro"
              active={currentView === 'analytics'} 
              onClick={() => setCurrentView('analytics')} 
            />
          </nav>

          <div className="p-6 border-t border-gray-100">
            <div className="flex items-center gap-3 mb-6 px-2">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-gray-500 font-medium">{user.displayName?.[0]}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{user.displayName}</p>
                <p className="text-xs text-gray-500 truncate">{profile?.role === 'lawyer' ? 'Advogado' : profile?.role || 'Advogado'}</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50 rounded-xl transition-colors"
            >
              <LogOut size={18} />
              Sair
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="h-20 bg-white border-bottom border-gray-200 px-8 flex items-center justify-between">
            <div className="flex items-center gap-4 bg-gray-50 px-4 py-2 rounded-full w-96">
              <Search size={18} className="text-gray-400" />
              <input 
                type="text" 
                placeholder="Buscar clientes e processos..."
                aria-label="Buscar clientes e processos"
                value={term}
                onChange={e => { setTerm(e.target.value); setCurrentView('consultas'); }}
                className="bg-transparent border-none focus:ring-0 text-sm w-full text-gray-900 placeholder:text-gray-400"
              />
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors relative">
                <Bell size={22} />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
              </button>
              <button 
                onClick={() => setIsCaseModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white rounded-full text-sm font-medium hover:bg-gray-800 transition-all shadow-sm"
              >
                <Plus size={18} />
                Novo Processo
              </button>
            </div>
          </header>

          {/* View Content */}
          <div className="flex-1 overflow-y-auto p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentView === 'case-detail' ? `case-${selectedCaseId}` : currentView}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {currentView === 'consultas' && <Consultas clients={clients} cases={cases} term={term} setTerm={setTerm} openCase={id => {setSelectedCaseId(id); setCurrentView('case-detail');}} />}
                {currentView === 'dashboard' && (
                  <DashboardView 
                    cases={cases}
                    tasks={tasks} 
                    clients={clients} 
                    timeEntries={timeEntries}
                    onViewCase={(id) => {
                      setSelectedCaseId(id);
                      setCurrentView('case-detail');
                    }}
                    onViewAllTasks={() => setCurrentView('tasks')}
                    onViewAllCases={() => setCurrentView('cases')}
                  />
                )}
                {currentView === 'cases' && (
                  <CasesView 
                    cases={cases}
                    onAddCase={() => setIsCaseModalOpen(true)}
                    onViewCase={(id) => {
                      setSelectedCaseId(id);
                      setCurrentView('case-detail');
                    }}
                  />
                )}
                {currentView === 'clients' && (
                  <ClientsView cases={cases}
                    clients={clients} 
                    onAddClient={() => setIsClientModalOpen(true)}
                  />
                )}
                {currentView === 'tasks' && (
                  <TasksView tasks={tasks} cases={cases} onAddTask={() => setIsTaskModalOpen(true)} />
                )}
                {currentView === 'case-detail' && selectedCase && (
                  <CaseDetailView 
                    caseData={selectedCase} 
                    client={selectedClient}
                    onBack={() => setCurrentView('cases')} 
                    onLogTime={() => setIsTimeModalOpen(true)}
                    onScheduleTask={() => setIsTaskModalOpen(true)}
                    onCloseCase={() => handleCloseCase(selectedCase.id)}
                  />
                )}
                {currentView === 'billing' && (
                  <BillingView timeEntries={timeEntries} cases={cases} />
                )}
                {currentView === 'analytics' && (
                  <Office cases={cases} tasks={tasks} timeEntries={timeEntries} uid={user.uid} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        {/* Modals */}
        <NewCaseModal 
          isOpen={isCaseModalOpen} 
          onClose={() => setIsCaseModalOpen(false)} 
          clients={clients}
          userId={user.uid}
          onAddNewClient={() => {
            setIsCaseModalOpen(false);
            setIsClientModalOpen(true);
          }}
        />
        <NewClientModal 
          isOpen={isClientModalOpen} 
          onClose={() => setIsClientModalOpen(false)} 
          userId={user.uid}
        />
        <NewTaskModal 
          isOpen={isTaskModalOpen} 
          onClose={() => setIsTaskModalOpen(false)} 
          cases={cases}
          userId={user.uid}
        />
        {selectedCase && (
          <NewTimeEntryModal 
            isOpen={isTimeModalOpen} 
            onClose={() => setIsTimeModalOpen(false)} 
            caseData={selectedCase}
            userId={user.uid}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
        active 
          ? 'bg-gray-900 text-white shadow-md' 
          : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

async function toggleTask(task:Task){
  const completed=task.status==='completed';
  if(task.cents && !window.confirm(completed?'Reabrir lançamento financeiro?':'Confirmar liquidação do lançamento financeiro?'))return;
  try {
    await updateDoc(doc(db,'tasks',task.id),{status:completed?'todo':'completed'});
  } catch {
    window.alert('Falha ao atualizar tarefa. Verifique a conexão e as permissões.');
  }
}
// Sub-Views
function DashboardView({ cases, tasks, clients, timeEntries, onViewCase, onViewAllTasks, onViewAllCases }: { 
  cases: Case[], 
  tasks: Task[], 
  clients: Client[], 
  timeEntries: TimeEntry[],
  onViewCase: (id: string) => void,
  onViewAllTasks: () => void,
  onViewAllCases: () => void
}) {
  const activeCases = cases.filter(c => c.status === 'active');
  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const unbilledAmount = timeEntries
    .filter(t => !t.isBilled)
    .reduce((acc, curr) => acc + (curr.durationMinutes / 60) * curr.hourlyRate, 0);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };
  
  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-serif font-medium text-gray-900">Bem-vindo de volta, Doutor</h1>
          <p className="text-gray-500 mt-1">Aqui está o que está acontecendo em sua prática hoje.</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-gray-900">{format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}</p>
          <p className="text-xs text-gray-500">Visão Geral</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Processos Ativos" value={activeCases.length} change={cases.filter(c=>c.createdAt?.startsWith(format(new Date(),'yyyy-MM'))).length+' cadastrados este mês'} />
        <StatCard title="Tarefas Pendentes" value={pendingTasks.length} change={pendingTasks.filter(t=>t.dueDate?.startsWith(format(new Date(),'yyyy-MM-dd'))).length+' para hoje'} />
        <StatCard title="Honorários Pendentes" value={formatCurrency(unbilledAmount)} change="Não faturado" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Cases */}
        <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-serif font-medium text-gray-900">Processos Recentes</h2>
            <button 
              onClick={() => onViewAllCases()}
              className="text-sm text-gray-500 hover:text-gray-900 font-medium flex items-center gap-1"
            >
              Ver todos <ChevronRight size={16} />
            </button>
          </div>
          <div className="space-y-4">
            {cases.slice(0, 4).map(c => (
              <button 
                key={c.id} 
                onClick={() => onViewCase(c.id)}
                className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100 text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">{c.title}</h3>
                    <p className="text-xs text-gray-500">{c.caseNumber || 'Sem número'}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  c.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'
                }`}>
                  {c.status === 'active' ? 'Ativo' : c.status === 'closed' ? 'Fechado' : 'Pendente'}
                </span>
              </button>
            ))}
            {cases.length === 0 && (
              <p className="text-center py-8 text-gray-400 text-sm italic">Nenhum processo encontrado.</p>
            )}
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-serif font-medium text-gray-900">Próximos Prazos</h2>
            <button 
              onClick={() => onViewAllTasks()}
              className="text-sm text-gray-500 hover:text-gray-900 font-medium flex items-center gap-1"
            >
              Ver todos <ChevronRight size={16} />
            </button>
          </div>
          <div className="space-y-4">
            {pendingTasks.slice(0, 4).map(t => (
              <div key={t.id} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-gray-50 transition-colors">
                <div className={`w-2 h-12 rounded-full ${
                  t.dueDate < format(new Date(),'yyyy-MM-dd') ? 'bg-red-400' : 'bg-indigo-400'
                }`} />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-gray-900">{t.title}</h3>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <CalendarIcon size={12} />
                    {format(parseISO(t.dueDate), 'dd/MM/yyyy')}
                  </p>
                </div>
                <button aria-label="Concluir tarefa" onClick={()=>toggleTask(t)} className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-white hover:text-emerald-500 transition-all">
                  <CheckSquare size={16} />
                </button>
              </div>
            ))}
            {pendingTasks.length === 0 && (
              <p className="text-center py-8 text-gray-400 text-sm italic">Nenhuma tarefa encontrada.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, change }: { title: string, value: string | number, change: string }) {
  return (
    <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm">
      <p className="text-sm font-medium text-gray-500 mb-2">{title}</p>
      <div className="flex items-end justify-between">
        <h3 className="text-4xl font-serif font-medium text-gray-900">{value}</h3>
        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
          {change}
        </span>
      </div>
    </div>
  );
}

function CasesView({ cases, onAddCase, onViewCase }: { cases: Case[], onAddCase: () => void, onViewCase: (id: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-medium text-gray-900">Gestão de Processos</h1>
        <div className="flex gap-3">
          <button className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">
            Filtrar
          </button>
          <button 
            onClick={onAddCase}
            className="px-4 py-2 text-sm font-medium text-white bg-gray-900 rounded-xl hover:bg-gray-800"
          >
            Adicionar Processo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {cases.map(c => (
          <button 
            key={c.id} 
            onClick={() => onViewCase(c.id)}
            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all group text-left"
          >
            <div className="flex justify-between items-start mb-4">
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                c.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'
              }`}>
                {c.status === 'active' ? 'Ativo' : c.status === 'closed' ? 'Fechado' : 'Pendente'}
              </span>
              <div className="text-gray-400 group-hover:text-indigo-600 transition-colors">
                <ChevronRight size={18} />
              </div>
            </div>
            <h3 className="text-lg font-serif font-medium text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors">{c.title}</h3>
            <p className="text-sm text-gray-500 mb-4 line-clamp-2">{c.description || 'Nenhuma descrição fornecida.'}</p>
            
            <div className="pt-4 border-t border-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500">
                  {c.court?.[0] || 'C'}
                </div>
                <span className="text-xs text-gray-500 font-medium truncate max-w-[120px]">{c.court || 'Tribunal Geral'}</span>
              </div>
              <span className="text-xs text-gray-400">{format(new Date(c.updatedAt), 'd \'de\' MMM')}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function ClientsView({ cases, clients, onAddClient }: { cases: Case[], clients: Client[], onAddClient: () => void }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-medium text-gray-900">Clientes</h1>
        <button 
          onClick={onAddClient}
          className="px-4 py-2 text-sm font-medium text-white bg-gray-900 rounded-xl hover:bg-gray-800"
        >
          Adicionar Cliente
        </button>
      </div>

      <ReviewClients cases={cases} clients={clients}/>
      <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Nome</th>
              <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Contato</th>
              <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
              <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {clients.map(client => (
              <tr key={client.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-8 py-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                      {client.name[0]}
                    </div>
                    <span className="font-medium text-gray-900">{client.name}</span>
                  </div>
                </td>
                <td className="px-8 py-5">
                  <p className="text-sm text-gray-900">{client.email}</p>
                  <p className="text-xs text-gray-500">{client.phone}</p>
                </td>
                <td className="px-8 py-5">
                  <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
                    {(client as Client & {suggested?:boolean}).suggested?'A confirmar':'Ativo'}
                  </span>
                </td>
                <td className="px-8 py-5 text-right">
                  <button className="text-gray-400 hover:text-gray-900 transition-colors">
                    <ChevronRight size={20} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {clients.length === 0 && (
          <div className="py-20 text-center">
            <Users size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-500">Nenhum cliente registrado ainda.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function TasksView({ tasks, cases, onAddTask }: { tasks: Task[], cases: Case[], onAddTask: () => void }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-100 text-emerald-700';
      case 'in-progress': return 'bg-amber-100 text-amber-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return 'Concluída';
      case 'in-progress': return 'Em Andamento';
      default: return 'Pendente';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-medium text-gray-900">Tarefas e Prazos</h1>
        <button 
          onClick={onAddTask}
          className="px-5 py-2.5 text-sm font-medium text-white bg-gray-900 rounded-full hover:bg-gray-800 transition-all shadow-sm flex items-center gap-2"
        >
          <Plus size={18} />
          Nova Tarefa
        </button>
      </div>

      <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50">
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Título</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Processo Associado</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Prazo</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tasks.map(task => {
                const associatedCase = cases.find(c => c.id === task.caseId);
                const isOverdue = task.dueDate < format(new Date(),'yyyy-MM-dd') && task.status !== 'completed';

                return (
                  <tr key={task.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusColor(task.status)}`}>
                        {getStatusLabel(task.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className={`text-sm font-medium ${task.status === 'completed' ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                          {task.title}
                        </span>
                        {task.description && (
                          <span className="text-xs text-gray-500 truncate max-w-xs">{task.description}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {associatedCase ? (
                        <div className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 cursor-pointer">
                          <Briefcase size={14} />
                          <span className="text-sm font-medium">{associatedCase.title}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 italic">Não associado</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className={`text-sm font-medium ${isOverdue ? 'text-red-600' : 'text-gray-700'}`}>
                          {format(parseISO(task.dueDate), 'dd/MM/yyyy')}
                        </span>
                        <span className="text-[10px] text-gray-400 uppercase font-bold">
                          {isOverdue ? 'Atrasado' : 'Vencimento'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={()=>toggleTask(task)} className="text-sm text-indigo-700 hover:underline">{task.status==='completed'?'Reabrir':'Concluir'}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {tasks.length === 0 && (
          <div className="py-20 text-center">
            <CheckSquare size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-500 font-serif text-lg">Nenhuma tarefa encontrada</p>
            <p className="text-sm text-gray-400 mt-1">Tudo em dia! Nenhuma tarefa pendente.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function BillingView({ timeEntries, cases }: { timeEntries: TimeEntry[], cases: Case[] }) {
  const totalMinutes = timeEntries.reduce((acc, curr) => acc + curr.durationMinutes, 0);
  const totalAmount = timeEntries.reduce((acc, curr) => acc + (curr.durationMinutes / 60) * curr.hourlyRate, 0);
  const unbilledAmount = timeEntries
    .filter(t => !t.isBilled)
    .reduce((acc, curr) => acc + (curr.durationMinutes / 60) * curr.hourlyRate, 0);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-medium text-gray-900">Horas e Faturamento</h1>
        <div className="flex gap-4">
          <div className="bg-white px-6 py-3 rounded-2xl border border-gray-100 shadow-sm">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total não faturado</p>
            <p className="text-xl font-serif font-medium text-amber-600">{formatCurrency(unbilledAmount)}</p>
          </div>
          <div className="bg-gray-900 px-6 py-3 rounded-2xl shadow-lg">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Acumulado</p>
            <p className="text-xl font-serif font-medium text-white">{formatCurrency(totalAmount)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 bg-gray-50/50">
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Data</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Processo</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Descrição</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Duração</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Valor</th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {timeEntries.map(entry => {
                const associatedCase = cases.find(c => c.id === entry.caseId);
                const amount = (entry.durationMinutes / 60) * entry.hourlyRate;
                
                return (
                  <tr key={entry.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {format(new Date(entry.date), 'dd/MM/yyyy')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-indigo-600 font-medium text-sm">
                        <Briefcase size={14} />
                        {associatedCase?.title || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {entry.description}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {Math.floor(entry.durationMinutes / 60)}h {entry.durationMinutes % 60}m
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {formatCurrency(amount)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        entry.isBilled ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                      }`}>
                        {entry.isBilled ? 'Faturado' : 'Pendente'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {timeEntries.length === 0 && (
          <div className="py-20 text-center">
            <Clock size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-500 font-serif text-lg">Nenhum registro de horas</p>
            <p className="text-sm text-gray-400 mt-1">Comece a registrar horas nos detalhes de cada processo.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CaseDetailView({ 
  caseData, 
  client, 
  onBack,
  onLogTime,
  onScheduleTask,
  onCloseCase
}: { 
  caseData: Case, 
  client?: Client, 
  onBack: () => void,
  onLogTime: () => void,
  onScheduleTask: () => void,
  onCloseCase: () => void
}) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDoc, setGeneratedDoc] = useState<string | null>(null);

  const [useAI,setUseAI]=useState(false);
  const [docError,setDocError]=useState('');
  const handleGenerate = async (type: string) => {
    if (!client) return;
    setIsGenerating(true);
    setDocError('');
    try {
      setGeneratedDoc(useAI?await generateLegalDocument(type,caseData,client):draft(type,caseData,client));
    } catch(e){setDocError(e instanceof Error?e.message:'Falha ao gerar minuta.');}
    finally {setIsGenerating(false);}
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-white rounded-full transition-colors">
          <ArrowLeft size={24} className="text-gray-400" />
        </button>
        <div>
          <h1 className="text-3xl font-serif font-medium text-gray-900">{caseData.title}</h1>
          <p className="text-gray-500">Processo #{caseData.caseNumber || 'N/A'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Case Info */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm">
            <h2 className="text-xl font-serif font-medium text-gray-900 mb-6">Detalhes do Processo</h2>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Status</p>
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  caseData.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'
                }`}>
                  {caseData.status === 'active' ? 'Ativo' : caseData.status === 'closed' ? 'Fechado' : 'Pendente'}
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Tribunal</p>
                <p className="text-sm font-medium text-gray-900">{caseData.court || 'N/A'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Descrição</p>
                <p className="text-sm text-gray-600 leading-relaxed">{caseData.description || 'Nenhuma descrição fornecida.'}</p>
              </div>
            </div>
          </div>

          <details><summary className="cursor-pointer text-indigo-700 mb-3">Consultar andamento atualizado</summary><PublicQueries initial={caseData.caseNumber} /></details>
          {caseData.dataJudInfo && (
            <div className="bg-indigo-50 rounded-[32px] p-8 border border-indigo-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-serif font-medium text-indigo-900">Insights DataJud</h2>
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-widest">
                  <CheckCircle2 size={16} />
                  Verificado pelo CNJ
                </div>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/50 p-4 rounded-2xl">
                    <p className="text-[10px] font-bold text-indigo-400 uppercase mb-1">Classe</p>
                    <p className="text-sm font-medium text-indigo-900">{caseData.dataJudInfo.classe?.nome || 'N/A'}</p>
                  </div>
                  <div className="bg-white/50 p-4 rounded-2xl">
                    <p className="text-[10px] font-bold text-indigo-400 uppercase mb-1">Assunto</p>
                    <p className="text-sm font-medium text-indigo-900">{caseData.dataJudInfo.assuntos?.[0]?.nome || 'N/A'}</p>
                  </div>
                </div>
                <div className="bg-white/50 p-6 rounded-2xl">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase mb-3">Movimentações Recentes</p>
                  <div className="space-y-3">
                    {caseData.dataJudInfo.movimentos?.slice(0, 3).map((m: any, i: number) => (
                      <div key={i} className="flex gap-3 text-sm">
                        <span className="text-indigo-400 font-mono text-xs">{format(new Date(m.dataHora), 'dd/MM')}</span>
                        <p className="text-indigo-900">{m.nome}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Document Generator */}
          <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-serif font-medium text-gray-900">Gerador de Documentos</h2>
              <Wand2 size={20} className="text-indigo-500" />
            </div>
            <p className="text-sm mb-3">Edite e baixe a minuta antes de sair. As alterações ficam nesta tela.</p>
            <label className="block text-sm mb-4"><input type="checkbox" checked={useAI} onChange={e=>setUseAI(e.target.checked)}/> Usar Gemini e enviar descrição do caso e tribunal ao Google. Revise dados confidenciais antes de ativar.</label>
            {docError&&<p role="alert" className="text-red-700">{docError}</p>}
            <div className="flex flex-wrap gap-3 mb-8">
              {documentTypes.map(type => (
                <button 
                  key={type}
                  onClick={() => handleGenerate(type)}
                  disabled={isGenerating}
                  className="px-4 py-2 bg-gray-50 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-100 transition-all border border-gray-100 disabled:opacity-50"
                >
                  {type}
                </button>
              ))}
            </div>

            {isGenerating && (
              <div className="py-12 text-center">
                <Loader2 className="animate-spin mx-auto text-indigo-500 mb-4" size={32} />
                <p className="text-gray-500 font-medium">Gemini está redigindo seu documento...</p>
              </div>
            )}

            {generatedDoc!==null && !isGenerating && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-gray-50 rounded-2xl p-8 border border-gray-100 relative group"
              >
                <button className="flex gap-2 mb-4" onClick={()=>{
                  const link=document.createElement('a');
                  link.href=URL.createObjectURL(new Blob([generatedDoc],{type:'text/plain;charset=utf-8'}));
                  link.download='minuta.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
                }}><Download size={18}/> Baixar minuta</button>
                <textarea aria-label="Minuta" className="w-full bg-white rounded-xl p-3 text-sm" rows={18} value={generatedDoc} onChange={e=>setGeneratedDoc(e.target.value)}/>
              </motion.div>
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-8">
          {/* Client Info */}
          <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">Informações do Cliente</h3>
            {client ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg">
                    {client.name[0]}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{client.name}</p>
                    <p className="text-xs text-gray-500">Cliente Ativo</p>
                  </div>
                </div>
                <div className="pt-4 space-y-3">
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Bell size={16} className="text-gray-400" />
                    {client.email || 'Sem e-mail'}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Clock size={16} className="text-gray-400" />
                    {client.phone || 'Sem telefone'}
                  </div>
                </div>
                <button className="w-full mt-4 py-3 px-4 bg-gray-50 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-100 transition-all flex items-center justify-center gap-2">
                  Contatar Cliente
                  <ExternalLink size={14} />
                </button>
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">Nenhum cliente associado.</p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-gray-900 rounded-[32px] p-8 text-white shadow-xl">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-6">Ações do Processo</h3>
            <div className="space-y-3">
              <button 
                onClick={onLogTime}
                className="w-full flex items-center justify-between p-4 bg-white/10 rounded-2xl hover:bg-white/20 transition-all text-sm font-medium"
              >
                Registrar Horas
                <Clock size={18} />
              </button>
              <button 
                onClick={onScheduleTask}
                className="w-full flex items-center justify-between p-4 bg-white/10 rounded-2xl hover:bg-white/20 transition-all text-sm font-medium"
              >
                Agendar Prazo
                <CalendarIcon size={18} />
              </button>
              {caseData.status !== 'closed' && (
                <button 
                  onClick={() => {
                    if (window.confirm('Tem certeza que deseja fechar este processo?')) {
                      onCloseCase();
                    }
                  }}
                  className="w-full flex items-center justify-between p-4 bg-red-500/20 text-red-400 rounded-2xl hover:bg-red-500/30 transition-all text-sm font-medium mt-8"
                >
                  Fechar Processo
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
