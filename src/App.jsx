import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LoginModal from './components/LoginModal';
import ResetModal from './components/ResetModal';
import CashCountModal from './components/CashCountModal';
import DashboardView from './components/DashboardView';
import CommitteesView from './components/CommitteesView';
import TithesView from './components/TithesView';
import OfferingsView from './components/OfferingsView';
import ProjectsView from './components/ProjectsView';
import ReportsView from './components/ReportsView';
import StatisticsView from './components/StatisticsView';
import SettingsView from './components/SettingsView';
import AdminView from './components/AdminView';
import TesoritoAI from './components/TesoritoAI';
import useMediaQuery from './hooks/useMediaQuery';

import { apiDb, fetchLoginOptions, verifyServerSession, clearAuthSession, getAuthToken } from './services/apiClient';
import { logAuditAction } from './utils/auditLogger';
import { getTodayDateString, getAvailableAccountingYears } from './utils/formatters';

import {
  Home,
  Users,
  Calculator,
  HandHeart,
  Target,
  FileText,
  PieChart,
  Settings,
  Crown,
  WifiOff,
  Menu,
  Check
} from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';

export default function App() {
  // Estado de usuario y autenticación
  const [congregationId, setCongregationId] = useState('cong-zuluaga');
  const [congregationName, setCongregationName] = useState('Zuluaga-Central D21');
  const [userName, setUserName] = useState('Tesorero');
  const [userRole, setUserRole] = useState('TESORERO');
  const [userCommitteeId, setUserCommitteeId] = useState(null);
  const [isLoginOpen, setIsLoginOpen] = useState(true);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isCashCountOpen, setIsCashCountOpen] = useState(false);

  // Estado de Navegación y Año Contable (Siempre inicia en el año actual; en diciembre habilita automáticamente el año siguiente)
  const currentCalendarYear = String(new Date().getFullYear());
  const [accountingYear, setAccountingYear] = useState(currentCalendarYear);

  useEffect(() => {
    const checkYearRollover = () => {
      const actualYear = String(new Date().getFullYear());
      const prevYear = String(Number(actualYear) - 1);
      setAccountingYear(curr => (curr === prevYear ? actualYear : curr));
    };
    window.addEventListener('focus', checkYearRollover);
    const yearTimer = setInterval(checkYearRollover, 60000);
    return () => {
      window.removeEventListener('focus', checkYearRollover);
      clearInterval(yearTimer);
    };
  }, []);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);

  useEffect(() => {
    setIsMobileMoreOpen(false);
  }, [activeTab]);

  useEffect(() => {
    if (!isMobileMoreOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsMobileMoreOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMoreOpen]);

  // Estado de Red y Sincronización
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [connectedUsers, setConnectedUsers] = useState(1);

  // Estado de Tema, Zoom y Responsive
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('deborita_theme');
    if (saved && saved.includes('dark')) return 'modern-light'; // Forzar migración a claro
    return saved || 'modern-light';
  });
  const [zoomLevel, setZoomLevel] = useState(() => {
    const saved = Number(localStorage.getItem('deborita_zoom_v2'));
    return Number.isFinite(saved) && saved >= 50 && saved <= 200 ? saved : 115;
  });
  const isMobile = useMediaQuery('(max-width: 768px)');

  useEffect(() => {
    // Aplicar Zoom global basado en raíz rem para reacomodar todo el diseño responsivamente (50% - 200%)
    const root = document.documentElement;
    if (zoomLevel === 100) {
      root.style.fontSize = '';
    } else {
      root.style.fontSize = `${zoomLevel}%`;
    }
    localStorage.setItem('deborita_zoom_v2', String(zoomLevel));
  }, [zoomLevel]);

  useEffect(() => {
    // Aplicar Tema al DOM
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark-premium' || theme === 'executive-graphite') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('deborita_theme', theme);
  }, [theme]);

  // Entidades principales de la Base de Datos
  const [users, setUsers] = useState([]);
  const [congregations, setCongregations] = useState([]);
  const [loginCongregations, setLoginCongregations] = useState([]);
  const [loginCommitteeUsers, setLoginCommitteeUsers] = useState([]);
  const [committees, setCommittees] = useState([]);
  const [movements, setMovements] = useState([]);
  const [tithes, setTithes] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [votes, setVotes] = useState([]);

  const loadLoginOptions = async () => {
    if (!isOnline) return;
    try {
      const { congregations: congs, committeeUsers } = await fetchLoginOptions();
      setLoginCongregations(congs || []);
      setLoginCommitteeUsers(committeeUsers || []);
    } catch (err) {
      console.error('Error cargando sedes de acceso:', err);
      if (err.code === 'MISSING_SERVER_ENV') {
        toast.error(err.message, { duration: 7000 });
      }
    }
  };

  const loadAllData = async () => {
    if (!isOnline || !getAuthToken()) return {};
    try {
      const data = await apiDb('loadAll');
      setUsers(data.users || []);
      setCongregations(data.congregations || []);
      setCommittees(data.committees || []);
      setMovements(data.movements || []);
      setTithes(data.tithes || []);
      setOfferings(data.offerings || []);
      setProjects(data.projects || []);
      setVotes(data.votes || []);
      return data;
    } catch (err) {
      console.error('Error cargando datos desde el servidor:', err);
      if (err.status === 401) {
        setIsLoginOpen(true);
      } else {
        toast.error(err.message || 'Error al descargar datos de la nube');
      }
      return {};
    }
  };

  // Cargar opciones de acceso, validar sesión en servidor y sincronizar periódicamente
  useEffect(() => {
    async function initApp() {
      await loadLoginOptions();

      if (!getAuthToken()) {
        setIsLoginOpen(true);
        return;
      }

      try {
        const verification = await verifyServerSession();
        if (verification?.valid && verification.user) {
          const u = verification.user;
          setCongregationId(u.congregationId || 'global');
          setCongregationName(u.congregation || 'Panel General');
          setUserName(u.username);
          setUserRole(u.role);
          setUserCommitteeId(u.committeeId || null);
          if (u.role === 'SUPERADMIN') {
            setActiveTab('admin');
          }
          setIsLoginOpen(false);
          await loadAllData();
        } else {
          clearAuthSession();
          setIsLoginOpen(true);
        }
      } catch (err) {
        console.warn('No se pudo verificar la sesión:', err.message);
        clearAuthSession();
        setIsLoginOpen(true);
      }
    }
    
    if (isOnline) {
      initApp();
    }

    const handleOnline = () => {
      setIsOnline(true);
      toast.success('¡Conexión restaurada! Sincronizando datos...');
      initApp();
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.error('Sin conexión a Internet. La aplicación está bloqueada.', { duration: 6000 });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Sincronización periódica segura (mientras la pestaña esté visible y autenticada)
    const syncTimer = setInterval(() => {
      if (navigator.onLine && !document.hidden && getAuthToken()) {
        loadAllData();
      }
    }, 25000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(syncTimer);
    };
  }, [isOnline]);

  // --- FILTROS Y CÁLCULOS DINÁMICOS POR CONGREGACIÓN Y ROL ---
  const isCommitteeRole = userRole === 'COMITE';
  
  // Buscar usuario actual en la lista completa
  const currentUserObj = users.find(
    u => u.congregationId === congregationId && u.role === userRole && u.name === userName
  ) || users.find(u => u.role === 'COMITE' && (u.name === userName || (userCommitteeId && u.committeeId === userCommitteeId)));

  // Resolución inteligente del comité asignado (por ID, snake_case, coincidencia de nombre o primer comité)
  let resolvedCommitteeId = userCommitteeId || currentUserObj?.committeeId || currentUserObj?.committee_id || null;

  if (isCommitteeRole) {
    const congCommittees = committees.filter(c => c.congregationId === congregationId);
    
    // Buscar coincidencia exacta por ID o Nombre
    let matched = congCommittees.find(c => 
      resolvedCommitteeId && (
        c.id === resolvedCommitteeId || 
        c.name.toLowerCase().trim() === String(resolvedCommitteeId).toLowerCase().trim()
      )
    );

    // Si no hace match directo, buscar por coincidencia entre nombre de usuario y nombre del comité
    if (!matched && userName) {
      const uNameLower = userName.toLowerCase().trim();
      matched = congCommittees.find(c => 
        uNameLower.includes(c.name.toLowerCase().trim()) || 
        c.name.toLowerCase().trim().includes(uNameLower) ||
        (c.treasurer && c.treasurer.toLowerCase().trim() === uNameLower)
      );
    }

    // Fallback de seguridad: si no se encontró coincidencia pero hay comités, asignar el primero
    if (!matched && congCommittees.length > 0) {
      matched = congCommittees[0];
    }

    if (matched) {
      resolvedCommitteeId = matched.id;
    }
  }

  // Años contables disponibles: siempre incluye el año actual y, en diciembre, crea automáticamente el año siguiente con comités y ofrendas en $0
  const availableAccountingYears = getAvailableAccountingYears({
    recordsList: [
      movements.filter(m => m.congregationId === congregationId),
      offerings.filter(o => o.congregationId === congregationId)
    ],
    extraYears: [accountingYear]
  });

  const activeCommittees = committees
    .filter(c => c.congregationId === congregationId && (!isCommitteeRole || c.id === resolvedCommitteeId))
    .map(c => {
      // Cuentas anuales independientes: cada comité inicia en $0 cada nuevo año (ej. 2027)
      const commMovs = movements.filter(
        m => m.committeeId === c.id && m.congregationId === congregationId && !m.annulled && (m.date || '').startsWith(accountingYear)
      );
      const movsIncome = commMovs.filter(m => m.type === 'INGRESO').reduce((acc, m) => acc + (m.amount || 0), 0);
      const movsExpense = commMovs.filter(m => m.type === 'EGRESO').reduce((acc, m) => acc + (m.amount || 0), 0);

      const computedBalance = movsIncome - movsExpense; // Ofrendas se manejan como cuentas separadas
      return {
        ...c,
        balance: computedBalance
      };
    });

  const activeMovements = movements.filter(m => 
    m.congregationId === congregationId && 
    (!isCommitteeRole || m.committeeId === resolvedCommitteeId || activeCommittees.some(c => c.id === m.committeeId))
  );
  const yearScopedMovements = activeMovements.filter(m => (m.date || '').startsWith(accountingYear));

  // Diezmos continúa continuo e independiente entre años
  const activeTithes = tithes.filter(t => t.congregationId === congregationId);
  const activeOfferings = offerings.filter(o => 
    o.congregationId === congregationId && 
    (!isCommitteeRole || o.destinationCommitteeId === resolvedCommitteeId || activeCommittees.some(c => c.id === o.destinationCommitteeId))
  );
  const yearScopedOfferings = activeOfferings.filter(o => (o.date || '').startsWith(accountingYear));
  const activeProjects = projects.filter(p => p.congregationId === congregationId);
  const activeProjectIds = new Set(activeProjects.map(p => p.id));
  const activeVotes = votes.filter(v => activeProjectIds.has(v.projectId));

  // --- HANDLERS DE OPERACIONES DE NEGOCIO (API SEGURA) ---

  const handleCreateCongregation = async (name, pastorName, treasurerName) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const { id } = await apiDb('createCongregation', { name, pastorName, treasurerName });
    await loadAllData();
    await loadLoginOptions();
    return id;
  };

  const handleCreateCommittee = async (committeeData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('createCommittee', committeeData, { congregationId });
      toast.success('Comité creado con éxito');
      loadAllData();
    } catch (error) {
      toast.error('Error al crear comité: ' + error.message);
    }
  };

  const handleUpdateCommittee = async (id, data) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('updateCommittee', { id, name: data.name, treasurer: data.treasurer || '' }, { congregationId });
      toast.success('Comité actualizado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar comité: ' + error.message);
    }
  };

  const handleDeleteCommittee = async (id) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('deleteCommittee', { id }, { congregationId });
      toast.success('Comité eliminado');
      loadAllData();
    } catch (error) {
      toast.error('Error al eliminar comité: ' + error.message);
    }
  };

  const handleAddMovement = async (movementData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('addMovement', movementData, { congregationId });
      toast.success('Movimiento registrado con éxito');
      loadAllData();
    } catch (error) {
      toast.error('Error al guardar movimiento: ' + error.message);
    }
  };

  const handleUpdateMovement = async (movData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('updateMovement', movData, { congregationId });
      toast.success('Movimiento actualizado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar movimiento: ' + error.message);
    }
  };

  const handleAnnulMovement = async (movementId, reason) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('annulMovement', { movementId, reason }, { congregationId });
      toast.success('Movimiento anulado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al anular movimiento: ' + error.message);
    }
  };

  const handleSaveTithe = async (titheData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const newTithe = {
      id: `t-${Date.now()}`,
      congregationId: congregationId,
      date: titheData.date || getTodayDateString(),
      month: titheData.month || String(new Date().getMonth() + 1).padStart(2, '0'),
      year: parseInt(titheData.year) || new Date().getFullYear(),
      pastorName: titheData.pastorName || 'Pastor',
      smlv: Number(titheData.smlv) || 1750905,
      nationalPercentage: Number(titheData.nationalPercentage) || 10,
      grossTithe: Number(titheData.grossTithe) || 0,
      nationalTreasury: Number(titheData.nationalTreasury) || 0,
      localFundAport: Number(titheData.localFundAport) || 0,
      netIncome: Number(titheData.netIncome) || 0,
      calculatedPoint: Number(titheData.calculatedPoint) || 0,
      correctedPoint: Number(titheData.correctedPoint) || 0,
      pastorAllocation: Number(titheData.pastorAllocation) || 0,
      balanceGroup: titheData.pastorName || 'Pastor',
      archived: false
    };

    try {
      await apiDb('saveTithe', newTithe, { congregationId });
      toast.success('Liquidación de diezmo guardada correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al guardar diezmo: ' + error.message);
    }
  };

  const handleUpdateTithe = async (titheId, titheData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const updated = {
      id: titheId,
      date: titheData.date || getTodayDateString(),
      month: titheData.month || String(new Date().getMonth() + 1).padStart(2, '0'),
      year: String(titheData.year || new Date().getFullYear()),
      pastorName: titheData.pastorName || 'Pastor',
      smlv: Number(titheData.smlv) || 1750905,
      nationalPercentage: Number(titheData.nationalPercentage) || 10,
      grossTithe: Number(titheData.grossTithe) || 0,
      nationalTreasury: Number(titheData.nationalTreasury) || 0,
      localFundAport: Number(titheData.localFundAport) || 0,
      netIncome: Number(titheData.netIncome) || 0,
      calculatedPoint: Number(titheData.calculatedPoint) || 0,
      correctedPoint: Number(titheData.correctedPoint) || 0,
      pastorAllocation: Number(titheData.pastorAllocation) || 0,
      balanceGroup: titheData.pastorName || 'Pastor'
    };

    try {
      await apiDb('updateTithe', updated, { congregationId });
      toast.success('Liquidación de diezmo actualizada correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar diezmo: ' + error.message);
    }
  };

  const handleAddOffering = async (offeringData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const descriptionStr = offeringData.notes || offeringData.description || '';
    const responsibleStr = offeringData.responsible ? `[${offeringData.responsible}] ` : '';
    
    const jsDate = new Date(offeringData.date + 'T12:00:00Z');
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const calculatedDayOfWeek = dayNames[jsDate.getUTCDay()];

    const newOffering = {
      id: `off-${Date.now()}`,
      congregationId: congregationId,
      date: offeringData.date,
      dayOfWeek: offeringData.dayOfWeek || calculatedDayOfWeek,
      destinationCommitteeId: offeringData.destinationCommitteeId,
      amount: offeringData.amount,
      responsible: offeringData.responsible || 'Tesorero',
      description: `${responsibleStr}${descriptionStr}`.trim(),
      notes: descriptionStr,
      type: offeringData.type || 'OFRENDA'
    };

    try {
      await apiDb('addOffering', newOffering, { congregationId });
      toast.success('Ofrenda guardada correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al guardar ofrenda: ' + error.message);
    }
  };

  const handleUpdateOffering = async (offeringData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const descriptionStr = offeringData.notes || offeringData.description || '';
    const responsibleStr = offeringData.responsible ? `[${offeringData.responsible}] ` : '';

    const jsDate = new Date(offeringData.date + 'T12:00:00Z');
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const calculatedDayOfWeek = dayNames[jsDate.getUTCDay()];

    const updatedOffering = {
      id: offeringData.id,
      date: offeringData.date,
      dayOfWeek: offeringData.dayOfWeek || calculatedDayOfWeek,
      destinationCommitteeId: offeringData.destinationCommitteeId,
      amount: offeringData.amount,
      responsible: offeringData.responsible || 'Tesorero',
      description: `${responsibleStr}${descriptionStr}`.trim(),
      notes: descriptionStr,
      type: offeringData.type || 'OFRENDA'
    };

    try {
      await apiDb('updateOffering', updatedOffering, { congregationId });
      toast.success('Ofrenda actualizada correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar ofrenda: ' + error.message);
    }
  };

  const handleDeleteOffering = async (offering) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('deleteOffering', { id: offering.id }, { congregationId });
      toast.success('Ofrenda eliminada correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al eliminar ofrenda: ' + error.message);
    }
  };

  const handleDeleteTithe = async (tithe) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('deleteTithe', { id: tithe.id }, { congregationId });
      toast.success('Diezmo eliminado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al eliminar diezmo: ' + error.message);
    }
  };

  const handleCreateProject = async (projectData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const newProject = {
      id: `proj-${Date.now()}`,
      congregationId: congregationId,
      name: projectData.name,
      description: projectData.description || '',
      targetAmount: Number(projectData.financialGoal ?? projectData.targetAmount) || 0,
      financialGoal: Number(projectData.financialGoal ?? projectData.targetAmount) || 0,
      totalRaised: 0,
      startDate: projectData.startDate || getTodayDateString(),
      endDate: projectData.endDate ? projectData.endDate : '',
      status: projectData.status || 'ACTIVO'
    };

    try {
      await apiDb('createProject', newProject, { congregationId });
      toast.success('Proyecto creado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al crear proyecto: ' + error.message);
    }
  };

  const handleUpdateProject = async (projectId, projectData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const updated = {
      id: projectId,
      name: projectData.name,
      description: projectData.description || '',
      financialGoal: Number(projectData.financialGoal ?? projectData.targetAmount) || 0,
      targetAmount: Number(projectData.financialGoal ?? projectData.targetAmount) || 0,
      startDate: projectData.startDate || getTodayDateString(),
      endDate: projectData.endDate ? projectData.endDate : '',
      status: projectData.status || 'ACTIVO'
    };

    try {
      await apiDb('updateProject', updated, { congregationId });
      toast.success('Proyecto actualizado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar proyecto: ' + error.message);
    }
  };

  const handleDeleteProject = async (projectId) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('deleteProject', { projectId }, { congregationId });
      toast.success('Proyecto y votos eliminados');
      loadAllData();
    } catch (error) {
      toast.error('Error al eliminar proyecto: ' + error.message);
    }
  };

  const handleAddVote = async (voteData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    
    const targetProjId = voteData.projectId || projects.find(p => p.congregationId === congregationId)?.id;
    if (!targetProjId) {
      toast.error('Debes seleccionar o crear un proyecto primero');
      return;
    }

    const newVote = {
      projectId: targetProjId,
      memberName: voteData.memberName || voteData.voterName || 'Anónimo',
      voterName: voteData.memberName || voteData.voterName || 'Anónimo',
      amount: Number(voteData.amount) || 0,
      notes: voteData.notes || '',
      date: voteData.date || getTodayDateString()
    };

    try {
      await apiDb('addVote', newVote, { congregationId });
      toast.success('Voto registrado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al añadir voto: ' + error.message);
    }
  };

  const handleUpdateVote = async (voteData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    const updatedVote = {
      id: voteData.id,
      projectId: voteData.projectId,
      memberName: voteData.memberName || voteData.voterName || 'Anónimo',
      voterName: voteData.memberName || voteData.voterName || 'Anónimo',
      amount: Number(voteData.amount) || 0,
      notes: voteData.notes || '',
      date: voteData.date || getTodayDateString()
    };

    try {
      await apiDb('updateVote', updatedVote, { congregationId });
      toast.success('Voto actualizado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar voto: ' + error.message);
    }
  };

  const handleDeleteVote = async (vote) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('deleteVote', { id: vote.id }, { congregationId });
      toast.success('Voto eliminado correctamente');
      loadAllData();
    } catch (error) {
      toast.error('Error al eliminar voto: ' + error.message);
    }
  };

  const handleUpdateCongregationSettings = async (congData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('updateCongregationSettings', { name: congData.name, city: congData.city }, { congregationId });
      setCongregationName(congData.name);
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar congregación: ' + error.message);
    }
  };

  const handleUpdateUsersSettings = async (updatedUsers) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('updateUsersSettings', { users: updatedUsers }, { congregationId });

      const currentUserUpdate = updatedUsers.find(
        u => u.congregationId === congregationId && u.role === userRole
      );
      if (currentUserUpdate) {
        setUserName(currentUserUpdate.name);
        const saved = localStorage.getItem('deborita_session');
        if (saved) {
          localStorage.setItem('deborita_session', JSON.stringify({
            congregationId: currentUserUpdate.congregationId,
            congregation: congregationName,
            username: currentUserUpdate.name,
            role: currentUserUpdate.role
          }));
        }
      }
      loadAllData();
    } catch (error) {
      toast.error('Error al actualizar usuarios: ' + error.message);
    }
  };

  const handleChangeOwnPin = async (currentPin, newPin) => {
    if (!isOnline) { throw new Error('Sin conexión a Internet'); }
    await apiDb('changeOwnPin', { currentPin, newPin }, { congregationId });
    loadAllData();
  };

  // --- HANDLERS SUPERADMIN DE GESTIÓN GLOBAL ---
  const handleUpdateCongregationByAdmin = async (congId, congData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('updateCongregationByAdmin', { congId, name: congData.name, city: congData.city });
      toast.success('Congregación actualizada con éxito');
      loadAllData();
    } catch (err) {
      toast.error('Error al actualizar congregación: ' + err.message);
    }
  };

  const handleDeleteCongregation = async (congId) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('deleteCongregation', { congId });
      toast.success('Congregación y todos sus datos eliminados');
      loadAllData();
    } catch (err) {
      toast.error('Error al eliminar congregación: ' + err.message);
    }
  };

  const handleCreateUser = async (userData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('createUser', userData, { congregationId });
      toast.success('Usuario creado con éxito');
      loadAllData();
    } catch (err) {
      toast.error('Error al crear usuario: ' + err.message);
    }
  };

  const handleUpdateUser = async (userId, userData) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('updateUser', { userId, ...userData });
      toast.success('Usuario actualizado con éxito');
      loadAllData();
    } catch (err) {
      toast.error('Error al actualizar usuario: ' + err.message);
    }
  };

  const handleResetPin = async (userId, newPinHashed) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('resetPin', { userId, newPinHashed });
      loadAllData();
    } catch (err) {
      toast.error('Error al restablecer PIN: ' + err.message);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!isOnline) { toast.error('Sin conexión a Internet'); return; }
    try {
      await apiDb('deleteUser', { userId }, { congregationId });
      toast.success('Usuario eliminado');
      loadAllData();
    } catch (err) {
      toast.error('Error al eliminar usuario: ' + err.message);
    }
  };

  const handleAIAction = async (action, rawData) => {
    try {
      // Desenvolver los datos si la IA los anidó en "data" (Groq Llama-3.1 suele hacer esto)
      const data = rawData.data && typeof rawData.data === 'object' ? rawData.data : rawData;

      const safeAmount = Number(data.amount) || 0;
      let safeDate = data.date;
      if (!safeDate || !safeDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
        safeDate = getTodayDateString();
      }

      // Inferencia inteligente por si la IA aplanó el JSON y perdió el campo "action"
      let finalAction = action;
      if (!finalAction || finalAction === 'UNKNOWN') {
        if (data.type === 'INGRESO' || data.type === 'EGRESO') finalAction = 'CREATE_MOVEMENT';
        else if (data.grossIncome || data.grossTithe) finalAction = 'CREATE_TITHE';
        else if (data.targetAmount !== undefined) finalAction = 'CREATE_PROJECT';
        else if (data.destinationCommitteeName || data.amount) finalAction = 'CREATE_OFFERING'; // Fallback
      }

      switch (finalAction) {
        case 'CREATE_MOVEMENT':
          const foundCommMov = activeCommittees.find(c => c.name.toLowerCase().includes(data.committeeName?.toLowerCase() || '')) || activeCommittees[0];
          await handleAddMovement({
            committeeId: foundCommMov ? foundCommMov.id : '',
            type: data.type === 'EGRESO' ? 'EGRESO' : 'INGRESO',
            amount: safeAmount,
            description: data.description || 'Movimiento generado por IA',
            date: safeDate
          });
          break;
        case 'CREATE_OFFERING':
          const foundCommOff = activeCommittees.find(c => c.name.toLowerCase().includes(data.destinationCommitteeName?.toLowerCase() || '')) || activeCommittees[0];
          await handleAddOffering({
            destinationCommitteeId: foundCommOff ? foundCommOff.id : '',
            type: 'OFRENDA',
            amount: safeAmount,
            responsible: '',
            description: data.description || 'Ofrenda generada por IA',
            date: safeDate
          });
          break;
        case 'CREATE_TITHE':
          const gross = safeAmount;
          const national = gross * 0.10;
          const local = gross * 0.10;
          const net = gross - national - local;
          const alloc = net * 0.50;
          await handleSaveTithe({
            date: safeDate,
            month: safeDate.substring(5, 7),
            year: safeDate.substring(0, 4),
            grossTithe: gross,
            nationalPercentage: 10,
            nationalTreasury: national,
            localFundAport: local,
            netIncome: net,
            pastorAllocation: alloc,
            correctedPoint: 50,
            pastorName: data.memberOrGroupName || 'Anónimo'
          });
          break;
        case 'CREATE_PROJECT':
          await handleCreateProject({
            name: data.name || 'Nuevo Proyecto IA',
            description: data.description || '',
            targetAmount: Number(data.targetAmount) || 0,
            status: 'ACTIVO',
            startDate: safeDate,
            endDate: null
          });
          break;
      }
    } catch (err) {
      console.error(err);
      throw new Error('Error ejecutando la acción de Tesorito: ' + err.message);
    }
  };

  const isCommitteeUser = userRole === 'COMITE';
  const navItems = [
    ...(userRole === 'SUPERADMIN' ? [{
      id: 'admin',
      label: 'Administración',
      mobileLabel: 'Admin',
      icon: Crown,
      accent: 'indigo',
      activeGradient: 'from-indigo-600 to-purple-600 text-white shadow-indigo-500/30 ring-2 ring-indigo-400/50',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      iconBg: 'bg-indigo-100 dark:bg-indigo-950/70',
      hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-800'
    }] : []),
    { 
      id: 'dashboard', 
      label: 'Inicio', 
      mobileLabel: 'Inicio',
      icon: Home,
      accent: 'blue',
      activeGradient: 'from-blue-600 to-indigo-600 text-white shadow-blue-500/30 ring-2 ring-blue-400/50',
      iconColor: 'text-blue-600 dark:text-blue-400',
      iconBg: 'bg-blue-100 dark:bg-blue-950/70',
      hoverBorder: 'hover:border-blue-300 dark:hover:border-blue-800',
      mobileActiveBg: 'bg-blue-700 dark:bg-blue-500 text-white shadow-sm shadow-blue-600/30',
      mobileActiveText: 'font-bold text-blue-800 dark:text-blue-400',
      mobileTopBar: 'bg-blue-800 dark:bg-blue-400'
    },
    { 
      id: 'committees', 
      label: 'Comités', 
      mobileLabel: 'Comités',
      icon: Users,
      accent: 'emerald',
      activeGradient: 'from-emerald-600 to-teal-600 text-white shadow-emerald-500/30 ring-2 ring-emerald-400/50',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-100 dark:bg-emerald-950/70',
      hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-800',
      mobileActiveBg: 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-sm shadow-emerald-600/30',
      mobileActiveText: 'font-bold text-emerald-700 dark:text-emerald-400',
      mobileTopBar: 'bg-emerald-700 dark:bg-emerald-400'
    },
    ...(!isCommitteeUser && userRole !== 'VISITA' ? [{ 
      id: 'tithes', 
      label: 'Diezmos', 
      mobileLabel: 'Diezmos',
      icon: Calculator,
      accent: 'blue',
      activeGradient: 'from-blue-600 to-blue-700 text-white shadow-blue-500/30 ring-2 ring-blue-400/50',
      iconColor: 'text-blue-600 dark:text-blue-400',
      iconBg: 'bg-blue-100 dark:bg-blue-950/70',
      hoverBorder: 'hover:border-blue-300 dark:hover:border-blue-800',
      mobileActiveBg: 'bg-blue-600 dark:bg-blue-500 text-white shadow-sm shadow-blue-600/30',
      mobileActiveText: 'font-bold text-blue-700 dark:text-blue-400',
      mobileTopBar: 'bg-blue-700 dark:bg-blue-400'
    }] : []),
    { 
      id: 'offerings', 
      label: 'Ofrendas', 
      mobileLabel: 'Ofrendas',
      icon: HandHeart,
      accent: 'amber',
      activeGradient: 'from-amber-500 to-orange-500 text-white shadow-amber-500/30 ring-2 ring-amber-400/50',
      iconColor: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-100 dark:bg-amber-950/70',
      hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-800',
      mobileActiveBg: 'bg-amber-500 dark:bg-amber-500 text-white shadow-sm shadow-amber-500/30',
      mobileActiveText: 'font-bold text-amber-700 dark:text-amber-400',
      mobileTopBar: 'bg-amber-600 dark:bg-amber-400'
    },
    ...(!isCommitteeUser ? [
      { 
        id: 'projects', 
        label: 'Proyectos', 
        mobileLabel: 'Proyectos',
        icon: Target,
        accent: 'purple',
        activeGradient: 'from-purple-600 to-pink-600 text-white shadow-purple-500/30 ring-2 ring-purple-400/50',
        iconColor: 'text-purple-600 dark:text-purple-400',
        iconBg: 'bg-purple-100 dark:bg-purple-950/70',
        hoverBorder: 'hover:border-purple-300 dark:hover:border-purple-800'
      },
      { 
        id: 'reports', 
        label: 'Reportes', 
        mobileLabel: 'Reportes',
        icon: FileText,
        accent: 'cyan',
        activeGradient: 'from-cyan-600 to-blue-600 text-white shadow-cyan-500/30 ring-2 ring-cyan-400/50',
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        iconBg: 'bg-cyan-100 dark:bg-cyan-950/70',
        hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-800'
      },
      { 
        id: 'statistics', 
        label: 'Estadísticas', 
        mobileLabel: 'Estadíst.',
        icon: PieChart,
        accent: 'rose',
        activeGradient: 'from-rose-600 to-red-600 text-white shadow-rose-500/30 ring-2 ring-rose-400/50',
        iconColor: 'text-rose-600 dark:text-rose-400',
        iconBg: 'bg-rose-100 dark:bg-rose-950/70',
        hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-800'
      }
    ] : []),
    ...(!isCommitteeUser && userRole !== 'VISITA' ? [{ 
      id: 'settings', 
      label: 'Configuración', 
      mobileLabel: 'Ajustes',
      icon: Settings,
      accent: 'slate',
      activeGradient: 'from-slate-700 to-slate-900 text-white shadow-slate-700/30 ring-2 ring-slate-400/50',
      iconColor: 'text-slate-600 dark:text-slate-300',
      iconBg: 'bg-slate-200 dark:bg-slate-800',
      hoverBorder: 'hover:border-slate-300 dark:hover:border-slate-700'
    }] : [])
  ];

  const mobileHasMore = navItems.length > 6;
  const mobilePrimaryNavItems = mobileHasMore ? navItems.slice(0, 5) : navItems;
  const mobileOverflowNavItems = mobileHasMore ? navItems.slice(5) : [];
  const isMobileOverflowActive = mobileOverflowNavItems.some((item) => item.id === activeTab);

  return (
    <div className={`min-h-screen bg-gradient-to-b from-slate-100/80 via-slate-50 to-slate-100/70 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300 ${isLoginOpen ? 'overflow-hidden' : ''}`}>
      <Toaster 
        position="top-right"
        toastOptions={{
          className: 'dark:bg-slate-800 dark:text-white',
          style: {
            borderRadius: '16px',
            background: theme.includes('dark') ? '#1e293b' : '#ffffff',
            color: theme.includes('dark') ? '#f8fafc' : '#0f172a',
          },
        }}
      />
      
      {!isOnline && (
        <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-2xl max-w-md w-full border border-red-500/20">
            <div className="w-20 h-20 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-6">
              <WifiOff className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3">Sin Conexión</h2>
            <p className="text-slate-600 dark:text-slate-400 mb-8">
              Esta aplicación requiere conexión a internet permanente. No puedes realizar cambios mientras estés desconectado para evitar conflictos multidispositivo.
            </p>
            <div className="inline-flex items-center justify-center gap-3 px-6 py-3 bg-slate-100 dark:bg-slate-700/50 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
              </span>
              Esperando red...
            </div>
          </div>
        </div>
      )}

      {userRole === 'ADMIN' && (
        <TesoritoAI onAIAction={handleAIAction} />
      )}

      {!isLoginOpen && (
        <>
          {/* Navbar Superior */}
      <Navbar
        congregationName={congregationName}
        userRole={userRole}
        userName={userName}
        networkStatus={{ isOnline, isSyncing: false, pendingCount: 0 }}
        connectedUsers={connectedUsers}
        theme={theme}
        setTheme={setTheme}
        zoomLevel={zoomLevel}
        setZoomLevel={setZoomLevel}
        isMobile={isMobile}
        onLogout={() => {
          clearAuthSession();
          setUsers([]);
          setCommittees([]);
          setMovements([]);
          setTithes([]);
          setOfferings([]);
          setProjects([]);
          setVotes([]);
          loadLoginOptions();
          setIsLoginOpen(true);
        }}
        onOpenDiagnostics={() => {}}
        onOpenReset={() => setIsResetOpen(true)}
        onOpenCashCount={() => setIsCashCountOpen(true)}
      />

      {/* Menú de Navegación por Pestañas (Desktop / Tablet) */}
      <nav aria-label="Navegación principal" className="hidden sm:block bg-white/95 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 px-3 py-2.5 sticky top-[3.875rem] z-30 transition-colors shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 overflow-x-auto scrollbar-none py-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`group flex flex-row items-center justify-center gap-1.5 min-w-[100px] py-1.5 px-3 rounded-2xl transition-all duration-200 cursor-pointer ${
                  isActive
                    ? `bg-gradient-to-r ${item.activeGradient} shadow-md scale-105 font-black`
                    : `bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-slate-700 dark:text-slate-300 ${item.hoverBorder} hover:scale-105 hover:bg-white dark:hover:bg-slate-800/90 shadow-sm`
                }`}
              >
                <div className={`p-1.5 rounded-xl transition-transform group-hover:scale-110 ${isActive ? 'bg-white/20 text-white' : `${item.iconBg} ${item.iconColor}`}`}>
                  <Icon className={`w-4.5 h-4.5 ${isActive ? 'stroke-[2.5px]' : 'stroke-[2px]'}`} aria-hidden="true" />
                </div>
                <span className={`text-xs tracking-tight ${isActive ? 'font-black text-white' : 'font-bold text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Contenido Principal */}
      <main className="max-w-7xl mx-auto w-full px-2.5 py-3 sm:px-4 sm:py-6 flex-1">
        
        {/* MÓDULO SUPERADMIN: ADMINISTRACIÓN GLOBAL */}
        {activeTab === 'admin' && userRole === 'SUPERADMIN' && (
          <AdminView
            congregations={congregations}
            users={users}
            committees={committees}
            movements={movements}
            tithes={tithes}
            offerings={offerings}
            projects={projects}
            activeCongregationId={congregationId}
            onSelectCongregation={(id, name) => {
              setCongregationId(id);
              setCongregationName(name);
            }}
            onCreateCongregation={handleCreateCongregation}
            onUpdateCongregation={handleUpdateCongregationByAdmin}
            onDeleteCongregation={handleDeleteCongregation}
            onCreateUser={handleCreateUser}
            onUpdateUser={handleUpdateUser}
            onResetPin={handleResetPin}
            onDeleteUser={handleDeleteUser}
            isMobile={isMobile}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            committees={activeCommittees.filter(c => !c.isOfferingOnly)}
            allCommittees={activeCommittees}
            movements={yearScopedMovements}
            offerings={yearScopedOfferings}
            accountingYear={accountingYear}
            onAccountingYearChange={setAccountingYear}
            availableAccountingYears={availableAccountingYears}
            userRole={userRole}
            congregationName={congregationName}
            isMobile={isMobile}
            onSelectTab={setActiveTab}
            onAddMovement={handleAddMovement}
            onAddOffering={handleAddOffering}
          />
        )}

        {activeTab === 'committees' && (
          <CommitteesView
            committees={activeCommittees.filter(c => !c.isOfferingOnly)}
            movements={yearScopedMovements}
            accountingYear={accountingYear}
            onAccountingYearChange={setAccountingYear}
            availableAccountingYears={availableAccountingYears}
            userRole={userRole}
            congregationName={congregationName}
            isMobile={isMobile}
            onCreateCommittee={handleCreateCommittee}
            onUpdateCommittee={handleUpdateCommittee}
            onDeleteCommittee={handleDeleteCommittee}
            onAddMovement={handleAddMovement}
            onUpdateMovement={handleUpdateMovement}
            onAnnulMovement={handleAnnulMovement}
          />
        )}

        {activeTab === 'tithes' && (
          <TithesView
            tithes={activeTithes}
            userRole={userRole}
            isMobile={isMobile}
            congregationName={congregationName}
            pastorName={users.find(u => u.congregationId === congregationId && u.role === 'ADMIN')?.name || 'Pastor'}
            onSaveTithe={handleSaveTithe}
            onUpdateTithe={handleUpdateTithe}
            onDeleteTithe={handleDeleteTithe}
          />
        )}

        {activeTab === 'offerings' && (
          <OfferingsView
            offerings={activeOfferings}
            committees={activeCommittees} // Aquí sí van todos, incluyendo Junta Local
            accountingYear={accountingYear}
            onAccountingYearChange={setAccountingYear}
            availableAccountingYears={availableAccountingYears}
            userRole={userRole}
            congregationName={congregationName}
            isMobile={isMobile}
            onAddOffering={handleAddOffering}
            onUpdateOffering={handleUpdateOffering}
            onDeleteOffering={handleDeleteOffering}
            onCreateCommittee={handleCreateCommittee}
            onUpdateCommittee={handleUpdateCommittee}
            onDeleteCommittee={handleDeleteCommittee}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsView
            projects={activeProjects}
            votes={activeVotes}
            userRole={userRole}
            isMobile={isMobile}
            onCreateProject={handleCreateProject}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
            onAddVote={handleAddVote}
            onUpdateVote={handleUpdateVote}
            onDeleteVote={handleDeleteVote}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            movements={activeMovements}
            committees={activeCommittees}
            tithes={activeTithes}
            offerings={activeOfferings}
            congregationName={congregationName}
            userRole={userRole}
            isMobile={isMobile}
          />
        )}

        {activeTab === 'statistics' && (
          <StatisticsView
            movements={activeMovements}
            committees={activeCommittees}
            tithes={activeTithes}
            offerings={activeOfferings}
            userRole={userRole}
            isMobile={isMobile}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            congregationId={congregationId}
            congregationName={congregationName}
            congregationCity={congregations.find(c => c.id === congregationId)?.city}
            users={users}
            committees={committees}
            userRole={userRole}
            currentUser={users.find(u => u.congregationId === congregationId && u.role === userRole)}
            isMobile={isMobile}
            onUpdateCongregation={handleUpdateCongregationSettings}
            onUpdateUsers={handleUpdateUsersSettings}
            onCreateUser={handleCreateUser}
            onDeleteUser={handleDeleteUser}
            onResetPin={handleResetPin}
            onChangeOwnPin={handleChangeOwnPin}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] sm:py-4 px-4 text-center text-xs text-slate-500">
        <p className="font-semibold">Deborita Gestión Local - Sistema de Administración Financiera Congregacional</p>
        <p className="text-[0.6875rem] text-slate-400 mt-0.5">Soporte Offline-First con sincronización en la nube e IndexedDB local</p>
      </footer>

      {/* Menú desplegable "Más" para móvil */}
      {isMobileMoreOpen && mobileHasMore && (
        <>
          <div
            className="fixed inset-0 z-30 bg-slate-900/25 backdrop-blur-[1px] sm:hidden"
            onClick={() => setIsMobileMoreOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-more-nav"
            className="fixed bottom-[calc(60px+env(safe-area-inset-bottom,0px)+8px)] inset-x-3 z-50 sm:hidden bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1 animate-fade-in"
          >
            <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[0.625rem] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Más módulos
              </span>
            </div>
            {mobileOverflowNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMoreOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-blue-700 dark:bg-blue-500 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon
                        className="w-4 h-4"
                        strokeWidth={isActive ? 2.2 : 1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="text-xs truncate">{item.label}</span>
                  </span>
                  {isActive && <Check className="w-4 h-4 text-blue-800 dark:text-blue-400 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Barra Inferior Fija Estilo App (Solo Móvil) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.12)]"
      >
        <div className="flex items-stretch justify-around px-1 pb-[max(0.25rem,env(safe-area-inset-bottom,0px))]">
          {mobilePrimaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMoreOpen(false);
                }}
                className="flex-1 min-w-0 min-h-[54px] pt-2 pb-1 px-1 flex flex-col items-center justify-center relative cursor-pointer transition-colors"
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full ${item.mobileTopBar || 'bg-blue-800 dark:bg-blue-400'}`}
                  />
                )}
                <span
                  className={`w-9 h-7 rounded-xl flex items-center justify-center transition-all ${
                    isActive
                      ? (item.mobileActiveBg || 'bg-blue-700 dark:bg-blue-500 text-white shadow-sm shadow-blue-600/30')
                      : 'bg-transparent text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Icon
                    className="w-4.5 h-4.5"
                    strokeWidth={isActive ? 2.2 : 1.75}
                    aria-hidden="true"
                  />
                </span>
                <span
                  className={`text-[0.65625rem] leading-tight mt-0.5 truncate max-w-full ${
                    isActive
                      ? (item.mobileActiveText || 'font-bold text-blue-800 dark:text-blue-400')
                      : 'font-medium text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.mobileLabel || item.label}
                </span>
              </button>
            );
          })}

          {mobileHasMore && (
            <button
              type="button"
              aria-expanded={isMobileMoreOpen}
              aria-controls="mobile-more-nav"
              onClick={() => setIsMobileMoreOpen((prev) => !prev)}
              className="flex-1 min-w-0 min-h-[54px] pt-2 pb-1 px-1 flex flex-col items-center justify-center relative cursor-pointer transition-colors"
            >
              {(isMobileOverflowActive || isMobileMoreOpen) && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full bg-blue-800 dark:bg-blue-400"
                />
              )}
              <span
                className={`w-9 h-7 rounded-xl flex items-center justify-center transition-all ${
                  isMobileOverflowActive || isMobileMoreOpen
                    ? 'bg-blue-700 dark:bg-blue-500 text-white shadow-sm shadow-blue-600/30'
                    : 'bg-transparent text-slate-600 dark:text-slate-400'
                }`}
              >
                <Menu
                  className="w-4.5 h-4.5"
                  strokeWidth={isMobileOverflowActive || isMobileMoreOpen ? 2.2 : 1.75}
                  aria-hidden="true"
                />
              </span>
              <span
                className={`text-[0.65625rem] leading-tight mt-0.5 truncate max-w-full ${
                  isMobileOverflowActive || isMobileMoreOpen
                    ? 'font-bold text-blue-800 dark:text-blue-400'
                    : 'font-medium text-slate-600 dark:text-slate-400'
                }`}
              >
                Más
              </span>
            </button>
          )}
        </div>
      </nav>
        </>
      )}

      {/* Modales Auxiliares */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        currentCongregation={congregationName}
        currentRole={userRole}
        congregations={congregations.length > 0 ? congregations : loginCongregations}
        users={users.length > 0 ? users : loginCommitteeUsers.map(u => ({ ...u, role: 'COMITE' }))}
        committees={committees}
        onLogin={async ({ congregation, congregationId: cId, username, role, committeeId }) => {
          setCongregationName(congregation);
          setCongregationId(cId);
          setUserName(username);
          setUserRole(role);
          setUserCommitteeId(committeeId || null);
          
          if (role === 'SUPERADMIN') {
            setActiveTab('admin');
          } else if (activeTab === 'admin' || (role === 'COMITE' && !['dashboard', 'committees', 'offerings'].includes(activeTab))) {
            setActiveTab('dashboard');
          }

          if (role === 'VISITA' && activeTab === 'tithes') {
            setActiveTab('dashboard');
          }

          await loadAllData();
        }}
      />

      <ResetModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        congregationId={congregationId}
        congregationName={congregationName}
        users={users}
        onResetComplete={loadAllData}
      />

      <CashCountModal
        isOpen={isCashCountOpen}
        onClose={() => setIsCashCountOpen(false)}
      />

    </div>
  );
}
