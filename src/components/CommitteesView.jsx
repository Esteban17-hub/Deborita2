import React, { useState, useEffect } from 'react';
import { Plus, ArrowRightLeft, Ban, CheckCircle, ShieldAlert, Pencil, Trash2, ArrowLeft, Search, Filter, X, Calendar, Layers, Palette, Check, Share2, Printer, FileSpreadsheet, Copy } from 'lucide-react';
import { formatCurrency, formatDate, compareDatesAsc, getTodayDateString } from '../utils/formatters';
import { exportToExcel, printFilteredCommitteeReport, shareCommitteeReportWhatsApp, copyCommitteeSummaryText } from '../utils/exportHelpers';
import MoneyInput from './MoneyInput';

// Tema cromático índigo ejecutivo unificado para Comités (siguiendo la distribución limpia de Ofrendas)
export const UNIFIED_COMMITTEE_THEME = {
  id: 'indigo',
  name: 'Índigo Ejecutivo',
  dot: 'bg-indigo-600',
  bg: 'from-indigo-600 to-violet-600',
  topBar: 'bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600',
  cardBorder: 'border-indigo-200/90 dark:border-indigo-900/60',
  cardHoverBorder: 'hover:border-indigo-500 dark:hover:border-indigo-400',
  cardBg: 'bg-gradient-to-b from-indigo-50/45 via-white to-white dark:from-slate-900 dark:to-indigo-950/30',
  cardHoverBg: 'hover:bg-indigo-50/90 dark:hover:bg-indigo-950/70',
  cardHoverRing: 'hover:ring-4 hover:ring-indigo-400/30 dark:hover:ring-indigo-500/30',
  cardHoverShadow: 'hover:shadow-2xl hover:shadow-indigo-500/20',
  shadow: 'shadow-indigo-500/20',
  badge: 'text-indigo-950 dark:text-indigo-200 bg-indigo-100/90 dark:bg-indigo-900/60 border-indigo-300 dark:border-indigo-700',
  badgeHover: 'group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600',
  balanceColor: 'text-indigo-950 dark:text-indigo-100',
  arrowHoverBg: 'group-hover:bg-indigo-600',
  btnGradient: 'from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-500/25',
  detailHeader: 'bg-gradient-to-r from-indigo-50/85 via-violet-50/50 to-indigo-50/80 dark:from-slate-800/90 dark:to-indigo-950/50 border-indigo-200 dark:border-indigo-800'
};
export const UNIFIED_GREEN_THEME = UNIFIED_COMMITTEE_THEME;
export const UNIFIED_BLUE_THEME = UNIFIED_COMMITTEE_THEME;

