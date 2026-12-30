import React, { useState, useMemo, useRef } from 'react';
import { Calculator, History, TrendingUp, Lock, Pencil, Trash2, Search, Calendar, X, AlertCircle, Coins, Building2, UserCheck, BarChart3, Filter, Share2, Printer, FileSpreadsheet, Download, Copy, Image as ImageIcon, Play, ArrowUpRight, ArrowDownRight, CheckCircle2, Settings, ChevronDown, RotateCcw, Percent } from 'lucide-react';
import { formatCurrency, formatDate, getTodayDateString } from '../utils/formatters';
import { 
  exportToExcel, 
  exportTithesToExcel, 
  printFilteredTithesReport, 
  shareTithesHistoryWhatsApp, 
  copyTithesHistoryText, 
  shareTitheWhatsApp, 
  printOfficialReceipt, 
  downloadChartImage, 
  printChartReport 
} from '../utils/exportHelpers';
import MoneyInput from './MoneyInput';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { toast } from 'react-hot-toast';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  ChartTooltip,
  Legend,
  Filler
);

export default function TithesView({ 
  tithes = [], 
  userRole = 'ADMIN', 
  isMobile = false, 
  pastorName: initialPastorName = 'Pastor', 
  congregationName = 'Deborita Gestión Local',
  onSaveTithe, 
  onUpdateTithe, 
  onDeleteTithe 
}) {
  const [activeTab, setActiveTab] = useState('calculator'); // 'calculator', 'history', 'chart'
  const [isParamsExpanded, setIsParamsExpanded] = useState(true);

  // Modo edición
  const [editingTitheId, setEditingTitheId] = useState(null);

  // Entradas de la calculadora
  const [month, setMonth] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [pastorName, setPastorName] = useState(initialPastorName || 'Pastor');
  const [smlv, setSmlv] = useState(1750905);
  const [nationalPercentage, setNationalPercentage] = useState(21);
  const [grossTithe, setGrossTithe] = useState(5000000);
  const [correctedPointInput, setCorrectedPointInput] = useState('');
  const [isPointManuallyEdited, setIsPointManuallyEdited] = useState(false);

  // Filtros del historial
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historySelectedYear, setHistorySelectedYear] = useState('ALL');
  const [historySelectedMonth, setHistorySelectedMonth] = useState('ALL');
  const [historyRangeFrom, setHistoryRangeFrom] = useState(''); // ej. "2025-09"
  const [historyRangeTo, setHistoryRangeTo] = useState('');     // ej. "2026-09"

  // Filtros para el gráfico de evolución y comparativo anual
  const [chartYear, setChartYear] = useState(String(new Date().getFullYear()));
  const [chartRangeFrom, setChartRangeFrom] = useState(''); // ej. "2025-09"
  const [chartRangeTo, setChartRangeTo] = useState('');     // ej. "2026-09"
  const [compareMetric, setCompareMetric] = useState('gross'); // 'gross' | 'net' | 'pastor'
  const [compareAnimKey, setCompareAnimKey] = useState(0);
  const chartRef = useRef(null);
  const compareChartRef = useRef(null);

  // Último mes liquidado (Resumen)
  const latestTithe = useMemo(() => {
    if (!tithes || tithes.length === 0) return null;
    return [...tithes].sort((a, b) => {
      const yDiff = Number(b.year || (b.date ? b.date.slice(0, 4) : 0)) - Number(a.year || (a.date ? a.date.slice(0, 4) : 0));
      if (yDiff !== 0) return yDiff;
      const mDiff = Number(b.month || (b.date ? b.date.slice(5, 7) : 0)) - Number(a.month || (a.date ? a.date.slice(5, 7) : 0));
      if (mDiff !== 0) return mDiff;
      return (b.createdAt || 0) - (a.createdAt || 0);
    })[0];
  }, [tithes]);

  // Años disponibles en el historial
  const availableYears = useMemo(() => {
    const yrs = new Set(tithes.map(t => String(t.year)).filter(Boolean));
    yrs.add(String(new Date().getFullYear()));
    return Array.from(yrs).sort().reverse();
  }, [tithes]);

  // Cálculos reactivos en tiempo real para la calculadora
  const nationalTreasury = Math.round(grossTithe * (nationalPercentage / 100));
  const netIncome = grossTithe - nationalTreasury;
  
  // Punto Calculado = Ingreso Neto / SMLV (con 3 decimales)
  const calculatedPoint = smlv > 0 ? parseFloat((netIncome / smlv).toFixed(3)) : 0;

  // Si no se ha editado manualmente, Punto Corregido toma el valor exacto de Punto Calculado
  const activeCorrectedPoint = isPointManuallyEdited 
    ? (correctedPointInput === '' ? 0 : parseFloat(correctedPointInput) || 0) 
    : calculatedPoint;

  const localFundAport = Math.round(netIncome * (activeCorrectedPoint / 100));
  const pastorAllocation = netIncome - localFundAport;

  // Iniciar edición de una liquidación
  const handleStartEdit = (t) => {
    setEditingTitheId(t.id);
    setMonth(String(t.month).padStart(2, '0'));
    setYear(String(t.year));
    setPastorName(t.pastorName || t.balanceGroup || 'Pastor');
    setSmlv(Number(t.smlv) || 1750905);
    setNationalPercentage(t.nationalPercentage !== undefined ? Number(t.nationalPercentage) : 21);
    setGrossTithe(Number(t.grossTithe ?? t.grossIncome ?? 0));

    const cp = t.correctedPoint !== undefined ? Number(t.correctedPoint) : undefined;
    const calcP = t.calculatedPoint !== undefined ? Number(t.calculatedPoint) : undefined;

    if (cp !== undefined && calcP !== undefined && Math.abs(cp - calcP) > 0.001) {
      setIsPointManuallyEdited(true);
      setCorrectedPointInput(String(cp));
    } else {
      setIsPointManuallyEdited(false);
      setCorrectedPointInput('');
    }

    setActiveTab('calculator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cancelar edición y resetear
  const handleCancelEdit = () => {
    setEditingTitheId(null);
    setGrossTithe(0);
    setIsPointManuallyEdited(false);
    setCorrectedPointInput('');
    setMonth(String(new Date().getMonth() + 1).padStart(2, '0'));
    setYear(String(new Date().getFullYear()));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!grossTithe || grossTithe <= 0) {
      toast.error('Por favor ingresa un monto válido de diezmo bruto.');
      return;
    }

    const payload = {
      month,
      year,
      pastorName: pastorName.trim() || 'Pastor',
      smlv,
      nationalPercentage,
      grossTithe,
      nationalTreasury,
      netIncome,
      calculatedPoint,
      correctedPoint: activeCorrectedPoint,
      localFundAport,
      pastorAllocation,
      date: `${year}-${month}-28`
    };

    if (editingTitheId) {
      if (onUpdateTithe) {
        onUpdateTithe(editingTitheId, payload);
      }
      setEditingTitheId(null);
      setGrossTithe(0);
      setActiveTab('history');
    } else {
      if (onSaveTithe) {
        onSaveTithe(payload);
      }
      setGrossTithe(0);
      setActiveTab('history');
    }
  };

  // Nombres de los meses
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const fullMonthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  
  const getMonthName = (m) => monthNames[parseInt(m, 10) - 1] || '-';
  const getFullMonthName = (m) => fullMonthNames[parseInt(m, 10) - 1] || '-';

  const formatMonthYearLabel = (myStr) => {
    if (!myStr) return '';
    const parts = myStr.split('-');
    if (parts.length < 2) return myStr;
    const y = parts[0];
    const mIdx = parseInt(parts[1], 10) - 1;
    return `${fullMonthNames[mIdx] || parts[1]} de ${y}`;
  };

  const getMonthRangeList = (fromKey, toKey) => {
    if (!fromKey || !toKey) return [];
    let [startY, startM] = fromKey.split('-').map(Number);
    const [endY, endM] = toKey.split('-').map(Number);
    if (startY > endY || (startY === endY && startM > endM)) {
      return [];
    }
    const result = [];
    while (startY < endY || (startY === endY && startM <= endM)) {
      result.push({
        key: `${startY}-${String(startM).padStart(2, '0')}`,
        year: String(startY),
        month: String(startM).padStart(2, '0'),
        shortLabel: `${monthNames[startM - 1]} ${startY}`,
        fullLabel: `${fullMonthNames[startM - 1]} ${startY}`
      });
      startM++;
      if (startM > 12) {
        startM = 1;
        startY++;
      }
    }
    return result;
  };

  // Filtro y ordenamiento del historial (del más reciente al más antiguo)
  const filteredTithes = useMemo(() => {
    return tithes.filter(t => {
      const tYear = String(t.year || (t.date ? t.date.slice(0, 4) : ''));
      const tMonth = String(t.month || (t.date ? t.date.slice(5, 7) : '')).padStart(2, '0');
      const tMonthKey = `${tYear}-${tMonth}`;

      // 1. Filtro por Rango de Meses (Desde / Hasta)
      if (historyRangeFrom && tMonthKey < historyRangeFrom) return false;
      if (historyRangeTo && tMonthKey > historyRangeTo) return false;

      // 2. Filtro por Año
      if (historySelectedYear !== 'ALL' && tYear !== historySelectedYear) {
        return false;
      }
      // 3. Filtro por Mes
      if (historySelectedMonth !== 'ALL' && tMonth !== historySelectedMonth) {
        return false;
      }
      // 4. Filtro por Búsqueda
      if (historySearchQuery.trim()) {
        const q = historySearchQuery.toLowerCase().trim();
        const matchPastor = (t.pastorName || t.balanceGroup || '').toLowerCase().includes(q);
        const matchGross = String(t.grossTithe ?? t.grossIncome ?? '').includes(q);
        const matchNet = String(t.netIncome || '').includes(q);
        const matchAlloc = String(t.pastorAllocation || '').includes(q);
        const matchDate = `${tMonth}/${tYear}`.includes(q);
        if (!matchPastor && !matchGross && !matchNet && !matchAlloc && !matchDate) return false;
      }
      return true;
    }).sort((a, b) => {
      const yrDiff = Number(b.year) - Number(a.year);
      if (yrDiff !== 0) return yrDiff;
      return Number(b.month) - Number(a.month);
    });
  }, [tithes, historySelectedYear, historySelectedMonth, historySearchQuery, historyRangeFrom, historyRangeTo]);

  // Totales sumados de cada ítem en el historial
  const count = filteredTithes.length;
  const totalFilteredGross = filteredTithes.reduce((acc, t) => acc + (t.grossTithe ?? t.grossIncome ?? 0), 0);
  const totalFilteredNational = filteredTithes.reduce((acc, t) => acc + (t.nationalTreasury ?? t.nationalShare ?? 0), 0);
  const totalFilteredNet = filteredTithes.reduce((acc, t) => acc + (t.netIncome || 0), 0);
  const totalFilteredLocalFund = filteredTithes.reduce((acc, t) => acc + (t.localFundAport || 0), 0);
  const totalFilteredPastor = filteredTithes.reduce((acc, t) => acc + (t.pastorAllocation || 0), 0);

  // Promedios matemáticos de los datos mostrados
  const avgFilteredGross = count > 0 ? Math.round(totalFilteredGross / count) : 0;
  const avgFilteredNational = count > 0 ? Math.round(totalFilteredNational / count) : 0;
  const avgFilteredNet = count > 0 ? Math.round(totalFilteredNet / count) : 0;
  const avgFilteredLocalFund = count > 0 ? Math.round(totalFilteredLocalFund / count) : 0;
  const avgFilteredPastor = count > 0 ? Math.round(totalFilteredPastor / count) : 0;

  const getHistoryPeriodLabel = () => {
    if (historyRangeFrom || historyRangeTo) {
      if (historyRangeFrom && historyRangeTo) {
        return `${formatMonthYearLabel(historyRangeFrom)} a ${formatMonthYearLabel(historyRangeTo)}`;
      }
      if (historyRangeFrom) return `Desde ${formatMonthYearLabel(historyRangeFrom)}`;
      return `Hasta ${formatMonthYearLabel(historyRangeTo)}`;
    }
    if (historySelectedYear !== 'ALL') {
      return historySelectedMonth !== 'ALL' ? `${historySelectedMonth}/${historySelectedYear}` : `Año ${historySelectedYear}`;
    }
    if (historySelectedMonth !== 'ALL') {
      return `Mes ${historySelectedMonth}`;
    }
    return 'Historial Consolidado';
  };

  // Gráfico de Evolución: Configuración Dinámica por Año o por Rango de Meses
  const isChartRangeActive = Boolean(chartRangeFrom && chartRangeTo);

  const chartTimeline = useMemo(() => {
    if (isChartRangeActive) {
      const list = getMonthRangeList(chartRangeFrom, chartRangeTo);
      return list.length > 0 ? list : [];
    }
    // Por defecto, los 12 meses del año seleccionado
    return monthNames.map((name, index) => {
      const mStr = String(index + 1).padStart(2, '0');
      return {
        key: `${chartYear}-${mStr}`,
        year: String(chartYear),
        month: mStr,
        shortLabel: name,
        fullLabel: `${fullMonthNames[index]} ${chartYear}`
      };
    });
  }, [isChartRangeActive, chartRangeFrom, chartRangeTo, chartYear]);

  const chartGrossDataValues = chartTimeline.map(item => {
    const found = tithes.find(t => {
      const tYear = String(t.year || (t.date ? t.date.slice(0, 4) : ''));
      const tMonth = String(t.month || (t.date ? t.date.slice(5, 7) : '')).padStart(2, '0');
      return tYear === item.year && tMonth === item.month;
    });
    return found ? (found.grossTithe ?? found.grossIncome ?? 0) : 0;
  });

  const chartPastorDataValues = chartTimeline.map(item => {
    const found = tithes.find(t => {
      const tYear = String(t.year || (t.date ? t.date.slice(0, 4) : ''));
      const tMonth = String(t.month || (t.date ? t.date.slice(5, 7) : '')).padStart(2, '0');
      return tYear === item.year && tMonth === item.month;
    });
    return found ? (found.pastorAllocation || 0) : 0;
  });

  const chartData = {
    labels: chartTimeline.map(item => isChartRangeActive ? item.shortLabel : item.shortLabel),
    datasets: [
      {
        label: `Diezmo Bruto Recaudado ($)`,
        data: chartGrossDataValues,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        fill: true,
        tension: 0.35,
        pointRadius: isChartRangeActive ? 4 : 6,
        pointBackgroundColor: '#1d4ed8',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2
      },
      {
        label: `Donación Pastor ($)`,
        data: chartPastorDataValues,
        borderColor: '#0ea5e9',
        backgroundColor: 'rgba(14, 165, 233, 0.08)',
        fill: false,
        borderDash: [5, 5],
        tension: 0.35,
        pointRadius: isChartRangeActive ? 4 : 5,
        pointBackgroundColor: '#0284c7',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2
      }
    ]
  };

  // Liquidaciones activas para el cálculo de estadísticas del Gráfico
  const currentChartTithes = useMemo(() => {
    return tithes.filter(t => {
      const tYear = String(t.year || (t.date ? t.date.slice(0, 4) : ''));
      const tMonth = String(t.month || (t.date ? t.date.slice(5, 7) : '')).padStart(2, '0');
      const tKey = `${tYear}-${tMonth}`;

      if (chartRangeFrom && tKey < chartRangeFrom) return false;
      if (chartRangeTo && tKey > chartRangeTo) return false;
      if (!chartRangeFrom && !chartRangeTo && tYear !== String(chartYear)) return false;
      return true;
    });
  }, [tithes, chartRangeFrom, chartRangeTo, chartYear]);

  const chartCount = currentChartTithes.length;
  const chartTotGross = currentChartTithes.reduce((acc, t) => acc + (t.grossTithe ?? t.grossIncome ?? 0), 0);
  const chartTotPastor = currentChartTithes.reduce((acc, t) => acc + (t.pastorAllocation || 0), 0);
  const chartTotNational = currentChartTithes.reduce((acc, t) => acc + (t.nationalTreasury ?? t.nationalShare ?? 0), 0);
  const chartTotLocal = currentChartTithes.reduce((acc, t) => acc + (t.localFundAport || 0), 0);

  const avgGrossIncome = chartCount > 0 ? Math.round(chartTotGross / chartCount) : 0;
  const avgPastorAllocation = chartCount > 0 ? Math.round(chartTotPastor / chartCount) : 0;
  const avgNationalAllocation = chartCount > 0 ? Math.round(chartTotNational / chartCount) : 0;
  const avgLocalAllocation = chartCount > 0 ? Math.round(chartTotLocal / chartCount) : 0;

  const maxGrossMonth = chartCount > 0
    ? currentChartTithes.reduce((max, t) => (((t.grossTithe ?? t.grossIncome ?? 0)) > ((max.grossTithe ?? max.grossIncome ?? 0)) ? t : max), currentChartTithes[0])
    : null;

  const minGrossMonth = chartCount > 0
    ? currentChartTithes.reduce((min, t) => (((t.grossTithe ?? t.grossIncome ?? 0)) < ((min.grossTithe ?? min.grossIncome ?? 0)) ? t : min), currentChartTithes[0])
    : null;

  const maxGrossAmount = maxGrossMonth ? (maxGrossMonth.grossTithe ?? maxGrossMonth.grossIncome ?? 0) : 0;
  const minGrossAmount = minGrossMonth ? (minGrossMonth.grossTithe ?? minGrossMonth.grossIncome ?? 0) : 0;

  const getChartPeriodLabel = () => {
    if (chartRangeFrom && chartRangeTo) {
      return `${formatMonthYearLabel(chartRangeFrom)} a ${formatMonthYearLabel(chartRangeTo)}`;
    }
    if (chartRangeFrom) return `Desde ${formatMonthYearLabel(chartRangeFrom)}`;
    if (chartRangeTo) return `Hasta ${formatMonthYearLabel(chartRangeTo)}`;
    return `Año ${chartYear}`;
  };

  // --- COMPARATIVA ANUAL (Año Anterior vs Año Actual con progresión en el tiempo) ---
  const yoyComparison = useMemo(() => {
    const nowDate = new Date();
    const realYear = nowDate.getFullYear();
    const realMonth = nowDate.getMonth() + 1;
    const baseYearNum = Number(chartYear) || realYear;
    const prevYearNum = baseYearNum - 1;

    const getVal = (t) => {
      if (!t) return 0;
      if (compareMetric === 'net') return Number(t.netIncome || 0);
      if (compareMetric === 'pastor') return Number(t.pastorAllocation || 0);
      return Number(t.grossTithe ?? t.grossIncome ?? 0);
    };

    const metricLabel =
      compareMetric === 'net'
        ? 'Neto'
        : compareMetric === 'pastor'
        ? 'Donación Pastor'
        : 'Diezmo Bruto';

    const byYearMonth = {};
    tithes.forEach(t => {
      const y = Number(t.year || (t.date ? t.date.slice(0, 4) : 0));
      const m = Number(t.month || (t.date ? t.date.slice(5, 7) : 0));
      if (y && m >= 1 && m <= 12) {
        if (!byYearMonth[y]) byYearMonth[y] = {};
        byYearMonth[y][m] = (byYearMonth[y][m] || 0) + getVal(t);
      }
    });

    const currMap = byYearMonth[baseYearNum] || {};
    const prevMap = byYearMonth[prevYearNum] || {};

    const currMonthsRecorded = Object.keys(currMap).map(Number);
    const prevMonthsRecorded = Object.keys(prevMap).map(Number);
    const lastCurrMonth = currMonthsRecorded.length > 0 ? Math.max(...currMonthsRecorded) : 0;
    const firstPrevMonth = prevMonthsRecorded.length > 0 ? Math.min(...prevMonthsRecorded) : 0;
    const lastPrevMonth = prevMonthsRecorded.length > 0 ? Math.max(...prevMonthsRecorded) : 0;

    // Para el año actual, avanzar mes a mes según el tiempo (hasta el último mes liquidado / mes actual)
    const maxTimeMonth = baseYearNum === realYear
      ? Math.max(realMonth, lastCurrMonth)
      : (baseYearNum > realYear ? lastCurrMonth : 12);

    const currentSeries = monthNames.map((_, idx) => {
      const m = idx + 1;
      if (currMap[m] !== undefined) return currMap[m];
      // Si no se ha liquidado aún y es mes actual/futuro o posterior al último registrado en año en curso -> null
      if (baseYearNum >= realYear && (m > lastCurrMonth || m > maxTimeMonth)) return null;
      if (lastCurrMonth === 0) return null;
      if (m > lastCurrMonth && baseYearNum === realYear) return null;
      return 0;
    });

    const prevSeries = monthNames.map((_, idx) => {
      const m = idx + 1;
      if (prevMap[m] !== undefined) return prevMap[m];
      if (firstPrevMonth === 0) return null;
      if (m < firstPrevMonth || m > lastPrevMonth) return null;
      return 0;
    });

    // Comparación justa al mismo corte de meses registrados en el año actual (o hasta el mes actual)
    const cutMonth = lastCurrMonth > 0 ? lastCurrMonth : (baseYearNum === realYear ? realMonth : 12);
    let currYtdTotal = 0;
    let prevSamePeriodTotal = 0;
    let prevFullTotal = 0;
    for (let m = 1; m <= 12; m++) {
      const pVal = prevMap[m] || 0;
      prevFullTotal += pVal;
      if (m <= cutMonth) {
        currYtdTotal += (currMap[m] || 0);
        prevSamePeriodTotal += pVal;
      }
    }

    const diffAmount = currYtdTotal - prevSamePeriodTotal;
    const diffPct = prevSamePeriodTotal > 0 ? ((diffAmount / prevSamePeriodTotal) * 100) : 0;

    return {
      baseYear: baseYearNum,
      prevYear: prevYearNum,
      metricLabel,
      currentSeries,
      prevSeries,
      currYtdTotal,
      prevSamePeriodTotal,
      prevFullTotal,
      diffAmount,
      diffPct,
      cutMonth,
      currMonthsCount: currMonthsRecorded.length,
      prevMonthsCount: prevMonthsRecorded.length
    };
  }, [tithes, chartYear, compareMetric]);

  const yoyChartData = {
    labels: monthNames,
    datasets: [
      {
        label: `Año Actual (${yoyComparison.baseYear})`,
        data: yoyComparison.currentSeries,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        fill: true,
        tension: 0.35,
        spanGaps: true,
        borderWidth: 3,
        pointRadius: 5,
        pointHoverRadius: 7,
        pointBackgroundColor: '#1d4ed8',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2
      },
      {
        label: `Año Anterior (${yoyComparison.prevYear})`,
        data: yoyComparison.prevSeries,
        borderColor: '#64748b',
        backgroundColor: 'rgba(100, 116, 139, 0.06)',
        fill: false,
        borderDash: [6, 4],
        tension: 0.35,
        spanGaps: true,
        borderWidth: 2.5,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: '#475569',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2
      }
    ]
  };

  const yoyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false
    },
    animation: {
      duration: 500
    },
    animations: {
      x: {
        type: 'number',
        easing: 'easeOutQuart',
        duration: 450,
        from: NaN,
        delay(ctx) {
          if (ctx.type !== 'data' || ctx.xStarted) return 0;
          ctx.xStarted = true;
          return ctx.index * 85;
        }
      },
      y: {
        type: 'number',
        easing: 'easeOutQuart',
        duration: 450,
        delay(ctx) {
          if (ctx.type !== 'data' || ctx.yStarted) return 0;
          ctx.yStarted = true;
          return ctx.index * 85;
        }
      }
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          font: { weight: 'bold', size: 11 },
          usePointStyle: true,
          padding: 14
        }
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            if (ctx.parsed.y === null || ctx.parsed.y === undefined) return `${ctx.dataset.label}: Sin registro`;
            return `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          font: { size: 10, weight: 'bold' },
          callback: (val) => formatCurrency(val)
        }
      },
      x: {
        ticks: {
          font: { size: 10, weight: 'bold' }
        }
      }
    }
  };

  // Ocultar módulo si es rol VISITA
  if (userRole === 'VISITA') {
    return (
      <div className="bg-amber-50 dark:bg-amber-950/40 p-6 sm:p-8 rounded-2xl sm:rounded-3xl border border-amber-200 dark:border-amber-900 text-center max-w-lg mx-auto">
        <Lock className="w-10 h-10 sm:w-12 sm:h-12 text-amber-600 mx-auto mb-3" />
        <h3 className="text-base sm:text-lg font-bold text-amber-900 dark:text-amber-200">Módulo de Diezmos Restringido</h3>
        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
          Su rol actual (Visita - Solo Lectura) no tiene privilegios para consultar o gestionar la liquidación de diezmos congregacionales.
        </p>
      </div>
    );
  }

  const hasActiveFilters = historySearchQuery.trim() !== '' || historySelectedYear !== 'ALL' || historySelectedMonth !== 'ALL' || historyRangeFrom !== '' || historyRangeTo !== '';

  return (
    <div className="space-y-3 sm:space-y-5">

      {/* Header Banner (Azul Institucional, estructura espejo de Ofrendas y Comités) */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 sm:gap-5 p-4 sm:p-6 rounded-2xl sm:rounded-3xl text-white shadow-xl relative overflow-hidden"
        style={{ backgroundImage: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 55%, #3b82f6 100%)', boxShadow: '0 20px 40px -15px rgba(37, 99, 235, 0.30)' }}
      >
        <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 min-w-0">
          <span className="text-[0.625rem] sm:text-[0.6875rem] font-extrabold uppercase tracking-widest text-blue-100 bg-white/15 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full inline-block mb-1 sm:mb-2 backdrop-blur-sm">
            Módulo Contable
          </span>
          <h2 className="text-xl sm:text-3xl font-black text-white mb-0.5 sm:mb-1 tracking-tight truncate">
            Liquidación de Diezmos
          </h2>
          <p className="text-[0.6875rem] sm:text-sm text-blue-100 font-medium opacity-90 truncate">
            Cálculo y distribución del diezmo según normativa
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 relative z-10 px-3.5 py-2 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-sm text-xs font-black text-white shrink-0">
          <Coins className="w-4 h-4 text-blue-100" />
          <span>{getFullMonthName(month)} {year}</span>
        </div>
      </div>

      {/* Selector de Pestañas del Módulo (Azul institucional limpio) */}
      <div className="flex items-center gap-1.5 sm:gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 sm:pb-3 flex-wrap">
        <button
          onClick={() => setActiveTab('calculator')}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-[0.6875rem] sm:text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'calculator'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>{editingTitheId ? '✏️ Editando' : 'Calculadora'}</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-[0.6875rem] sm:text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Historial ({tithes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('chart')}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-[0.6875rem] sm:text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'chart'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Gráficos y Comparativa</span>
        </button>
      </div>

      {/* Pestaña 1: Calculadora Estricta de Diezmos */}
      {activeTab === 'calculator' && (
        <div className="space-y-3 sm:space-y-4 animate-fade-in">
          
          {/* Banner de Modo Edición si está activo */}
          {editingTitheId && (
            <div className="p-3 sm:p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-400 dark:border-amber-600 shadow-md flex flex-wrap items-center justify-between gap-2.5 animate-fade-in">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-xs shadow-sm shrink-0">
                  ✏️
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200">
                    Modo Edición Activo: Liquidación {month}/{year}
                  </h4>
                  <p className="text-[0.65625rem] sm:text-[0.6875rem] font-medium text-amber-800 dark:text-amber-300">
                    Modifica cualquier parámetro y se recalcularán automáticamente los saldos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
              >
                Cancelar Edición
              </button>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-2.5 sm:space-y-3">
            
            {/* 1. Parámetros de Liquidación (Tarjetas proporcionales unificadas) */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-800 shadow-[0_2px_12px_-3px_rgba(37,99,235,0.08)] overflow-hidden">
              <button
                type="button"
                onClick={() => setIsParamsExpanded((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-gradient-to-r from-blue-50/85 via-slate-50/70 to-white dark:from-slate-800/80 dark:to-slate-900 border-b border-blue-100/80 dark:border-slate-800 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-100/90 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                    <Settings className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight">
                    Parámetros de Liquidación
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-blue-200/80 dark:border-slate-700 text-[0.65625rem] font-bold text-blue-700 dark:text-blue-300 shadow-2xs">
                    {getFullMonthName(month)} {year} · {nationalPercentage}% Nac.
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform sm:hidden ${isParamsExpanded ? 'rotate-180' : ''}`} />
                </div>
              </button>

              <div className={`${isParamsExpanded ? 'block' : 'hidden sm:block'} p-2.5 sm:p-3.5`}>
                <div className="grid grid-cols-2 lg:flex lg:items-stretch gap-2 sm:gap-2.5">
                  
                  {/* 1. Mes */}
                  <div className="lg:w-36 xl:w-40 shrink-0 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 hover:bg-blue-50/35 focus-within:bg-white dark:focus-within:bg-slate-800 border border-slate-200/90 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 px-2.5 py-1.5 transition-all">
                    <label className="flex items-center gap-1 text-[0.59375rem] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      <Calendar className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>Mes</span>
                    </label>
                    <select
                      value={month}
                      onChange={(e) => setMonth(e.target.value)}
                      className="w-full bg-transparent text-slate-900 dark:text-white font-black text-xs sm:text-[0.8125rem] outline-none cursor-pointer"
                    >
                      <option value="01">Enero</option>
                      <option value="02">Febrero</option>
                      <option value="03">Marzo</option>
                      <option value="04">Abril</option>
                      <option value="05">Mayo</option>
                      <option value="06">Junio</option>
                      <option value="07">Julio</option>
                      <option value="08">Agosto</option>
                      <option value="09">Septiembre</option>
                      <option value="10">Octubre</option>
                      <option value="11">Noviembre</option>
                      <option value="12">Diciembre</option>
                    </select>
                  </div>

                  {/* 2. Año */}
                  <div className="lg:w-24 shrink-0 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 hover:bg-blue-50/35 focus-within:bg-white dark:focus-within:bg-slate-800 border border-slate-200/90 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 px-2.5 py-1.5 transition-all">
                    <label className="flex items-center gap-1 text-[0.59375rem] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      <Calendar className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>Año</span>
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      required
                      className="w-full bg-transparent text-slate-900 dark:text-white font-black text-xs sm:text-[0.8125rem] outline-none tabular-nums"
                    />
                  </div>

                  {/* 3. Pastor Titular */}
                  <div className="col-span-2 lg:flex-1 lg:min-w-0 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 hover:bg-blue-50/35 focus-within:bg-white dark:focus-within:bg-slate-800 border border-slate-200/90 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 px-2.5 py-1.5 transition-all">
                    <label className="flex items-center gap-1 text-[0.59375rem] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      <UserCheck className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>Pastor Titular</span>
                    </label>
                    <input
                      type="text"
                      value={pastorName}
                      onChange={(e) => setPastorName(e.target.value)}
                      required
                      placeholder="Nombre del pastor"
                      className="w-full bg-transparent text-slate-900 dark:text-white font-bold text-xs sm:text-[0.8125rem] outline-none"
                    />
                  </div>

                  {/* 4. SMLV Vigente */}
                  <div className="lg:w-44 shrink-0 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 hover:bg-blue-50/35 focus-within:bg-white dark:focus-within:bg-slate-800 border border-slate-200/90 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 px-2.5 py-1.5 transition-all">
                    <label className="flex items-center justify-between gap-1 text-[0.59375rem] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      <span className="flex items-center gap-1 truncate">
                        <Coins className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>SMLV Vigente</span>
                      </span>
                      <Pencil className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatCurrency(smlv)}
                      onChange={(e) => {
                        const num = parseInt(e.target.value.replace(/\D/g, ''), 10) || 0;
                        setSmlv(num);
                      }}
                      className="w-full bg-transparent text-slate-900 dark:text-white font-black text-xs sm:text-[0.8125rem] outline-none tabular-nums"
                    />
                  </div>

                  {/* 5. % Tesorería Nacional */}
                  <div className="lg:w-36 shrink-0 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 hover:bg-blue-50/35 focus-within:bg-white dark:focus-within:bg-slate-800 border border-slate-200/90 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 px-2.5 py-1.5 transition-all">
                    <label className="flex items-center gap-1 text-[0.59375rem] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      <Percent className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="truncate">Tesorería Nac.</span>
                    </label>
                    <div className="flex items-center justify-between gap-1.5">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min="0"
                        max="100"
                        value={nationalPercentage}
                        onChange={(e) => setNationalPercentage(Number(e.target.value) || 0)}
                        className="w-14 bg-transparent text-slate-900 dark:text-white font-black text-xs sm:text-[0.8125rem] outline-none tabular-nums"
                      />
                      <span className="px-2 py-0.5 rounded-md bg-blue-100/80 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-black text-[0.6875rem] border border-blue-200/70 dark:border-blue-800 shrink-0">
                        %
                      </span>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* 2. Bloque Principal de Cálculo: Bruto + Desglose Contable + Donación Pastor */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3.5 items-stretch">
              
              {/* Tarjeta Destacada: Diezmo Bruto Recaudado (Mismo azul vibrante del banner superior) */}
              <div
                className="order-1 lg:col-span-5 p-3.5 sm:p-4 rounded-2xl text-white shadow-lg shadow-blue-600/20 flex flex-col justify-between gap-2.5"
                style={{ backgroundImage: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 60%, #3b82f6 100%)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Coins className="w-4 h-4 text-white/95 shrink-0" />
                    <h4 className="text-xs sm:text-sm font-black text-white tracking-tight truncate">
                      Diezmo Bruto Recaudado
                    </h4>
                  </div>
                  <span className="text-[0.625rem] font-bold bg-white/20 text-white px-2.5 py-0.5 rounded-full shrink-0 border border-white/30">
                    100% Base
                  </span>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  value={grossTithe ? formatCurrency(grossTithe) : ''}
                  onChange={(e) => {
                    const num = parseInt(e.target.value.replace(/\D/g, ''), 10) || 0;
                    setGrossTithe(num);
                  }}
                  placeholder="$ 0"
                  className="w-full px-3.5 py-2.5 sm:py-3 rounded-xl bg-white text-slate-950 font-black text-lg sm:text-2xl tracking-tight ring-2 ring-white/35 focus:ring-white outline-none shadow-md tabular-nums"
                />
              </div>

              {/* Lista Estructurada de 4 Conceptos Calculados */}
              <div className="order-2 lg:col-span-7 lg:row-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.06)] divide-y divide-slate-100 dark:divide-slate-800 flex flex-col justify-between overflow-hidden">
                
                {/* Fila 1: Envío Tesorería Nacional */}
                <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        Envío Tesorería Nacional
                      </p>
                      <p className="text-[0.625rem] text-slate-500 dark:text-slate-400 truncate">
                        {nationalPercentage}% del diezmo bruto
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 sm:py-1.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-800/60 font-black text-xs sm:text-sm tabular-nums shrink-0">
                    {formatCurrency(nationalTreasury)}
                  </span>
                </div>

                {/* Fila 2: Neto */}
                <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Coins className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        Neto
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 sm:py-1.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 border border-blue-200/70 dark:border-blue-800/60 font-black text-xs sm:text-sm tabular-nums shrink-0">
                    {formatCurrency(netIncome)}
                  </span>
                </div>

                {/* Fila 3: Punto Porcentual */}
                <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center font-black text-xs shrink-0">
                      %
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          Punto Porcentual
                        </p>
                        {isPointManuallyEdited && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsPointManuallyEdited(false);
                              setCorrectedPointInput('');
                            }}
                            className="text-[0.59375rem] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800 cursor-pointer"
                            title="Restablecer al punto calculado automático"
                          >
                            ↺ Auto ({calculatedPoint.toFixed(3)})
                          </button>
                        )}
                      </div>
                      <p className="text-[0.625rem] text-slate-500 dark:text-slate-400 truncate">
                        Neto ÷ SMLV
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/75 dark:border-amber-800/60 rounded-xl px-2.5 py-1 shrink-0">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.001"
                      value={isPointManuallyEdited ? correctedPointInput : (calculatedPoint ? calculatedPoint.toFixed(3) : '0')}
                      onChange={(e) => {
                        setIsPointManuallyEdited(true);
                        setCorrectedPointInput(e.target.value);
                      }}
                      className="w-14 sm:w-16 bg-transparent font-black text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-mono text-right outline-none tabular-nums"
                      placeholder={calculatedPoint.toFixed(3)}
                    />
                    <span className="font-mono font-bold text-[0.625rem] sm:text-xs text-amber-700 dark:text-amber-300 ml-1">
                      %
                    </span>
                  </div>
                </div>

                {/* Fila 4: Aporte del Pastor al Fondo Local */}
                <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Coins className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        Aporte del Pastor al Fondo Local
                      </p>
                      <p className="text-[0.625rem] text-slate-500 dark:text-slate-400 truncate">
                        Neto × {activeCorrectedPoint.toFixed(3)}%
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 sm:py-1.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 font-black text-xs sm:text-sm tabular-nums shrink-0">
                    {formatCurrency(localFundAport)}
                  </span>
                </div>

              </div>

              {/* Tarjeta Destacada: Donación Pastor */}
              <div className="order-3 lg:col-span-5 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-blue-50/90 via-white to-white dark:from-blue-950/40 dark:to-slate-900 border border-blue-200/90 dark:border-blue-800/70 shadow-[0_2px_12px_-3px_rgba(37,99,235,0.10)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-100/90 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 flex items-center justify-center shrink-0">
                    <UserCheck className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                      Donación Pastor
                    </h4>
                    <p className="text-[0.625rem] text-slate-500 dark:text-slate-400 truncate">
                      Neto - Aporte Fondo Local
                    </p>
                  </div>
                </div>
                <span className="px-3.5 py-2 rounded-xl bg-white dark:bg-blue-950/70 border border-blue-200/90 dark:border-blue-800 text-lg sm:text-2xl font-black text-blue-700 dark:text-blue-200 tracking-tight text-right tabular-nums shrink-0 shadow-xs">
                  {formatCurrency(pastorAllocation)}
                </span>
              </div>

            </div>

            {/* 3. Resumen Oficial de la Liquidación (Cuadros luminosos con borde superior semántico) */}
            <div 
              className="p-3.5 sm:p-4 rounded-2xl text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ backgroundImage: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #1d4ed8 100%)', border: '1px solid rgba(147, 197, 253, 0.25)', boxShadow: '0 14px 30px -12px rgba(30, 58, 138, 0.45)' }}
            >
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-white leading-tight">
                    Resumen Oficial de la Liquidación
                  </h4>
                  <p className="text-[0.625rem] text-sky-100 font-medium">
                    {getFullMonthName(month)} / {year} · {pastorName || 'Pastor Titular'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 flex-1 text-left">
                <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900/95 border border-white/90 dark:border-slate-700 border-t-2 border-t-blue-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400 block">Bruto</span>
                  <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tabular-nums">{formatCurrency(grossTithe)}</span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900/95 border border-white/90 dark:border-slate-700 border-t-2 border-t-indigo-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase tracking-wide text-indigo-700 dark:text-indigo-300 block">Envío {nationalPercentage}%</span>
                  <span className="text-xs sm:text-sm font-black text-indigo-900 dark:text-indigo-200 tabular-nums">{formatCurrency(nationalTreasury)}</span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900/95 border border-white/90 dark:border-slate-700 border-t-2 border-t-amber-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300 block">Aporte Fondo Local</span>
                  <span className="text-xs sm:text-sm font-black text-amber-800 dark:text-amber-200 tabular-nums">{formatCurrency(localFundAport)}</span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/85 border border-emerald-200 dark:border-emerald-700 border-t-2 border-t-emerald-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300 block">Donación Pastor</span>
                  <span className="text-xs sm:text-sm font-black text-emerald-800 dark:text-emerald-200 tabular-nums">{formatCurrency(pastorAllocation)}</span>
                </div>
              </div>
            </div>

            {/* 4. Botones de Acción */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1">
              <div className="order-2 sm:order-1 grid grid-cols-3 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    shareTitheWhatsApp({
                      date: getTodayDateString(),
                      month,
                      year,
                      grossTithe,
                      nationalPercentage,
                      nationalTreasury,
                      localFundAport,
                      netIncome,
                      correctedPoint: activeCorrectedPoint,
                      pastorAllocation
                    }, pastorName, congregationName);
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                  title="Compartir Comprobante por WhatsApp"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    printOfficialReceipt({
                      title: 'Comprobante de Liquidación de Diezmos',
                      subtitle: `Período: ${month}/${year}`,
                      congregationName: congregationName || 'Gestión Local',
                      date: formatDate(getTodayDateString()),
                      totalLabel: 'Donación Pastor',
                      details: [
                        { label: 'Pastor Titular', value: pastorName || 'Pastor' },
                        { label: 'Diezmo Bruto Recaudado', value: formatCurrency(grossTithe) },
                        { label: `Fondo Nacional (${nationalPercentage}%)`, value: formatCurrency(nationalTreasury), color: '#7c3aed' },
                        { label: 'Neto', value: formatCurrency(netIncome), color: '#1e3a8a' },
                        { label: 'Aporte del Pastor al Fondo Local', value: formatCurrency(localFundAport), color: '#ea580c' },
                        { label: 'Porcentaje Aporte Fondo Local', value: `${activeCorrectedPoint}%` }
                      ],
                      total: formatCurrency(pastorAllocation),
                      signatures: [
                        { name: pastorName || 'Pastor', role: 'Pastor Titular' },
                        { name: 'Tesorero(a)', role: 'Tesorería Local' }
                      ]
                    });
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs border border-slate-300 dark:border-slate-700 transition-all cursor-pointer"
                  title="Imprimir Comprobante Oficial"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>Imprimir</span>
                </button>

                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-300 dark:border-slate-700 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{editingTitheId ? 'Cancelar' : 'Limpiar'}</span>
                </button>
              </div>

              <button
                type="submit"
                className="order-1 sm:order-2 w-full sm:w-auto justify-center px-5 py-3 sm:py-2.5 sm:px-7 rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 text-white font-black text-sm shadow-lg shadow-blue-600/25 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
              >
                <Calculator className="w-4 h-4 shrink-0" />
                <span>{editingTitheId ? 'Guardar Cambios' : 'Registrar Liquidación'}</span>
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Pestaña 2: Historial */}
      {activeTab === 'history' && (
        <div className="space-y-3 sm:space-y-4 animate-fade-in">

          {/* Tarjeta Resumen Destacada del Último Mes Liquidado (Mismo estilo ejecutivo azul profundo) */}
          {latestTithe && (
            <div
              className="p-3.5 sm:p-5 rounded-2xl text-white shadow-lg space-y-3"
              style={{ backgroundImage: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #1d4ed8 100%)', border: '1px solid rgba(147, 197, 253, 0.28)', boxShadow: '0 14px 30px -12px rgba(30, 58, 138, 0.45)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 border border-white/20 text-sky-200 flex items-center justify-center shadow-sm shrink-0">
                    <CheckCircle2 className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[0.625rem] font-black uppercase tracking-wider text-sky-200 bg-white/15 border border-white/20 px-2.5 py-0.5 rounded-full">
                        Último Mes Liquidado
                      </span>
                      <span className="text-xs sm:text-base font-black text-white">
                        {getFullMonthName(latestTithe.month)} de {latestTithe.year}
                      </span>
                    </div>
                    <p className="text-[0.65625rem] sm:text-xs text-blue-200 font-medium mt-0.5">
                      Pastor Titular: <strong className="text-white">{latestTithe.pastorName || latestTithe.balanceGroup || pastorName || 'Pastor'}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => shareTitheWhatsApp(latestTithe, latestTithe.pastorName || pastorName, congregationName)}
                    className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[0.6875rem] font-bold flex items-center gap-1 shadow-sm cursor-pointer transition-all"
                    title="Compartir último mes por WhatsApp"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      printOfficialReceipt({
                        title: 'Comprobante de Liquidación de Diezmos',
                        subtitle: `Período: ${String(latestTithe.month).padStart(2, '0')}/${latestTithe.year}`,
                        congregationName: congregationName || 'Gestión Local',
                        date: formatDate(latestTithe.date || getTodayDateString()),
                        totalLabel: 'Donación Pastor',
                        details: [
                          { label: 'Pastor Titular', value: latestTithe.pastorName || pastorName || 'Pastor' },
                          { label: 'Diezmo Bruto Recaudado', value: formatCurrency(latestTithe.grossTithe ?? latestTithe.grossIncome ?? 0) },
                          { label: `Fondo Nacional (${latestTithe.nationalPercentage || 21}%)`, value: formatCurrency(latestTithe.nationalTreasury ?? latestTithe.nationalShare ?? 0), color: '#7c3aed' },
                          { label: 'Neto', value: formatCurrency(latestTithe.netIncome || 0), color: '#1e3a8a' },
                          { label: 'Aporte del Pastor al Fondo Local', value: formatCurrency(latestTithe.localFundAport || 0), color: '#ea580c' },
                          { label: 'Porcentaje Aporte Fondo Local', value: `${latestTithe.correctedPoint ?? latestTithe.pastorAllocationPercentage ?? 0}%` }
                        ],
                        total: formatCurrency(latestTithe.pastorAllocation || 0),
                        signatures: [
                          { name: latestTithe.pastorName || pastorName || 'Pastor', role: 'Pastor Titular' },
                          { name: 'Tesorero(a)', role: 'Tesorería Local' }
                        ]
                      });
                    }}
                    className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[0.6875rem] font-bold flex items-center gap-1 cursor-pointer transition-all"
                    title="Imprimir comprobante del último mes"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Imprimir</span>
                  </button>
                  {userRole === 'ADMIN' && (
                    <button
                      type="button"
                      onClick={() => handleStartEdit(latestTithe)}
                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-900 text-[0.6875rem] font-black flex items-center gap-1 shadow-sm cursor-pointer transition-all"
                      title="Editar último mes"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Editar</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/95 border border-white/90 dark:border-slate-700 border-t-2 border-t-blue-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase text-slate-500 dark:text-slate-400 block">Diezmo Bruto</span>
                  <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(latestTithe.grossTithe ?? latestTithe.grossIncome ?? 0)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/95 border border-white/90 dark:border-slate-700 border-t-2 border-t-indigo-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase text-indigo-700 dark:text-indigo-300 block">
                    Tesorería Nac. ({latestTithe.nationalPercentage || 21}%)
                  </span>
                  <span className="text-xs sm:text-sm font-black text-indigo-900 dark:text-indigo-200 tabular-nums">
                    {formatCurrency(latestTithe.nationalTreasury ?? latestTithe.nationalShare ?? 0)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/95 border border-white/90 dark:border-slate-700 border-t-2 border-t-sky-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase text-blue-700 dark:text-blue-300 block">Neto</span>
                  <span className="text-xs sm:text-sm font-black text-blue-900 dark:text-blue-200 tabular-nums">
                    {formatCurrency(latestTithe.netIncome || 0)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/95 border border-white/90 dark:border-slate-700 border-t-2 border-t-amber-500 shadow-sm">
                  <span className="text-[0.59375rem] font-extrabold uppercase text-amber-700 dark:text-amber-300 block">
                    Aporte Fondo Local ({latestTithe.correctedPoint ?? latestTithe.pastorAllocationPercentage ?? 0} pts)
                  </span>
                  <span className="text-xs sm:text-sm font-black text-amber-800 dark:text-amber-200 tabular-nums">
                    {formatCurrency(latestTithe.localFundAport || 0)}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/85 border border-emerald-200 dark:border-emerald-700 border-t-2 border-t-emerald-500 shadow-sm flex sm:block items-center justify-between">
                  <span className="text-[0.59375rem] font-extrabold uppercase text-emerald-700 dark:text-emerald-300 block">Donación Pastor</span>
                  <span className="text-sm sm:text-base font-black text-emerald-800 dark:text-emerald-200 tabular-nums">
                    {formatCurrency(latestTithe.pastorAllocation || 0)}
                  </span>
                </div>
              </div>
            </div>
          )}
          
          {/* Tarjetas Compactas de Totales y Promedios (Uniformes y sin saturación) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2">
            
            {/* 1. Diezmo Bruto Total */}
            <div className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-blue-900/60 border-t-2 border-t-blue-600 flex flex-col justify-between shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[0.5625rem] sm:text-[0.59375rem] font-extrabold text-blue-800 dark:text-blue-200 uppercase tracking-tight flex items-center gap-1 truncate">
                  <Coins className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                  Total Bruto
                </span>
                <span className="text-[0.6875rem] sm:text-xs font-black text-slate-900 dark:text-white shrink-0">
                  {formatCurrency(totalFilteredGross)}
                </span>
              </div>
              <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[0.5625rem] font-bold text-slate-500 dark:text-slate-400">
                <span>Prom/mes:</span>
                <span>{formatCurrency(avgFilteredGross)}</span>
              </div>
            </div>

            {/* 2. Tesorería Nacional */}
            <div className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-2 border-t-slate-400 flex flex-col justify-between shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[0.5625rem] sm:text-[0.59375rem] font-extrabold text-slate-700 dark:text-slate-200 uppercase tracking-tight flex items-center gap-1 truncate">
                  <Building2 className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                  Tesor. Nac.
                </span>
                <span className="text-[0.6875rem] sm:text-xs font-black text-slate-800 dark:text-slate-200 shrink-0">
                  {formatCurrency(totalFilteredNational)}
                </span>
              </div>
              <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[0.5625rem] font-bold text-slate-500 dark:text-slate-400">
                <span>Prom/mes:</span>
                <span>{formatCurrency(avgFilteredNational)}</span>
              </div>
            </div>

            {/* 3. Aporte Fondo Local */}
            <div className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-2 border-t-slate-400 flex flex-col justify-between shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[0.5625rem] sm:text-[0.59375rem] font-extrabold text-slate-700 dark:text-slate-200 uppercase tracking-tight truncate">
                  🏛️ Aporte Fondo Local
                </span>
                <span className="text-[0.6875rem] sm:text-xs font-black text-slate-900 dark:text-white shrink-0">
                  {formatCurrency(totalFilteredLocalFund)}
                </span>
              </div>
              <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[0.5625rem] font-bold text-slate-500 dark:text-slate-400">
                <span>Prom/mes:</span>
                <span>{formatCurrency(avgFilteredLocalFund)}</span>
              </div>
            </div>

            {/* 4. Donación Pastor */}
            <div className="px-2.5 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200/80 dark:border-blue-800/70 border-t-2 border-t-blue-600 flex flex-col justify-between shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[0.5625rem] sm:text-[0.59375rem] font-extrabold text-blue-800 dark:text-blue-200 uppercase tracking-tight flex items-center gap-1 truncate">
                  <UserCheck className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                  Donación Pastor
                </span>
                <span className="text-[0.6875rem] sm:text-xs font-black text-blue-800 dark:text-blue-200 shrink-0">
                  {formatCurrency(totalFilteredPastor)}
                </span>
              </div>
              <div className="pt-1 mt-1 border-t border-blue-200/60 dark:border-blue-800/50 flex justify-between items-center text-[0.5625rem] font-bold text-blue-700 dark:text-blue-300">
                <span>Prom/mes:</span>
                <span>{formatCurrency(avgFilteredPastor)}</span>
              </div>
            </div>

          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-blue-200/70 dark:border-slate-800 shadow-sm space-y-3 sm:space-y-4">
            
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2">
                  <History className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                  Historial ({getHistoryPeriodLabel()})
                </h2>
                <p className="text-[0.6875rem] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                  Consulta, audita y edita las liquidaciones mensuales con cálculo automático de totales y promedios en vivo
                </p>
              </div>
            </div>

            {/* Barra de Filtros de Historial: Búsqueda, Año, Mes, Rango de Meses y Exportaciones */}
            <div className="space-y-2.5 sm:space-y-3 p-2.5 sm:p-4 rounded-2xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/50 shadow-xs">
              
              <div className="flex items-center justify-between pb-1 border-b border-blue-100 dark:border-blue-900/40">
                <span className="text-[0.625rem] sm:text-[0.6875rem] font-black text-blue-950 dark:text-blue-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Filter className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 dark:text-blue-400" />
                  Filtros Disponibles
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistorySearchQuery('');
                      setHistorySelectedYear('ALL');
                      setHistorySelectedMonth('ALL');
                      setHistoryRangeFrom('');
                      setHistoryRangeTo('');
                    }}
                    className="flex items-center gap-1 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-rose-800 dark:text-rose-300 font-black text-[0.625rem] sm:text-[0.6875rem] transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Limpiar</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
                {/* 1. Buscar */}
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[0.625rem] font-black text-slate-700 dark:text-slate-300 uppercase mb-0.5 sm:mb-1">Buscar</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Pastor, valor o fecha..."
                      value={historySearchQuery}
                      onChange={(e) => setHistorySearchQuery(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 sm:py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                {/* 2. Filtro por Año */}
                <div>
                  <label className="block text-[0.625rem] font-black text-slate-700 dark:text-slate-300 uppercase mb-0.5 sm:mb-1">Año</label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={historySelectedYear}
                      onChange={(e) => {
                        setHistorySelectedYear(e.target.value);
                        if (e.target.value !== 'ALL') {
                          setHistoryRangeFrom('');
                          setHistoryRangeTo('');
                        }
                      }}
                      className="w-full pl-8 pr-2 py-1.5 sm:py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="ALL">Todos</option>
                      {availableYears.map(y => (
                        <option key={y} value={y}>Año {y}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3. Filtro por Mes */}
                <div>
                  <label className="block text-[0.625rem] font-black text-slate-700 dark:text-slate-300 uppercase mb-0.5 sm:mb-1">Mes</label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={historySelectedMonth}
                      onChange={(e) => {
                        setHistorySelectedMonth(e.target.value);
                        if (e.target.value !== 'ALL') {
                          setHistoryRangeFrom('');
                          setHistoryRangeTo('');
                        }
                      }}
                      className="w-full pl-8 pr-2 py-1.5 sm:py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="ALL">Todos</option>
                      <option value="01">01 - Enero</option>
                      <option value="02">02 - Febrero</option>
                      <option value="03">03 - Marzo</option>
                      <option value="04">04 - Abril</option>
                      <option value="05">05 - Mayo</option>
                      <option value="06">06 - Junio</option>
                      <option value="07">07 - Julio</option>
                      <option value="08">08 - Agosto</option>
                      <option value="09">09 - Septiembre</option>
                      <option value="10">10 - Octubre</option>
                      <option value="11">11 - Noviembre</option>
                      <option value="12">12 - Diciembre</option>
                    </select>
                  </div>
                </div>

                {/* 4. Filtro por Rango: Desde (Mes/Año) */}
                <div>
                  <label className="block text-[0.625rem] font-black text-blue-900 dark:text-blue-300 uppercase mb-0.5 sm:mb-1">
                    Desde (Mes/Año)
                  </label>
                  <input
                    type="month"
                    value={historyRangeFrom}
                    onChange={(e) => {
                      setHistoryRangeFrom(e.target.value);
                      if (e.target.value) {
                        setHistorySelectedYear('ALL');
                        setHistorySelectedMonth('ALL');
                      }
                    }}
                    className="w-full px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                {/* 5. Filtro por Rango: Hasta (Mes/Año) */}
                <div>
                  <label className="block text-[0.625rem] font-black text-blue-900 dark:text-blue-300 uppercase mb-0.5 sm:mb-1">
                    Hasta (Mes/Año)
                  </label>
                  <input
                    type="month"
                    value={historyRangeTo}
                    onChange={(e) => {
                      setHistoryRangeTo(e.target.value);
                      if (e.target.value) {
                        setHistorySelectedYear('ALL');
                        setHistorySelectedMonth('ALL');
                      }
                    }}
                    className="w-full px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Barra de Acciones de Exportación */}
              <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 pt-2 border-t border-blue-100 dark:border-blue-900/40">
                {/* 1. Botón Exportar PDF (Elegante y sin firmas) */}
                <button
                  type="button"
                  onClick={() => {
                    printFilteredTithesReport({
                      congregationName,
                      pastorName,
                      period: getHistoryPeriodLabel(),
                      tithes: filteredTithes,
                      totals: {
                        grossIncome: totalFilteredGross,
                        nationalShare: totalFilteredNational,
                        netIncome: totalFilteredNet,
                        localFundAport: totalFilteredLocalFund,
                        pastorAllocation: totalFilteredPastor
                      },
                      averages: {
                        avgGross: avgFilteredGross,
                        avgNational: avgFilteredNational,
                        avgNet: avgFilteredNet,
                        avgLocal: avgFilteredLocalFund,
                        avgPastor: avgFilteredPastor
                      }
                    });
                  }}
                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-[0.6875rem] sm:text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
                  title="Exportar Reporte a PDF con Totales y Promedios (Sin firmas)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>

                {/* 2. Botón Exportar Excel (.xlsx con totales y promedios) */}
                <button
                  type="button"
                  onClick={() => {
                    exportTithesToExcel({
                      tithes: filteredTithes,
                      pastorName,
                      period: getHistoryPeriodLabel(),
                      congregationName,
                      fileName: `Liquidacion_Diezmos_${getHistoryPeriodLabel().replace(/[^a-zA-Z0-9_-]/g, '_')}`
                    });
                  }}
                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[0.6875rem] sm:text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
                  title="Exportar a Libro de Excel (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>

                {/* 3. Compartir por WhatsApp */}
                <button
                  type="button"
                  onClick={() => {
                    shareTithesHistoryWhatsApp({
                      congregationName,
                      pastorName,
                      period: getHistoryPeriodLabel(),
                      tithes: filteredTithes,
                      totals: {
                        grossIncome: totalFilteredGross,
                        nationalShare: totalFilteredNational,
                        netIncome: totalFilteredNet,
                        localFundAport: totalFilteredLocalFund,
                        pastorAllocation: totalFilteredPastor
                      },
                      averages: {
                        avgGross: avgFilteredGross,
                        avgNational: avgFilteredNational,
                        avgNet: avgFilteredNet,
                        avgLocal: avgFilteredLocalFund,
                        avgPastor: avgFilteredPastor
                      }
                    });
                  }}
                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-bold text-[0.6875rem] sm:text-xs border border-emerald-300 dark:border-emerald-800 transition-all cursor-pointer"
                  title="Compartir resumen por WhatsApp"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">WhatsApp</span>
                </button>

                {/* 4. Copiar Texto del Resumen */}
                <button
                  type="button"
                  onClick={() => {
                    copyTithesHistoryText({
                      congregationName,
                      pastorName,
                      period: getHistoryPeriodLabel(),
                      tithes: filteredTithes,
                      totals: {
                        grossIncome: totalFilteredGross,
                        nationalShare: totalFilteredNational,
                        netIncome: totalFilteredNet,
                        localFundAport: totalFilteredLocalFund,
                        pastorAllocation: totalFilteredPastor
                      },
                      averages: {
                        avgGross: avgFilteredGross,
                        avgNational: avgFilteredNational,
                        avgNet: avgFilteredNet,
                        avgLocal: avgFilteredLocalFund,
                        avgPastor: avgFilteredPastor
                      }
                    });
                  }}
                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[0.6875rem] sm:text-xs border border-slate-300 dark:border-slate-700 transition-all cursor-pointer"
                  title="Copiar texto resumen al portapapeles"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copiar</span>
                </button>
              </div>

            </div>

            {filteredTithes.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-slate-200 dark:border-slate-800">
                No se encontraron diezmos liquidados con los filtros seleccionados.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-blue-200/80 dark:border-slate-800 shadow-sm">
                <table className="w-full text-left text-[0.6875rem] sm:text-xs whitespace-nowrap">
                  <thead>
                    <tr className="bg-blue-50/85 dark:bg-blue-950/60 border-b-2 border-blue-200/80 dark:border-blue-800/80 text-blue-950 dark:text-blue-200 font-black uppercase text-[0.625rem] sm:text-[0.6875rem] tracking-wider">
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5">Mes/Año</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5">Pastor</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5 text-right">Diezmo Bruto</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5 text-right">Tesor. Nac.</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5 text-right">Neto</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5 text-center">Puntos</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5 text-right">Aporte Fondo Local</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5 text-right">Donación Pastor</th>
                      <th className="py-2 px-2 sm:py-3 sm:px-3.5 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 font-medium">
                    {filteredTithes.map((t) => (
                      <tr key={t.id} className="hover:bg-blue-50/35 dark:hover:bg-blue-950/20 transition-colors">
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 font-black text-slate-900 dark:text-white">
                          {String(t.month).padStart(2, '0')}/{t.year}
                        </td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 font-bold text-slate-800 dark:text-slate-200">{t.pastorName || t.balanceGroup || pastorName || 'Pastor'}</td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 text-right font-black text-slate-900 dark:text-white">{formatCurrency(t.grossTithe ?? t.grossIncome ?? 0)}</td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 text-right font-bold text-slate-700 dark:text-slate-300">{formatCurrency(t.nationalTreasury ?? t.nationalShare ?? 0)}</td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 text-right font-black text-blue-900 dark:text-blue-200">{formatCurrency(t.netIncome || 0)}</td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 text-center">
                          <span className="inline-block px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-mono font-black text-[0.625rem]">
                            {t.correctedPoint ?? t.pastorAllocationPercentage ?? 0} pts
                          </span>
                        </td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 text-right font-bold text-slate-700 dark:text-slate-300">{formatCurrency(t.localFundAport || 0)}</td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 text-right font-black text-blue-700 dark:text-blue-400 text-xs sm:text-sm">{formatCurrency(t.pastorAllocation || 0)}</td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => shareTitheWhatsApp(t, t.pastorName || pastorName, congregationName)}
                              className="text-emerald-600 hover:text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 p-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 transition-all hover:scale-105 cursor-pointer"
                              title="Compartir por WhatsApp"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => {
                                printOfficialReceipt({
                                  title: 'Comprobante de Liquidación de Diezmos',
                                  subtitle: `Período: ${t.month}/${t.year}`,
                                  congregationName: congregationName || 'Gestión Local',
                                  date: formatDate(t.date || getTodayDateString()),
                                  totalLabel: 'Donación Pastor',
                                  details: [
                                    { label: 'Pastor Titular', value: t.pastorName || pastorName || 'Pastor' },
                                    { label: 'Diezmo Bruto Recaudado', value: formatCurrency(t.grossTithe ?? t.grossIncome ?? 0) },
                                    { label: `Fondo Nacional (${t.nationalPercentage || 21}%)`, value: formatCurrency(t.nationalTreasury ?? t.nationalShare ?? 0), color: '#7c3aed' },
                                    { label: 'Neto', value: formatCurrency(t.netIncome || 0), color: '#1e3a8a' },
                                    { label: 'Aporte del Pastor al Fondo Local', value: formatCurrency(t.localFundAport || 0), color: '#ea580c' },
                                    { label: 'Porcentaje Aporte Fondo Local', value: `${t.correctedPoint ?? t.pastorAllocationPercentage ?? 0}%` }
                                  ],
                                  total: formatCurrency(t.pastorAllocation || 0),
                                  signatures: [
                                    { name: t.pastorName || pastorName || 'Pastor', role: 'Pastor Titular' },
                                    { name: 'Tesorero(a)', role: 'Tesorería Local' }
                                  ]
                                });
                              }}
                              className="text-slate-600 dark:text-slate-300 hover:text-slate-900 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 transition-all hover:scale-105 cursor-pointer"
                              title="Imprimir Recibo"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {userRole === 'ADMIN' && (
                              <button
                                onClick={() => handleStartEdit(t)}
                                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 bg-blue-50 dark:bg-blue-950/60 p-1.5 rounded-lg border border-blue-200/60 dark:border-blue-900/60 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                title="Editar liquidación"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {userRole === 'ADMIN' && onDeleteTithe && (
                              <button
                                onClick={() => {
                                  if(window.confirm(`¿Estás seguro de eliminar la liquidación de diezmo de ${t.month}/${t.year}?`)) {
                                    onDeleteTithe(t);
                                  }
                                }}
                                className="text-rose-600 hover:text-rose-800 bg-rose-50 dark:bg-rose-950/60 p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                title="Eliminar liquidación"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  
                  {/* Fila de Totales y Fila de Promedios (Limpios en Azul y Neutro) */}
                  <tfoot>
                    {/* FILA 1: TOTALES */}
                    <tr className="bg-blue-100/75 dark:bg-blue-950/80 border-t-2 border-blue-300 dark:border-blue-700 text-slate-900 dark:text-white font-black text-[0.625rem] sm:text-[0.6875rem]">
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 uppercase tracking-tight font-black text-blue-950 dark:text-blue-200">
                        TOTAL ({count})
                      </td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 font-bold text-slate-400 dark:text-slate-500 text-center">-</td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 text-right font-black text-slate-950 dark:text-white">{formatCurrency(totalFilteredGross)}</td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 text-right font-black text-slate-800 dark:text-slate-200">{formatCurrency(totalFilteredNational)}</td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 text-right font-black text-blue-950 dark:text-blue-100">{formatCurrency(totalFilteredNet)}</td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 text-center font-bold text-slate-400 dark:text-slate-500">-</td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 text-right font-black text-slate-800 dark:text-slate-200">{formatCurrency(totalFilteredLocalFund)}</td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 text-right font-black text-blue-700 dark:text-blue-300">{formatCurrency(totalFilteredPastor)}</td>
                      <td className="py-1.5 px-2 sm:py-2 sm:px-3.5 text-center text-slate-400 dark:text-slate-500">-</td>
                    </tr>

                    {/* FILA 2: PROMEDIOS CALCULADOS */}
                    <tr className="bg-blue-50/60 dark:bg-blue-900/40 border-t border-blue-200 dark:border-blue-800 text-slate-900 dark:text-blue-100 font-bold text-[0.625rem] sm:text-[0.65625rem]">
                      <td className="py-1.5 px-2 sm:px-3.5 uppercase tracking-tight font-extrabold text-blue-900 dark:text-blue-300 flex items-center gap-1">
                        <BarChart3 className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>PROMEDIO</span>
                      </td>
                      <td className="py-1.5 px-2 sm:px-3.5 font-bold text-slate-400 dark:text-slate-500 text-center">-</td>
                      <td className="py-1.5 px-2 sm:px-3.5 text-right font-bold text-slate-900 dark:text-slate-100">{formatCurrency(avgFilteredGross)}</td>
                      <td className="py-1.5 px-2 sm:px-3.5 text-right font-bold text-slate-700 dark:text-slate-300">{formatCurrency(avgFilteredNational)}</td>
                      <td className="py-1.5 px-2 sm:px-3.5 text-right font-bold text-blue-900 dark:text-blue-200">{formatCurrency(avgFilteredNet)}</td>
                      <td className="py-1.5 px-2 sm:px-3.5 text-center font-bold text-slate-400 dark:text-slate-500">-</td>
                      <td className="py-1.5 px-2 sm:px-3.5 text-right font-bold text-slate-800 dark:text-slate-200">{formatCurrency(avgFilteredLocalFund)}</td>
                      <td className="py-1.5 px-2 sm:px-3.5 text-right font-bold text-blue-700 dark:text-blue-300">{formatCurrency(avgFilteredPastor)}</td>
                      <td className="py-1.5 px-2 sm:px-3.5 text-center text-slate-400 dark:text-slate-500">-</td>
                    </tr>
                  </tfoot>

                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pestaña 3: Gráfico y Resumen Anual / Rango de Meses */}
      {activeTab === 'chart' && (
        <div className="space-y-3 sm:space-y-5 animate-fade-in">
          
          {/* Selector de Período del Gráfico y Botones de Exportación */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-blue-900/60 shadow-sm">
            <div>
              <h3 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                Evolución y Comparativa ({getChartPeriodLabel()})
              </h3>
              <p className="text-[0.6875rem] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Compara el año actual contra el año anterior según el avance del tiempo y analiza la evolución por rango de meses
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 w-full sm:w-auto">
              {/* Selector por Año */}
              <div className="flex items-center gap-1">
                <span className="text-[0.6875rem] sm:text-xs font-bold text-slate-600 dark:text-slate-300">Año:</span>
                <select
                  value={chartYear}
                  onChange={(e) => {
                    setChartYear(e.target.value);
                    setChartRangeFrom('');
                    setChartRangeTo('');
                    setCompareAnimKey(k => k + 1);
                  }}
                  className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-blue-200 font-black text-xs shadow-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {availableYears.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {/* Filtro Rango de Meses en Gráfico */}
              <div className="flex items-center gap-1 bg-blue-50/70 dark:bg-blue-950/40 px-2 py-1 sm:px-3 rounded-xl border border-blue-200 dark:border-blue-800 flex-wrap">
                <span className="text-[0.65625rem] sm:text-xs font-black text-blue-900 dark:text-blue-300">Rango:</span>
                <input
                  type="month"
                  value={chartRangeFrom}
                  onChange={(e) => setChartRangeFrom(e.target.value)}
                  className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-[0.6875rem] sm:text-xs"
                  title="Mes inicial"
                />
                <span className="text-[0.625rem] sm:text-xs font-bold text-slate-400">a</span>
                <input
                  type="month"
                  value={chartRangeTo}
                  onChange={(e) => setChartRangeTo(e.target.value)}
                  className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-[0.6875rem] sm:text-xs"
                  title="Mes final"
                />
                {(chartRangeFrom || chartRangeTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setChartRangeFrom('');
                      setChartRangeTo('');
                    }}
                    className="p-0.5 text-rose-600 hover:text-rose-800 dark:text-rose-400 cursor-pointer"
                    title="Restablecer a vista anual"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Botón Descargar PNG */}
              <button
                type="button"
                onClick={() => downloadChartImage(chartRef, `Grafico_Diezmo_Evolucion_${getChartPeriodLabel().replace(/[^a-zA-Z0-9_-]/g, '_')}.png`)}
                className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[0.6875rem] sm:text-xs font-bold border border-slate-300 dark:border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Descargar gráfico como imagen PNG"
              >
                <ImageIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>PNG</span>
              </button>

              {/* Botón Imprimir / PDF */}
              <button
                type="button"
                onClick={() => {
                  printChartReport({
                    title: 'Reporte de Evolución Temporal de Diezmos',
                    subtitle: `Evolución financiera y análisis estadístico comparativo`,
                    congregationName,
                    period: getChartPeriodLabel(),
                    chartRef,
                    stats: [
                      { label: 'Diezmo Bruto Total', value: formatCurrency(chartTotGross), color: '#2563eb' },
                      { label: 'Diezmo Bruto Promedio', value: `${formatCurrency(avgGrossIncome)}/mes`, color: '#1d4ed8' },
                      { label: 'Total Donación Pastor', value: formatCurrency(chartTotPastor), color: '#059669' },
                      { label: 'Donación Pastor Promedio', value: `${formatCurrency(avgPastorAllocation)}/mes`, color: '#10b981' },
                      { label: 'Total Tesorería Nac. (21%)', value: formatCurrency(chartTotNational), color: '#334155' },
                      { label: 'Total Aporte Fondo Local', value: formatCurrency(chartTotLocal), color: '#0284c7' },
                      { label: 'Mes con Mayor Recaudo', value: maxGrossMonth ? `${getMonthName(maxGrossMonth.month)}/${maxGrossMonth.year} (${formatCurrency(maxGrossAmount)})` : '-', color: '#d97706' },
                      { label: 'Mes con Menor Recaudo', value: minGrossMonth ? `${getMonthName(minGrossMonth.month)}/${minGrossMonth.year} (${formatCurrency(minGrossAmount)})` : '-', color: '#64748b' }
                    ]
                  });
                }}
                className="flex items-center gap-1 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[0.6875rem] sm:text-xs font-bold shadow-sm transition-all cursor-pointer"
                title="Imprimir reporte del gráfico o guardar como PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          </div>

          {/* Gráfica Comparativa: Año Anterior vs Año Actual (según el tiempo) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-blue-200/80 dark:border-blue-900/50 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  📊 Comparativa Anual: {yoyComparison.prevYear} vs {yoyComparison.baseYear}
                </h2>
                <p className="text-[0.65625rem] sm:text-xs text-slate-500 dark:text-slate-400">
                  Progresión mes a mes según el tiempo ({yoyComparison.metricLabel} • Corte a {getMonthName(String(yoyComparison.cutMonth).padStart(2, '0'))})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Selector de métrica */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  {[
                    { id: 'gross', label: 'Bruto' },
                    { id: 'net', label: 'Neto' },
                    { id: 'pastor', label: 'Donación' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setCompareMetric(m.id);
                        setCompareAnimKey(k => k + 1);
                      }}
                      className={`px-2 py-1 rounded-lg text-[0.625rem] sm:text-[0.6875rem] font-bold transition-all cursor-pointer ${
                        compareMetric === m.id
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setCompareAnimKey(k => k + 1)}
                  className="flex items-center gap-1 px-2 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[0.625rem] sm:text-[0.6875rem] font-bold cursor-pointer"
                  title="Reproducir avance mes a mes en el tiempo"
                >
                  <Play className="w-3 h-3" />
                  <span className="hidden sm:inline">Ver Progresión</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadChartImage(compareChartRef, `Comparativa_${yoyComparison.prevYear}_vs_${yoyComparison.baseYear}.png`)}
                  className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[0.625rem] sm:text-[0.6875rem] font-bold cursor-pointer"
                  title="Descargar comparativa PNG"
                >
                  <ImageIcon className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                  <span>PNG</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    printChartReport({
                      title: `Comparativa Anual de Diezmos (${yoyComparison.prevYear} vs ${yoyComparison.baseYear})`,
                      subtitle: `Evolución comparativa en el tiempo - ${yoyComparison.metricLabel}`,
                      congregationName,
                      period: `Enero a ${getMonthName(String(yoyComparison.cutMonth).padStart(2, '0'))}`,
                      chartRef: compareChartRef,
                      stats: [
                        { label: `Acumulado ${yoyComparison.baseYear} (a la fecha)`, value: formatCurrency(yoyComparison.currYtdTotal), color: '#2563eb' },
                        { label: `Mismo Período ${yoyComparison.prevYear}`, value: formatCurrency(yoyComparison.prevSamePeriodTotal), color: '#475569' },
                        { label: `Diferencia Interanual`, value: `${yoyComparison.diffAmount >= 0 ? '+' : ''}${formatCurrency(yoyComparison.diffAmount)} (${yoyComparison.diffPct >= 0 ? '+' : ''}${yoyComparison.diffPct.toFixed(1)}%)`, color: yoyComparison.diffAmount >= 0 ? '#059669' : '#dc2626' },
                        { label: `Total Completo ${yoyComparison.prevYear}`, value: formatCurrency(yoyComparison.prevFullTotal), color: '#64748b' }
                      ]
                    });
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[0.625rem] sm:text-[0.6875rem] font-bold cursor-pointer"
                  title="Imprimir / PDF comparativa anual"
                >
                  <Printer className="w-3 h-3" />
                  <span>PDF</span>
                </button>
              </div>
            </div>

            {/* Indicadores Comparativos Compactos (Calmados y legibles) */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
              <div className="p-2 sm:p-2.5 rounded-xl bg-blue-50/75 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70">
                <span className="text-[0.5625rem] sm:text-[0.625rem] font-bold uppercase text-blue-700 dark:text-blue-300 block truncate">
                  {yoyComparison.baseYear} (A la fecha)
                </span>
                <span className="text-[0.6875rem] sm:text-sm font-black text-blue-950 dark:text-white">
                  {formatCurrency(yoyComparison.currYtdTotal)}
                </span>
              </div>

              <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[0.5625rem] sm:text-[0.625rem] font-bold uppercase text-slate-600 dark:text-slate-300 block truncate">
                  {yoyComparison.prevYear} (Mismo corte)
                </span>
                <span className="text-[0.6875rem] sm:text-sm font-black text-slate-900 dark:text-slate-100">
                  {formatCurrency(yoyComparison.prevSamePeriodTotal)}
                </span>
              </div>

              <div className={`p-2 sm:p-2.5 rounded-xl border ${
                yoyComparison.diffAmount >= 0
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70'
              }`}>
                <span className={`text-[0.5625rem] sm:text-[0.625rem] font-bold uppercase flex items-center gap-0.5 truncate ${
                  yoyComparison.diffAmount >= 0 ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300'
                }`}>
                  {yoyComparison.diffAmount >= 0 ? <ArrowUpRight className="w-3 h-3 shrink-0" /> : <ArrowDownRight className="w-3 h-3 shrink-0" />}
                  Variación
                </span>
                <span className={`text-[0.6875rem] sm:text-sm font-black ${
                  yoyComparison.diffAmount >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                }`}>
                  {yoyComparison.prevSamePeriodTotal > 0
                    ? `${yoyComparison.diffPct >= 0 ? '+' : ''}${yoyComparison.diffPct.toFixed(1)}%`
                    : formatCurrency(yoyComparison.diffAmount)}
                </span>
              </div>
            </div>

            <div className="h-56 sm:h-80">
              <Line key={compareAnimKey} ref={compareChartRef} data={yoyChartData} options={yoyChartOptions} />
            </div>
          </div>

          {/* Gráfico Canvas: Evolución Temporal */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-blue-200/70 dark:border-slate-800 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-1 mb-2.5 sm:mb-4">
              <h2 className="text-xs sm:text-base font-bold text-slate-900 dark:text-white">Curva de Evolución Temporal ({getChartPeriodLabel()})</h2>
              <span className="text-[0.65625rem] sm:text-xs font-bold text-slate-500 dark:text-slate-400">
                {isChartRangeActive ? 'Rango de Meses' : 'Año Completo (12 Meses)'}
              </span>
            </div>
            <div className="h-56 sm:h-[360px]">
              <Line ref={chartRef} data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
          
          {/* Resumen Estadístico Completo, Totales y Promedios (Uniforme y sin saturación visual) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-blue-200/70 dark:border-slate-800 shadow-sm space-y-3 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2">
                <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                Resumen y Promedios ({getChartPeriodLabel()})
              </h2>
              <span className="text-[0.65625rem] sm:text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                {chartCount} {chartCount === 1 ? 'mes' : 'meses'}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              {/* 1. Diezmo Bruto */}
              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-blue-50/75 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 shadow-xs flex flex-col justify-between">
                <span className="text-[0.59375rem] sm:text-[0.6875rem] font-black text-blue-900 dark:text-blue-200 uppercase tracking-tight flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  Diezmo Bruto
                </span>
                <p className="text-sm sm:text-xl lg:text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {formatCurrency(chartTotGross)}
                </p>
                <div className="pt-1.5 mt-1.5 border-t border-blue-200/70 dark:border-blue-800/80 flex justify-between items-center text-[0.59375rem] sm:text-[0.6875rem] font-bold text-blue-700 dark:text-blue-300">
                  <span>Prom:</span>
                  <span>{formatCurrency(avgGrossIncome)}</span>
                </div>
              </div>

              {/* 2. Donación Pastor */}
              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-sky-50/75 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800 shadow-xs flex flex-col justify-between">
                <span className="text-[0.59375rem] sm:text-[0.6875rem] font-black text-sky-900 dark:text-sky-200 uppercase tracking-tight flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  Donación Pastor
                </span>
                <p className="text-sm sm:text-xl lg:text-2xl font-black text-blue-700 dark:text-sky-300 mt-1">
                  {formatCurrency(chartTotPastor)}
                </p>
                <div className="pt-1.5 mt-1.5 border-t border-sky-200/70 dark:border-sky-800/80 flex justify-between items-center text-[0.59375rem] sm:text-[0.6875rem] font-bold text-sky-700 dark:text-sky-300">
                  <span>Prom:</span>
                  <span>{formatCurrency(avgPastorAllocation)}</span>
                </div>
              </div>

              {/* 3. Tesorería Nacional */}
              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between">
                <span className="text-[0.59375rem] sm:text-[0.6875rem] font-black text-slate-700 dark:text-slate-200 uppercase tracking-tight flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  Tesor. Nac. (21%)
                </span>
                <p className="text-sm sm:text-xl lg:text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {formatCurrency(chartTotNational)}
                </p>
                <div className="pt-1.5 mt-1.5 border-t border-slate-200/80 dark:border-slate-700 flex justify-between items-center text-[0.59375rem] sm:text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400">
                  <span>Prom:</span>
                  <span>{formatCurrency(avgNationalAllocation)}</span>
                </div>
              </div>

              {/* 4. Aporte Fondo Local */}
              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between">
                <span className="text-[0.59375rem] sm:text-[0.6875rem] font-black text-slate-700 dark:text-slate-200 uppercase tracking-tight">
                  🏛️ Aporte Fondo Local
                </span>
                <p className="text-sm sm:text-xl lg:text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {formatCurrency(chartTotLocal)}
                </p>
                <div className="pt-1.5 mt-1.5 border-t border-slate-200/80 dark:border-slate-700 flex justify-between items-center text-[0.59375rem] sm:text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400">
                  <span>Prom:</span>
                  <span>{formatCurrency(avgLocalAllocation)}</span>
                </div>
              </div>
            </div>

            {/* Extremos del Período: Mes Mayor y Menor */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4 pt-1">
              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[0.625rem] sm:text-[0.6875rem] font-black text-blue-900 dark:text-blue-300 uppercase tracking-wider">🏆 Mayor Recaudo</span>
                  <p className="text-xs sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                    {maxGrossMonth ? `${getMonthName(maxGrossMonth.month)} de ${maxGrossMonth.year}` : 'Sin datos'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm sm:text-lg font-black text-blue-800 dark:text-blue-300">{formatCurrency(maxGrossAmount)}</span>
                </div>
              </div>

              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <span className="text-[0.625rem] sm:text-[0.6875rem] font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider">📉 Menor Recaudo</span>
                  <p className="text-xs sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                    {minGrossMonth ? `${getMonthName(minGrossMonth.month)} de ${minGrossMonth.year}` : 'Sin datos'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm sm:text-lg font-black text-slate-700 dark:text-slate-300">{formatCurrency(minGrossAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