// Paleta cromática definida y vibrante para los comités
export const COMMITTEE_COLOR_THEMES = {
  emerald: {
    id: 'emerald',
    name: 'Verde Esmeralda (Misiones)',
    dot: 'bg-emerald-500',
    bg: 'from-emerald-600 to-teal-600',
    topBar: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600',
    cardBorder: 'border-emerald-200 dark:border-emerald-800/80',
    cardHoverBorder: 'hover:border-emerald-500 dark:hover:border-emerald-400',
    cardBg: 'bg-emerald-50/75 dark:bg-emerald-950/30',
    cardHoverBg: 'hover:bg-emerald-100 dark:hover:bg-emerald-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-emerald-400/40 dark:hover:ring-emerald-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-emerald-500/30',
    shadow: 'shadow-emerald-500/15',
    badge: 'text-emerald-900 dark:text-emerald-200 bg-emerald-100/90 dark:bg-emerald-900/60 border-emerald-300 dark:border-emerald-700',
    badgeHover: 'group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600',
    balanceColor: 'text-emerald-950 dark:text-emerald-100',
    arrowHoverBg: 'group-hover:bg-emerald-600',
    btnGradient: 'from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-500/25',
    detailHeader: 'bg-emerald-50/80 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800'
  },
  blue: {
    id: 'blue',
    name: 'Azul Rey (Jóvenes)',
    dot: 'bg-blue-500',
    bg: 'from-blue-600 to-indigo-600',
    topBar: 'bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600',
    cardBorder: 'border-blue-200 dark:border-blue-800/80',
    cardHoverBorder: 'hover:border-blue-500 dark:hover:border-blue-400',
    cardBg: 'bg-blue-50/75 dark:bg-blue-950/30',
    cardHoverBg: 'hover:bg-blue-100 dark:hover:bg-blue-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-blue-400/40 dark:hover:ring-blue-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-blue-500/30',
    shadow: 'shadow-blue-500/15',
    badge: 'text-blue-900 dark:text-blue-200 bg-blue-100/90 dark:bg-blue-900/60 border-blue-300 dark:border-blue-700',
    badgeHover: 'group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600',
    balanceColor: 'text-blue-950 dark:text-blue-100',
    arrowHoverBg: 'group-hover:bg-blue-600',
    btnGradient: 'from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/25',
    detailHeader: 'bg-blue-50/80 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800'
  },
  purple: {
    id: 'purple',
    name: 'Púrpura (Alabanza)',
    dot: 'bg-purple-500',
    bg: 'from-purple-600 to-pink-600',
    topBar: 'bg-gradient-to-r from-purple-500 via-pink-500 to-purple-600',
    cardBorder: 'border-purple-200 dark:border-purple-800/80',
    cardHoverBorder: 'hover:border-purple-500 dark:hover:border-purple-400',
    cardBg: 'bg-purple-50/75 dark:bg-purple-950/30',
    cardHoverBg: 'hover:bg-purple-100 dark:hover:bg-purple-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-purple-400/40 dark:hover:ring-purple-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-purple-500/30',
    shadow: 'shadow-purple-500/15',
    badge: 'text-purple-900 dark:text-purple-200 bg-purple-100/90 dark:bg-purple-900/60 border-purple-300 dark:border-purple-700',
    badgeHover: 'group-hover:bg-purple-600 group-hover:text-white group-hover:border-purple-600',
    balanceColor: 'text-purple-950 dark:text-purple-100',
    arrowHoverBg: 'group-hover:bg-purple-600',
    btnGradient: 'from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-500/25',
    detailHeader: 'bg-purple-50/80 dark:bg-purple-950/50 border-purple-300 dark:border-purple-800'
  },
  amber: {
    id: 'amber',
    name: 'Ámbar (Escuela Dominical)',
    dot: 'bg-amber-500',
    bg: 'from-amber-500 to-orange-600',
    topBar: 'bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500',
    cardBorder: 'border-amber-200 dark:border-amber-800/80',
    cardHoverBorder: 'hover:border-amber-500 dark:hover:border-amber-400',
    cardBg: 'bg-amber-50/75 dark:bg-amber-950/30',
    cardHoverBg: 'hover:bg-amber-100 dark:hover:bg-amber-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-amber-400/40 dark:hover:ring-amber-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-amber-500/30',
    shadow: 'shadow-amber-500/15',
    badge: 'text-amber-900 dark:text-amber-200 bg-amber-100/90 dark:bg-amber-900/60 border-amber-300 dark:border-amber-700',
    badgeHover: 'group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600',
    balanceColor: 'text-amber-950 dark:text-amber-100',
    arrowHoverBg: 'group-hover:bg-amber-600',
    btnGradient: 'from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-amber-500/25',
    detailHeader: 'bg-amber-50/80 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800'
  },
  rose: {
    id: 'rose',
    name: 'Rosa (Damas Dorcas)',
    dot: 'bg-rose-500',
    bg: 'from-rose-600 to-red-600',
    topBar: 'bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600',
    cardBorder: 'border-rose-200 dark:border-rose-800/80',
    cardHoverBorder: 'hover:border-rose-500 dark:hover:border-rose-400',
    cardBg: 'bg-rose-50/75 dark:bg-rose-950/30',
    cardHoverBg: 'hover:bg-rose-100 dark:hover:bg-rose-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-rose-400/40 dark:hover:ring-rose-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-rose-500/30',
    shadow: 'shadow-rose-500/15',
    badge: 'text-rose-900 dark:text-rose-200 bg-rose-100/90 dark:bg-rose-900/60 border-rose-300 dark:border-rose-700',
    badgeHover: 'group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-600',
    balanceColor: 'text-rose-950 dark:text-rose-100',
    arrowHoverBg: 'group-hover:bg-rose-600',
    btnGradient: 'from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-500/25',
    detailHeader: 'bg-rose-50/80 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800'
  },
  cyan: {
    id: 'cyan',
    name: 'Cian (Caballeros)',
    dot: 'bg-cyan-500',
    bg: 'from-cyan-600 to-blue-600',
    topBar: 'bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-500',
    cardBorder: 'border-cyan-200 dark:border-cyan-800/80',
    cardHoverBorder: 'hover:border-cyan-500 dark:hover:border-cyan-400',
    cardBg: 'bg-cyan-50/75 dark:bg-cyan-950/30',
    cardHoverBg: 'hover:bg-cyan-100 dark:hover:bg-cyan-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-cyan-400/40 dark:hover:ring-cyan-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-cyan-500/30',
    shadow: 'shadow-cyan-500/15',
    badge: 'text-cyan-900 dark:text-cyan-200 bg-cyan-100/90 dark:bg-cyan-900/60 border-cyan-300 dark:border-cyan-700',
    badgeHover: 'group-hover:bg-cyan-600 group-hover:text-white group-hover:border-cyan-600',
    balanceColor: 'text-cyan-950 dark:text-cyan-100',
    arrowHoverBg: 'group-hover:bg-cyan-600',
    btnGradient: 'from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-cyan-500/25',
    detailHeader: 'bg-cyan-50/80 dark:bg-cyan-950/50 border-cyan-300 dark:border-cyan-800'
  },
  indigo: {
    id: 'indigo',
    name: 'Índigo (Junta Local / Directiva)',
    dot: 'bg-indigo-500',
    bg: 'from-indigo-600 to-purple-700',
    topBar: 'bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600',
    cardBorder: 'border-indigo-200 dark:border-indigo-800/80',
    cardHoverBorder: 'hover:border-indigo-500 dark:hover:border-indigo-400',
    cardBg: 'bg-indigo-50/75 dark:bg-indigo-950/30',
    cardHoverBg: 'hover:bg-indigo-100 dark:hover:bg-indigo-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-indigo-400/40 dark:hover:ring-indigo-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-indigo-500/30',
    shadow: 'shadow-indigo-500/15',
    badge: 'text-indigo-900 dark:text-indigo-200 bg-indigo-100/90 dark:bg-indigo-900/60 border-indigo-300 dark:border-indigo-700',
    badgeHover: 'group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600',
    balanceColor: 'text-indigo-950 dark:text-indigo-100',
    arrowHoverBg: 'group-hover:bg-indigo-600',
    btnGradient: 'from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-indigo-500/25',
    detailHeader: 'bg-indigo-50/80 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-800'
  },
  teal: {
    id: 'teal',
    name: 'Teal (Pro-Templo / Obras)',
    dot: 'bg-teal-500',
    bg: 'from-teal-600 to-emerald-600',
    topBar: 'bg-gradient-to-r from-teal-400 via-emerald-500 to-teal-600',
    cardBorder: 'border-teal-200 dark:border-teal-800/80',
    cardHoverBorder: 'hover:border-teal-500 dark:hover:border-teal-400',
    cardBg: 'bg-teal-50/75 dark:bg-teal-950/30',
    cardHoverBg: 'hover:bg-teal-100 dark:hover:bg-teal-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-teal-400/40 dark:hover:ring-teal-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-teal-500/30',
    shadow: 'shadow-teal-500/15',
    badge: 'text-teal-900 dark:text-teal-200 bg-teal-100/90 dark:bg-teal-900/60 border-teal-300 dark:border-teal-700',
    badgeHover: 'group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600',
    balanceColor: 'text-teal-950 dark:text-teal-100',
    arrowHoverBg: 'group-hover:bg-teal-600',
    btnGradient: 'from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white shadow-teal-500/25',
    detailHeader: 'bg-teal-50/80 dark:bg-teal-950/50 border-teal-300 dark:border-teal-800'
  },
  orange: {
    id: 'orange',
    name: 'Naranja (Acción Social)',
    dot: 'bg-orange-500',
    bg: 'from-orange-500 to-red-600',
    topBar: 'bg-gradient-to-r from-orange-400 via-amber-500 to-orange-600',
    cardBorder: 'border-orange-200 dark:border-orange-800/80',
    cardHoverBorder: 'hover:border-orange-500 dark:hover:border-orange-400',
    cardBg: 'bg-orange-50/75 dark:bg-orange-950/30',
    cardHoverBg: 'hover:bg-orange-100 dark:hover:bg-orange-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-orange-400/40 dark:hover:ring-orange-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-orange-500/30',
    shadow: 'shadow-orange-500/15',
    badge: 'text-orange-900 dark:text-orange-200 bg-orange-100/90 dark:bg-orange-900/60 border-orange-300 dark:border-orange-700',
    badgeHover: 'group-hover:bg-orange-600 group-hover:text-white group-hover:border-orange-600',
    balanceColor: 'text-orange-950 dark:text-orange-100',
    arrowHoverBg: 'group-hover:bg-orange-600',
    btnGradient: 'from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white shadow-orange-500/25',
    detailHeader: 'bg-orange-50/80 dark:bg-orange-950/50 border-orange-300 dark:border-orange-800'
  },
  fuchsia: {
    id: 'fuchsia',
    name: 'Fucsia (Intercesión / Oración)',
    dot: 'bg-fuchsia-500',
    bg: 'from-fuchsia-600 to-pink-600',
    topBar: 'bg-gradient-to-r from-fuchsia-500 via-pink-500 to-fuchsia-600',
    cardBorder: 'border-fuchsia-200 dark:border-fuchsia-800/80',
    cardHoverBorder: 'hover:border-fuchsia-500 dark:hover:border-fuchsia-400',
    cardBg: 'bg-fuchsia-50/75 dark:bg-fuchsia-950/30',
    cardHoverBg: 'hover:bg-fuchsia-100 dark:hover:bg-fuchsia-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-fuchsia-400/40 dark:hover:ring-fuchsia-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-fuchsia-500/30',
    shadow: 'shadow-fuchsia-500/15',
    badge: 'text-fuchsia-900 dark:text-fuchsia-200 bg-fuchsia-100/90 dark:bg-fuchsia-900/60 border-fuchsia-300 dark:border-fuchsia-700',
    badgeHover: 'group-hover:bg-fuchsia-600 group-hover:text-white group-hover:border-fuchsia-600',
    balanceColor: 'text-fuchsia-950 dark:text-fuchsia-100',
    arrowHoverBg: 'group-hover:bg-fuchsia-600',
    btnGradient: 'from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white shadow-fuchsia-500/25',
    detailHeader: 'bg-fuchsia-50/80 dark:bg-fuchsia-950/50 border-fuchsia-300 dark:border-fuchsia-800'
  },
  lime: {
    id: 'lime',
    name: 'Lima (Medios / Audio)',
    dot: 'bg-lime-500',
    bg: 'from-lime-600 to-emerald-600',
    topBar: 'bg-gradient-to-r from-lime-400 via-emerald-500 to-lime-600',
    cardBorder: 'border-lime-200 dark:border-lime-800/80',
    cardHoverBorder: 'hover:border-lime-500 dark:hover:border-lime-400',
    cardBg: 'bg-lime-50/75 dark:bg-lime-950/30',
    cardHoverBg: 'hover:bg-lime-100 dark:hover:bg-lime-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-lime-400/40 dark:hover:ring-lime-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-lime-500/30',
    shadow: 'shadow-lime-500/15',
    badge: 'text-lime-900 dark:text-lime-200 bg-lime-100/90 dark:bg-lime-900/60 border-lime-300 dark:border-lime-700',
    badgeHover: 'group-hover:bg-lime-600 group-hover:text-white group-hover:border-lime-600',
    balanceColor: 'text-lime-950 dark:text-lime-100',
    arrowHoverBg: 'group-hover:bg-lime-600',
    btnGradient: 'from-lime-600 to-emerald-600 hover:from-lime-500 hover:to-emerald-500 text-white shadow-lime-500/25',
    detailHeader: 'bg-lime-50/80 dark:bg-lime-950/50 border-lime-300 dark:border-lime-800'
  },
  violet: {
    id: 'violet',
    name: 'Violeta (Grupos / Células)',
    dot: 'bg-violet-500',
    bg: 'from-violet-600 to-purple-600',
    topBar: 'bg-gradient-to-r from-violet-500 via-purple-500 to-violet-600',
    cardBorder: 'border-violet-200 dark:border-violet-800/80',
    cardHoverBorder: 'hover:border-violet-500 dark:hover:border-violet-400',
    cardBg: 'bg-violet-50/75 dark:bg-violet-950/30',
    cardHoverBg: 'hover:bg-violet-100 dark:hover:bg-violet-950/70',
    cardHoverRing: 'hover:ring-4 hover:ring-violet-400/40 dark:hover:ring-violet-500/40',
    cardHoverShadow: 'hover:shadow-2xl hover:shadow-violet-500/30',
    shadow: 'shadow-violet-500/15',
    badge: 'text-violet-900 dark:text-violet-200 bg-violet-100/90 dark:bg-violet-900/60 border-violet-300 dark:border-violet-700',
    badgeHover: 'group-hover:bg-violet-600 group-hover:text-white group-hover:border-violet-600',
    balanceColor: 'text-violet-950 dark:text-violet-100',
    arrowHoverBg: 'group-hover:bg-violet-600',
    btnGradient: 'from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-violet-500/25',
    detailHeader: 'bg-violet-50/80 dark:bg-violet-950/50 border-violet-300 dark:border-violet-800'
  }
};

export const THEME_KEYS = Object.keys(COMMITTEE_COLOR_THEMES);

/**
 * Retorna siempre el tema azul unificado para todos los comités
 */
export function getCommitteeDefaultThemeKey() {
  return 'indigo';
}

export default function CommitteesView({
  committees = [],
  movements = [],
  accountingYear = String(new Date().getFullYear()),
  onAccountingYearChange,
  availableAccountingYears = [],
  userRole = 'ADMIN',
  congregationName = 'Gestión Local',
  isMobile = false,
  onCreateCommittee,
  onUpdateCommittee,
  onDeleteCommittee,
  onAddMovement,
  onUpdateMovement,
  onAnnulMovement
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list' o 'detail'
  const [selectedCommitteeId, setSelectedCommitteeId] = useState(null);

  // Mapa de colores personalizados por comité guardados en localStorage
  const [committeeColors, setCommitteeColors] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('deborita_committee_colors') || '{}');
    } catch {
      return {};
    }
  });

  // Modal Gestión / Edición de Comités
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [editingCommittee, setEditingCommittee] = useState(null); // null = creando, objeto = editando

  // Form Comité (Crear / Editar)
  const [formName, setFormName] = useState('');
  const [formTreasurer, setFormTreasurer] = useState('');
  const [formColor, setFormColor] = useState('indigo');

  // Modal Movimiento (Crear / Editar)
  const [isNewMovementOpen, setIsNewMovementOpen] = useState(false);
  const [editingMovementId, setEditingMovementId] = useState(null);
  const [annulModalState, setAnnulModalState] = useState({ isOpen: false, movementId: null, reason: '' });

  // Filtros para la tabla de transacciones de comités
  const [movSearchQuery, setMovSearchQuery] = useState('');
  const [movSelectedMonth, setMovSelectedMonth] = useState('ALL');
  const [movSelectedType, setMovSelectedType] = useState('ALL');
  const [movSelectedStatus, setMovSelectedStatus] = useState('ALL');

  // Formulario Movimiento
  const [movementType, setMovementType] = useState('INGRESO');
  const [movementAmount, setMovementAmount] = useState(0);
  const [movementDescription, setMovementDescription] = useState('');
  const [movementDate, setMovementDate] = useState(() => getTodayDateString());

  const isReadOnly = userRole === 'VISITA';
  const canManageCommittees = userRole === 'ADMIN' || userRole === 'SUPERADMIN' || userRole === 'TESORERO';
  const activeCommittee = committees.find(c => c.id === selectedCommitteeId);
  const committeeMovements = selectedCommitteeId ? movements.filter(m => m.committeeId === selectedCommitteeId) : [];

  // Obtener tema visual para un comité (tema índigo ejecutivo unificado institucional)
  const getCommitteeTheme = () => {
    return UNIFIED_COMMITTEE_THEME;
  };

  // Abrir modal para crear nuevo comité
  const handleOpenCreateCommittee = () => {
    setEditingCommittee(null);
    setFormName('');
    setFormTreasurer('');
    setFormColor('indigo');
    setIsManageModalOpen(true);
  };

  // Abrir modal para editar comité existente
  const handleOpenEditCommittee = (comm, e) => {
    if (e) e.stopPropagation();
    setEditingCommittee(comm);
    setFormName(comm.name || '');
    setFormTreasurer(comm.treasurer || '');
    setFormColor('indigo');
    setIsManageModalOpen(true);
  };

  // Guardar comité (Crear o Editar)
  const handleSaveCommittee = (e) => {
    e.preventDefault();
    if (!formName.trim()) return;

    if (editingCommittee) {
      // Guardar color en mapa local
      const updatedColors = { ...committeeColors, [editingCommittee.id]: formColor };
      setCommitteeColors(updatedColors);
      localStorage.setItem('deborita_committee_colors', JSON.stringify(updatedColors));

      if (onUpdateCommittee) {
        onUpdateCommittee(editingCommittee.id, {
          name: formName.trim(),
          treasurer: formTreasurer.trim(),
          color: formColor
        });
      }
    } else {
      const tempId = `temp-${Date.now()}`;
      const updatedColors = { ...committeeColors, [tempId]: formColor };
      setCommitteeColors(updatedColors);
      localStorage.setItem('deborita_committee_colors', JSON.stringify(updatedColors));

      if (onCreateCommittee) {
        onCreateCommittee({
          name: formName.trim(),
          treasurer: formTreasurer.trim(),
          color: formColor
        });
      }
    }

    setIsManageModalOpen(false);
  };

  // Eliminar comité
  const handleDeleteCommitteeAction = (comm, e) => {
    if (e) e.stopPropagation();
    if (window.confirm(`¿Estás seguro de eliminar el comité "${comm.name}"? Esta acción es irreversible.`)) {
      if (onDeleteCommittee) {
        onDeleteCommittee(comm.id);
      }
      if (selectedCommitteeId === comm.id) {
        setViewMode('list');
        setSelectedCommitteeId(null);
      }
    }
  };

  const handleSelectCommittee = (committeeId) => {
    setSelectedCommitteeId(committeeId);
    setViewMode('detail');
    setMovSearchQuery('');
    setMovSelectedMonth('ALL');
    setMovSelectedType('ALL');
    setMovSelectedStatus('ALL');
  };

  // Movimientos
  const handleOpenCreateMovement = () => {
    setEditingMovementId(null);
    setMovementType('INGRESO');
    setMovementAmount(0);
    setMovementDescription('');
    setMovementDate(getTodayDateString());
    setIsNewMovementOpen(true);
  };

  const handleOpenEditMovement = (mov) => {
    setEditingMovementId(mov.id);
    setMovementType(mov.type || 'INGRESO');
    setMovementAmount(mov.amount || 0);
    setMovementDescription(mov.description || '');
    setMovementDate(mov.date || getTodayDateString());
    setIsNewMovementOpen(true);
  };

  const handleSubmitMovement = (e) => {
    e.preventDefault();
    if (!movementAmount || movementAmount <= 0) return;

    if (editingMovementId) {
      if (onUpdateMovement) {
        onUpdateMovement({
          id: editingMovementId,
          committeeId: selectedCommitteeId,
          type: movementType,
          amount: movementAmount,
          description: movementDescription,
          date: movementDate
        });
      }
    } else {
      if (onAddMovement) {
        onAddMovement({
          committeeId: selectedCommitteeId,
          type: movementType,
          amount: movementAmount,
          description: movementDescription,
          date: movementDate
        });
      }
    }

    setEditingMovementId(null);
    setMovementAmount(0);
    setMovementDescription('');
    setIsNewMovementOpen(false);
  };

  const handleConfirmAnnul = () => {
    if (!annulModalState.reason) return;
    if (onAnnulMovement) {
      onAnnulMovement(annulModalState.movementId, annulModalState.reason);
    }
    setAnnulModalState({ isOpen: false, movementId: null, reason: '' });
  };

  const sortedCommittees = [...committees].sort((a, b) => (b.balance || 0) - (a.balance || 0));
  const activeIndex = sortedCommittees.findIndex(c => c.id === selectedCommitteeId);
  const activeTheme = activeCommittee ? getCommitteeTheme(activeCommittee, activeIndex >= 0 ? activeIndex : 0) : COMMITTEE_COLOR_THEMES.blue;

  return (
    <div className="space-y-3.5 sm:space-y-6">

      {/* VISTA 1: LISTADO DE COMITÉS */}
      {viewMode === 'list' && (
        <div className="space-y-3.5 sm:space-y-6">
          
          {/* Header Banner (Índigo Ejecutivo, estructura espejo de Ofrendas) */}
          <div 
            className="flex flex-wrap items-center justify-between gap-3 sm:gap-6 p-4 sm:p-8 rounded-2xl sm:rounded-3xl text-white shadow-xl sm:shadow-2xl relative overflow-hidden"
            style={{ backgroundImage: 'linear-gradient(135deg, #3730a3 0%, #4f46e5 55%, #6366f1 100%)', boxShadow: '0 20px 40px -15px rgba(79, 70, 229, 0.35)' }}
          >
            <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-2 flex-wrap mb-1 sm:mb-2">
                <span className="text-[0.625rem] sm:text-[0.6875rem] font-extrabold uppercase tracking-widest text-indigo-100 bg-white/15 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full inline-block backdrop-blur-sm">
                  Fondos Internos · Año {accountingYear}
                </span>
              </div>
              <h2 className="text-xl sm:text-3xl font-black text-white mb-0.5 sm:mb-1 tracking-tight">Comités</h2>
              <p className="text-[0.6875rem] sm:text-sm text-indigo-100 font-medium opacity-90">Cuentas anuales independientes (inician en $0 cada año)</p>
            </div>

            <div className="flex items-center gap-2 relative z-10 flex-wrap">
              {onAccountingYearChange && availableAccountingYears.length > 0 && (
                <select
                  value={accountingYear}
                  onChange={(e) => onAccountingYearChange(e.target.value)}
                  aria-label="Año Contable de Comités"
                  className="px-3 py-2 sm:px-4 sm:py-3 rounded-xl sm:rounded-2xl bg-white/20 hover:bg-white/30 text-white font-black text-xs border border-white/30 backdrop-blur-sm shadow-sm outline-none cursor-pointer"
                >
                  {availableAccountingYears.map(y => (
                    <option key={y} value={y} className="text-slate-900 font-bold">Año {y}</option>
                  ))}
                </select>
              )}

              {!isReadOnly && canManageCommittees && (
                <button
                  onClick={handleOpenCreateCommittee}
                  className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl bg-white text-indigo-800 hover:bg-indigo-50 font-black text-xs shadow-md transition-all active:scale-95"
                >
                  <Plus className="w-4 h-4 text-indigo-600" />
                  <span>Crear Comité</span>
                </button>
              )}
            </div>
          </div>

          {/* Grid de Tarjetas de Comités (Compacto 2 columnas en móvil) */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {sortedCommittees.map((c, index) => {
              const commBalance = c.balance || 0;
              const themeStyle = getCommitteeTheme(c, index);

              return (
                <div
                  key={c.id}
                  onClick={() => handleSelectCommittee(c.id)}
                  className={`group relative overflow-hidden rounded-xl sm:rounded-2xl p-2.5 sm:p-4 transition-all duration-200 ease-out cursor-pointer flex flex-col gap-1.5 sm:gap-2.5 border sm:border-2 ${themeStyle.cardBorder} ${themeStyle.cardBg} ${themeStyle.cardHoverBg} ${themeStyle.cardHoverBorder} ${themeStyle.cardHoverRing} ${themeStyle.cardHoverShadow} hover:-translate-y-1 active:scale-[0.98] shadow-xs sm:shadow-md`}
                >
                  {/* Barra superior decorativa del color temático */}
                  <div className={`absolute top-0 left-0 right-0 h-1 sm:h-1.5 ${themeStyle.topBar} transition-all duration-200 group-hover:h-2`} />

                  <div className="flex items-center justify-between gap-1.5 relative z-10 pt-0.5">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                      <div className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-gradient-to-br ${themeStyle.bg} text-white flex items-center justify-center shadow-xs ${themeStyle.shadow} font-black text-xs sm:text-sm shrink-0`}>
                        <span>{c.name.charAt(0)}</span>
                      </div>
                      <h3 className="font-black text-xs sm:text-base text-slate-900 dark:text-white leading-tight truncate group-hover:text-slate-950 dark:group-hover:text-white transition-colors">
                        {c.name}
                      </h3>
                    </div>

                    {!isReadOnly && canManageCommittees && (
                      <button
                        onClick={(e) => handleOpenEditCommittee(c, e)}
                        className="p-1 sm:p-1.5 rounded-lg bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 shadow-xs transition-all cursor-pointer shrink-0"
                        title="Editar nombre, tesorero y color del comité"
                      >
                        <Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-indigo-600 dark:text-indigo-400" />
                      </button>
                    )}
                  </div>
                  
                  <div className="relative z-10">
                    <span className="text-[0.5625rem] sm:text-[0.625rem] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                      Saldo Disponible
                    </span>
                    <span className={`text-base sm:text-2xl font-black tracking-tight truncate block ${
                      commBalance < 0 ? 'text-rose-600 dark:text-rose-400' : themeStyle.balanceColor || 'text-slate-900 dark:text-white'
                    }`}>
                      {formatCurrency(commBalance)}
                    </span>
                  </div>

                  <div className="pt-1.5 sm:pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex justify-between items-center gap-1 mt-auto relative z-10">
                    <p className="text-[0.625rem] sm:text-[0.6875rem] text-slate-600 dark:text-slate-400 font-medium truncate">
                      <span className="hidden sm:inline">Tesorero: </span>
                      <span className="text-slate-900 dark:text-slate-200 font-bold">{c.treasurer || 'Sin asignar'}</span>
                    </p>
                    <span className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 ${themeStyle.arrowHoverBg} group-hover:text-white group-hover:border-transparent transition-all duration-200 font-bold text-[0.625rem] shrink-0`}>
                      →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VISTA 2: DETALLE DEL COMITÉ SELECCIONADO */}
      {viewMode === 'detail' && activeCommittee && (() => {
        const activeBalance = activeCommittee.balance || 0;

        return (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-3 sm:p-6 lg:p-8 border border-slate-200 dark:border-slate-800 shadow-lg sm:shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50 space-y-3.5 sm:space-y-6" id="committee-detail-panel">
            
            <button
              onClick={() => setViewMode('list')}
              className="text-[0.6875rem] sm:text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline transition-colors flex items-center gap-1.5"
            >
              ← Volver al listado de comités
            </button>

            {/* Header del Comité Seleccionado con Botones de Edición y Eliminación */}
            <div className={`flex flex-wrap items-center justify-between gap-3 sm:gap-6 p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl ${activeTheme.detailHeader} border shadow-sm`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                  <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br ${activeTheme.bg} text-white flex items-center justify-center font-black text-sm sm:text-lg shadow-md shrink-0`}>
                    {activeCommittee.name.charAt(0)}
                  </div>
                  <h2 className="text-lg sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                    {activeCommittee.name}
                  </h2>
                  {!isReadOnly && (
                    <div className="flex items-center gap-1 sm:gap-1.5 ml-auto sm:ml-2">
                      {canManageCommittees && (
                        <button
                          onClick={(e) => handleOpenEditCommittee(activeCommittee, e)}
                          className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-700 hover:scale-105 transition-all shadow-sm"
                          title="Editar nombre, tesorero y color del comité"
                        >
                          <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                      )}
                      {canManageCommittees && onDeleteCommittee && (
                        <button
                          onClick={(e) => handleDeleteCommitteeAction(activeCommittee, e)}
                          className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 hover:scale-105 transition-all shadow-sm"
                          title="Eliminar comité"
                        >
                          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-[0.6875rem] sm:text-xs text-slate-600 dark:text-slate-400 font-medium mt-1 sm:mt-2">
                  Tesorero: <span className="font-extrabold text-slate-900 dark:text-slate-200">{activeCommittee.treasurer || 'Sin asignar'}</span>
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-6 flex-wrap w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70 dark:border-slate-700/60">
                <div className="text-left sm:text-right">
                  <span className="text-[0.5625rem] sm:text-[0.625rem] font-black text-slate-500 dark:text-slate-400 block uppercase tracking-wider sm:mb-1">Saldo Disponible ({accountingYear})</span>
                  <p className={`text-xl sm:text-3xl lg:text-4xl font-black tracking-tight ${activeBalance < 0 ? 'text-rose-600 dark:text-rose-400 animate-pulse' : 'text-slate-900 dark:text-white'}`}>
                    {formatCurrency(activeBalance)}
                  </p>
                  {activeBalance < 0 && (
                    <span className="text-[0.5625rem] sm:text-[0.625rem] font-bold text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-500/10 px-2 py-0.5 rounded-full inline-block mt-0.5">
                      ⚠️ Saldo Negativo Permitido
                    </span>
                  )}
                </div>

                {!isReadOnly && (
                  <button
                    onClick={handleOpenCreateMovement}
                    className={`flex items-center justify-center gap-1.5 px-3.5 py-2 sm:px-6 sm:py-3.5 rounded-xl sm:rounded-2xl bg-gradient-to-r ${activeTheme.btnGradient} font-black text-[0.6875rem] sm:text-xs shadow-md sm:shadow-lg transition-all active:scale-95`}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>Nuevo Movimiento</span>
                  </button>
                )}
              </div>
            </div>

            {/* Historial de Transacciones del Comité con Filtros */}
            {(() => {
              const filteredMovements = committeeMovements.filter((mov) => {
                if (!mov) return false;

                if (movSelectedMonth !== 'ALL') {
                  const parts = (mov.date || '').split('-');
                  if (parts[1] !== movSelectedMonth) return false;
                }

                if (movSelectedType !== 'ALL' && mov.type !== movSelectedType) {
                  return false;
                }

                if (movSelectedStatus === 'ACTIVE' && mov.annulled) return false;
                if (movSelectedStatus === 'ANNULLED' && !mov.annulled) return false;

                if (movSearchQuery.trim()) {
                  const q = movSearchQuery.toLowerCase().trim();
                  const desc = (mov.description || '').toLowerCase();
                  const amt = (mov.amount || '').toString();
                  const dt = (mov.date || '');
                  const reason = (mov.annulReason || '').toLowerCase();
                  if (!desc.includes(q) && !amt.includes(q) && !dt.includes(q) && !reason.includes(q)) {
                    return false;
                  }
                }

                return true;
              });

              const activeFilteredMovs = filteredMovements.filter(m => !m.annulled);
              const activeIngMovs = activeFilteredMovs.filter(m => m.type === 'INGRESO');
              const activeEgrMovs = activeFilteredMovs.filter(m => m.type === 'EGRESO');
              const filteredIngresos = activeIngMovs.reduce((sum, m) => sum + (m.amount || 0), 0);
              const filteredEgresos = activeEgrMovs.reduce((sum, m) => sum + (m.amount || 0), 0);
              const filteredNeto = filteredIngresos - filteredEgresos;
              const filteredAvgNeto = activeFilteredMovs.length > 0 ? Math.round(filteredNeto / activeFilteredMovs.length) : 0;
              const filteredAvgIng = activeIngMovs.length > 0 ? Math.round(filteredIngresos / activeIngMovs.length) : 0;
              const filteredAvgEgr = activeEgrMovs.length > 0 ? Math.round(filteredEgresos / activeEgrMovs.length) : 0;
              const hasActiveMovFilters = movSearchQuery.trim() !== '' || movSelectedMonth !== 'ALL' || movSelectedType !== 'ALL' || movSelectedStatus !== 'ALL';

              const monthsList = [
                { code: '01', name: 'Enero' },
                { code: '02', name: 'Febrero' },
                { code: '03', name: 'Marzo' },
                { code: '04', name: 'Abril' },
                { code: '05', name: 'Mayo' },
                { code: '06', name: 'Junio' },
                { code: '07', name: 'Julio' },
                { code: '08', name: 'Agosto' },
                { code: '09', name: 'Septiembre' },
                { code: '10', name: 'Octubre' },
                { code: '11', name: 'Noviembre' },
                { code: '12', name: 'Diciembre' }
              ];

              // Ordenar movimientos por fecha del día 1 al 31 (Ascendente estricto)
              const sortedMovements = [...filteredMovements].sort((a, b) => {
                const cmp = compareDatesAsc(a.date, b.date);
                if (cmp !== 0) return cmp;
                return (a.createdAt || 0) - (b.createdAt || 0);
              });

              return (
                <div className="space-y-2.5 sm:space-y-4">
                  
                  {/* Encabezado y Métricas del Filtro */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 bg-white dark:bg-slate-900 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50 shadow-sm">
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-black uppercase text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span className="truncate">Movimientos ({sortedMovements.length}/{committeeMovements.length})</span>
                      </h3>
                      {movSelectedMonth !== 'ALL' && (
                        <p className="text-[0.625rem] sm:text-xs text-indigo-700 dark:text-indigo-300 font-bold mt-0.5 truncate">
                          🗓️ <strong className="uppercase">{monthsList.find(m => m.code === movSelectedMonth)?.name}</strong> (1 al 31)
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                      <span className="px-2 py-1 sm:px-3.5 sm:py-1.5 rounded-lg sm:rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-200 font-black text-[0.625rem] sm:text-xs border border-emerald-300 dark:border-emerald-800 text-center truncate">
                        <span className="hidden sm:inline">💰 Ingresos: </span>+{formatCurrency(filteredIngresos)}
                      </span>
                      <span className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-bold text-[0.625rem] sm:text-xs border border-rose-200 dark:border-rose-800 text-center truncate">
                        <span className="hidden sm:inline">Egresos: </span>-{formatCurrency(filteredEgresos)}
                      </span>
                      <span className="px-2 py-1 sm:px-3.5 sm:py-1.5 rounded-lg sm:rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-950 dark:text-indigo-200 font-black text-[0.625rem] sm:text-xs border border-indigo-300 dark:border-indigo-800 text-center truncate">
                        <span className="hidden sm:inline">Neto: </span>{formatCurrency(filteredNeto)}
                      </span>
                    </div>
                  </div>

                  {/* BARRA DESTACADA DE EXPORTACIÓN Y COMPARTIR */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-slate-800/90 dark:to-indigo-950/40 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-indigo-200/90 dark:border-indigo-900/50 shadow-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[0.625rem] sm:text-xs font-black uppercase text-indigo-950 dark:text-indigo-200 flex items-center gap-1">
                        📤 Exportar (1-31):
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          const activeOnly = sortedMovements.filter(m => !m.annulled);
                          const exportData = activeOnly.map(m => ({
                            'Fecha': formatDate(m.date),
                            'Tipo': m.type,
                            'Descripción': m.description || '',
                            'Monto': m.type === 'INGRESO' ? m.amount : -m.amount
                          }));
                          exportToExcel(exportData, `Reporte_${activeCommittee.name.replace(/\s+/g, '_')}`);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[0.625rem] sm:text-xs shadow-sm transition-all cursor-pointer"
                        title="Descargar reporte en Excel (.csv)"
                      >
                        <FileSpreadsheet className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>Excel</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const monthObj = monthsList.find(m => m.code === movSelectedMonth);
                          const activeOnly = sortedMovements.filter(m => !m.annulled);
                          printFilteredCommitteeReport({
                            congregationName,
                            committeeName: activeCommittee.name,
                            treasurerName: activeCommittee.treasurer || 'Tesorero(a)',
                            monthName: monthObj ? monthObj.name : 'Período Completo',
                            movements: activeOnly,
                            totals: { income: filteredIngresos, expense: filteredEgresos, net: filteredNeto }
                          });
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-black text-[0.625rem] sm:text-xs shadow-sm transition-all cursor-pointer"
                        title="Imprimir reporte membretado / Guardar en PDF"
                      >
                        <Printer className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const monthObj = monthsList.find(m => m.code === movSelectedMonth);
                          const activeOnly = sortedMovements.filter(m => !m.annulled);
                          shareCommitteeReportWhatsApp({
                            congregationName,
                            committeeName: activeCommittee.name,
                            treasurerName: activeCommittee.treasurer || 'Tesorero(a)',
                            monthName: monthObj ? monthObj.name : 'Período Completo',
                            movements: activeOnly,
                            totals: { income: filteredIngresos, expense: filteredEgresos, net: filteredNeto }
                          });
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[0.625rem] sm:text-xs shadow-sm transition-all cursor-pointer"
                        title="Compartir reporte por WhatsApp"
                      >
                        <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>WhatsApp</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const monthObj = monthsList.find(m => m.code === movSelectedMonth);
                          const activeOnly = sortedMovements.filter(m => !m.annulled);
                          copyCommitteeSummaryText({
                            congregationName,
                            committeeName: activeCommittee.name,
                            treasurerName: activeCommittee.treasurer || 'Tesorero(a)',
                            monthName: monthObj ? monthObj.name : 'Período Completo',
                            movements: activeOnly,
                            totals: { income: filteredIngresos, expense: filteredEgresos, net: filteredNeto }
                          });
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[0.625rem] sm:text-xs shadow-sm transition-all cursor-pointer"
                        title="Copiar resumen en texto al portapapeles"
                      >
                        <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span className="hidden sm:inline">Copiar Texto</span>
                        <span className="sm:hidden">Texto</span>
                      </button>

                      {hasActiveMovFilters && (
                        <button
                          onClick={() => {
                            setMovSearchQuery('');
                            setMovSelectedMonth('ALL');
                            setMovSelectedType('ALL');
                            setMovSelectedStatus('ALL');
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg sm:rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 hover:bg-rose-200 font-bold text-[0.625rem] sm:text-xs border border-rose-300 dark:border-rose-800 transition-all cursor-pointer"
                        >
                          <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span className="hidden sm:inline">Limpiar Filtros</span>
                          <span className="sm:hidden">Limpiar</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Barra de Filtros */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 bg-indigo-50/30 dark:bg-indigo-950/15 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50">
                    
                    <div className="relative col-span-2 sm:col-span-1">
                      <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 dark:text-indigo-400 absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Buscar concepto o valor..."
                        value={movSearchQuery}
                        onChange={(e) => setMovSearchQuery(e.target.value)}
                        className="w-full pl-8 sm:pl-9 pr-2.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold text-[0.6875rem] sm:text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>

                    <div className="relative col-span-2 sm:col-span-1">
                      <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 dark:text-indigo-400 absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={movSelectedMonth}
                        onChange={(e) => setMovSelectedMonth(e.target.value)}
                        className="w-full pl-8 sm:pl-9 pr-2.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-[0.6875rem] sm:text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="ALL">📅 Todos los Meses</option>
                        {monthsList.map(m => (
                          <option key={m.code} value={m.code}>{m.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <select
                        value={movSelectedType}
                        onChange={(e) => setMovSelectedType(e.target.value)}
                        className="w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-[0.6875rem] sm:text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="ALL">⚖️ Todos Tipos</option>
                        <option value="INGRESO">🟢 Ingresos (+)</option>
                        <option value="EGRESO">🔴 Egresos (-)</option>
                      </select>
                    </div>

                    <div>
                      <select
                        value={movSelectedStatus}
                        onChange={(e) => setMovSelectedStatus(e.target.value)}
                        className="w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-[0.6875rem] sm:text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="ALL">🛡️ Todos Estados</option>
                        <option value="ACTIVE">✅ Activos</option>
                        <option value="ANNULLED">🚫 Anulados</option>
                      </select>
                    </div>

                  </div>

                  {/* Tabla / Lista Móvil Compacta de Movimientos */}
                  {filteredMovements.length === 0 ? (
                    <div className="text-center py-6 sm:py-10 text-slate-500 dark:text-slate-400 text-[0.6875rem] sm:text-xs font-bold bg-slate-50 dark:bg-slate-800/50 rounded-xl sm:rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                      No se encontraron movimientos con los filtros aplicados.
                    </div>
                  ) : (
                    <>
                      {/* VISTA MÓVIL COMPACTA (sin scroll horizontal) */}
                      <div className="sm:hidden rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
                        {sortedMovements.map((mov) => (
                          <div key={mov.id} className={`px-2.5 py-2 space-y-0.5 ${mov.annulled ? 'opacity-60 bg-slate-50/70 dark:bg-slate-800/30' : ''}`}>
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[0.625rem] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                                  {formatDate(mov.date)}
                                </span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[0.5625rem] font-black shrink-0 ${
                                  mov.type === 'INGRESO'
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                }`}>
                                  {mov.type === 'INGRESO' ? 'ING' : 'EGR'}
                                </span>
                                {mov.annulled && (
                                  <span className="inline-flex items-center gap-0.5 text-[0.5625rem] font-black text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 px-1.5 py-0.5 rounded-full shrink-0">
                                    Anulado
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`font-black text-xs tracking-tight ${
                                  mov.annulled
                                    ? 'line-through text-slate-400'
                                    : mov.type === 'INGRESO' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                                }`}>
                                  {mov.type === 'INGRESO' ? '+' : '-'}{formatCurrency(mov.amount)}
                                </span>

                                {!isReadOnly && !mov.annulled && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => handleOpenEditMovement(mov)}
                                      className="text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 p-1 rounded-md border border-indigo-200/60 dark:border-indigo-900/60"
                                      title="Editar movimiento"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      onClick={() => setAnnulModalState({ isOpen: true, movementId: mov.id, reason: '' })}
                                      className="text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 p-1 rounded-md border border-rose-200/60 dark:border-rose-900/60"
                                      title="Anular movimiento"
                                    >
                                      <Ban className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            <p className={`text-[0.6875rem] font-semibold text-slate-800 dark:text-slate-100 leading-snug break-words ${mov.annulled ? 'line-through text-slate-400' : ''}`}>
                              {mov.description || 'Sin descripción'}
                            </p>
                            {mov.annulled && (
                              <p className="text-[0.5625rem] text-rose-600 dark:text-rose-400 font-bold italic">
                                Motivo: {mov.annulReason}
                              </p>
                            )}
                          </div>
                        ))}

                        {/* Pie de Totales y Promedio Móvil Compacto */}
                        <div className="bg-slate-100/90 dark:bg-slate-800/90 divide-y divide-slate-200 dark:divide-slate-700">
                          <div className="px-2.5 py-2 flex items-center justify-between gap-2 text-[0.625rem]">
                            <div>
                              <span className="font-black uppercase text-slate-700 dark:text-slate-200 block">
                                TOTAL ({sortedMovements.length})
                              </span>
                              <span className="text-[0.5625rem] font-semibold text-slate-500 dark:text-slate-400">
                                Ing +{formatCurrency(filteredIngresos)} / Egr -{formatCurrency(filteredEgresos)}
                              </span>
                            </div>
                            <span className={`font-black text-xs tabular-nums ${filteredNeto >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                              {formatCurrency(filteredNeto)}
                            </span>
                          </div>
                          <div className="px-2.5 py-1.5 bg-indigo-50/75 dark:bg-indigo-950/40 flex items-center justify-between gap-2 text-[0.625rem]">
                            <div>
                              <span className="font-extrabold uppercase text-indigo-900 dark:text-indigo-200 block">
                                📊 Promedio ({activeFilteredMovs.length} activos)
                              </span>
                              <span className="text-[0.5625rem] font-semibold text-indigo-700 dark:text-indigo-300">
                                Ing +{formatCurrency(filteredAvgIng)} / Egr -{formatCurrency(filteredAvgEgr)}
                              </span>
                            </div>
                            <span className="font-black text-xs text-indigo-800 dark:text-indigo-200 tabular-nums">
                              {formatCurrency(filteredAvgNeto)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* VISTA ESCRITORIO / TABLET COMPACTA */}
                      <div className="hidden sm:block overflow-x-auto rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50">
                        <table className="w-full text-left text-xs whitespace-nowrap">
                          <thead>
                            <tr className="bg-indigo-50/90 dark:bg-indigo-950/60 border-b-2 border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-200 font-black uppercase tracking-wider text-[0.6875rem]">
                              <th className="py-2.5 px-3">Fecha</th>
                              <th className="py-2.5 px-3">Tipo</th>
                              <th className="py-2.5 px-3">Descripción</th>
                              <th className="py-2.5 px-3 text-right">Monto</th>
                              <th className="py-2.5 px-3 text-center">Estado</th>
                              {!isReadOnly && <th className="py-2.5 px-3 text-right">Acción</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                            {sortedMovements.map((mov) => (
                              <tr key={mov.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${mov.annulled ? 'opacity-60' : ''}`}>
                                <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                                  {formatDate(mov.date)}
                                </td>
                                <td className="py-2.5 px-3 font-extrabold">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[0.625rem] tracking-wide font-black ${
                                    mov.type === 'INGRESO'
                                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                      : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                  }`}>
                                    {mov.type}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-100">
                                  <span className={mov.annulled ? 'line-through text-slate-400' : ''}>
                                    {mov.description || 'Sin descripción'}
                                  </span>
                                  {mov.annulled && (
                                    <p className="text-[0.625rem] text-rose-600 dark:text-rose-400 font-bold italic mt-0.5">
                                      Motivo anulación: {mov.annulReason}
                                    </p>
                                  )}
                                </td>
                                <td className={`py-2.5 px-3 font-black text-right text-sm tracking-tight ${
                                  mov.annulled 
                                      ? 'line-through text-slate-400' 
                                      : mov.type === 'INGRESO' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                                }`}>
                                  {mov.type === 'INGRESO' ? '+' : '-'}{formatCurrency(mov.amount)}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  {mov.annulled ? (
                                    <span className="inline-flex items-center gap-1 text-[0.625rem] font-black text-rose-800 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 px-2 py-0.5 rounded-full">
                                      <Ban className="w-3 h-3 text-rose-600" /> Anulado
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[0.625rem] font-black text-indigo-800 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-300 dark:border-indigo-800 px-2 py-0.5 rounded-full">
                                      <CheckCircle className="w-3 h-3 text-indigo-600" /> Activo
                                    </span>
                                  )}
                                </td>
                                {!isReadOnly && (
                                  <td className="py-2.5 px-3 text-right">
                                    {!mov.annulled && (
                                      <div className="flex items-center justify-end gap-1.5">
                                        <button
                                          onClick={() => handleOpenEditMovement(mov)}
                                          className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 p-1.5 rounded-lg border border-indigo-200/60 dark:border-indigo-900/60 transition-all hover:scale-105"
                                          title="Editar movimiento"
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </button>

                                        <button
                                          onClick={() => setAnnulModalState({ isOpen: true, movementId: mov.id, reason: '' })}
                                          className="text-rose-600 dark:text-rose-400 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/60 p-1.5 rounded-lg border border-rose-200/60 dark:border-rose-900/60 transition-all hover:scale-105"
                                          title="Anular movimiento"
                                        >
                                          <Ban className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-indigo-100/80 dark:bg-indigo-950/70 border-t-2 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-100 font-black text-xs">
                              <td className="py-2.5 px-3 uppercase tracking-wider font-black text-indigo-950 dark:text-indigo-200">
                                TOTAL ({sortedMovements.length} {sortedMovements.length === 1 ? 'REG.' : 'REGS.'})
                              </td>
                              <td className="py-2.5 px-3 font-bold text-slate-400 text-center">-</td>
                              <td className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-300">
                                {movSelectedMonth !== 'ALL' ? `Suma Total (${monthsList.find(m => m.code === movSelectedMonth)?.name})` : 'Suma Total Período'}
                              </td>
                              <td className={`py-2.5 px-3 text-right font-black text-sm tabular-nums ${filteredNeto >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                                {formatCurrency(filteredNeto)}
                                <div className="text-[0.625rem] font-bold text-slate-500 dark:text-slate-400">
                                  (Ing: +{formatCurrency(filteredIngresos)} / Egr: -{formatCurrency(filteredEgresos)})
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-center text-slate-400">-</td>
                              {!isReadOnly && <td className="py-2.5 px-3 text-right text-slate-400">-</td>}
                            </tr>
                            <tr className="bg-indigo-50/80 dark:bg-indigo-950/40 border-t border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 font-bold text-xs">
                              <td className="py-2 px-3 uppercase tracking-wider font-black">
                                📊 PROMEDIO ({activeFilteredMovs.length} ACTIVOS)
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-400 text-center">-</td>
                              <td className="py-2 px-3 font-bold text-indigo-800 dark:text-indigo-300">
                                Promedio por movimiento filtrado
                              </td>
                              <td className="py-2 px-3 text-right font-black text-sm text-indigo-900 dark:text-indigo-200 tabular-nums">
                                {formatCurrency(filteredAvgNeto)}
                                <div className="text-[0.625rem] font-bold text-indigo-700 dark:text-indigo-300">
                                  (Prom Ing: +{formatCurrency(filteredAvgIng)} / Prom Egr: -{formatCurrency(filteredAvgEgr)})
                                </div>
                              </td>
                              <td className="py-2 px-3 text-center text-slate-400">-</td>
                              {!isReadOnly && <td className="py-2 px-3 text-right text-slate-400">-</td>}
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              );
            })()}
          </div>
        );
      })()}

      {/* MODAL 1: CREAR O EDITAR COMITÉ CON SELECTOR DE COLOR */}
      {isManageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3 sm:space-y-4">
            
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Palette className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                  {editingCommittee ? `Editar: ${editingCommittee.name}` : 'Crear Nuevo Comité'}
                </h3>
              </div>
              <button
                onClick={() => setIsManageModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCommittee} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-[0.6875rem] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Nombre del Comité *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  placeholder="Ej: Damas Dorcas, Alabanza, Jóvenes"
                  className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[0.6875rem] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Tesorero(a) o Responsable a Cargo
                </label>
                <input
                  type="text"
                  value={formTreasurer}
                  onChange={(e) => setFormTreasurer(e.target.value)}
                  placeholder="Nombre de la persona encargada"
                  className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsManageModalOpen(false)}
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all active:scale-95"
                >
                  {editingCommittee ? '💾 Guardar' : 'Crear Comité'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REGISTRAR / EDITAR MOVIMIENTO */}
      {isNewMovementOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                {editingMovementId ? '✏️ Editar Movimiento' : `Movimiento - ${activeCommittee?.name}`}
              </h3>
              <button
                onClick={() => setIsNewMovementOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitMovement} className="space-y-3 sm:space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMovementType('INGRESO')}
                  className={`py-2 sm:py-2.5 rounded-xl font-bold text-xs border ${
                    movementType === 'INGRESO'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-transparent'
                  }`}
                >
                  🟢 Ingreso (+)
                </button>
                <button
                  type="button"
                  onClick={() => setMovementType('EGRESO')}
                  className={`py-2 sm:py-2.5 rounded-xl font-bold text-xs border ${
                    movementType === 'EGRESO'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-transparent'
                  }`}
                >
                  🔴 Egreso (-)
                </button>
              </div>

              <MoneyInput
                label="Monto del Movimiento"
                value={movementAmount}
                onChange={setMovementAmount}
                required
              />

              <div>
                <label className="block text-[0.6875rem] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Descripción / Concepto *</label>
                <input
                  type="text"
                  value={movementDescription}
                  onChange={(e) => setMovementDescription(e.target.value)}
                  required
                  placeholder="Ej: Aporte actividad, compra de suministros"
                  className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[0.6875rem] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Fecha</label>
                <input
                  type="date"
                  value={movementDate}
                  onChange={(e) => setMovementDate(e.target.value)}
                  required
                  className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewMovementOpen(false)}
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all active:scale-95"
                >
                  {editingMovementId ? '💾 Guardar' : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ANULAR MOVIMIENTO */}
      {annulModalState.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3 sm:space-y-4">
            <div className="flex items-center gap-2.5 text-rose-600">
              <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Anular Movimiento Contable</h3>
            </div>
            <p className="text-[0.6875rem] sm:text-xs text-slate-500 dark:text-slate-400">
              Esta acción no borra el registro, pero descontará el saldo del comité y marcará el movimiento como anulado para mantener la trazabilidad.
            </p>
            <div>
              <label className="block text-[0.6875rem] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Motivo de Anulación *</label>
              <textarea
                value={annulModalState.reason}
                onChange={(e) => setAnnulModalState({ ...annulModalState, reason: e.target.value })}
                required
                rows={2}
                placeholder="Explique la razón de la anulación..."
                className="w-full px-3 sm:px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
              ></textarea>
            </div>
            <div className="flex gap-2 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setAnnulModalState({ isOpen: false, movementId: null, reason: '' })}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmAnnul}
                disabled={!annulModalState.reason.trim()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all active:scale-95"
              >
                Confirmar Anulación
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
