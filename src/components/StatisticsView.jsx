import React from 'react';
import { PieChart, TrendingUp, DollarSign, Wallet, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function StatisticsView({
  movements,
  committees,
  tithes,
  offerings,
  userRole
}) {
  const now = new Date();
  const currentYear = String(now.getFullYear());
  const prevYear = String(now.getFullYear() - 1);
  const currentMonthNum = now.getMonth() + 1;

  // Acumulados Anuales
  const annualTithes = tithes
    .filter(t => String(t.year || (t.date ? t.date.slice(0, 4) : '')) === currentYear)
    .reduce((acc, t) => acc + (t.grossTithe ?? t.grossIncome ?? 0), 0);

  const annualOfferings = offerings
    .filter(o => o.date && o.date.startsWith(currentYear))
    .reduce((acc, o) => acc + (o.amount || 0), 0);

  const activeMovements = movements.filter(m => !m.annulled && m.date && m.date.startsWith(currentYear));

  const annualIncomes = activeMovements
    .filter(m => m.type === 'INGRESO')
    .reduce((acc, m) => acc + (m.amount || 0), 0);

  const annualExpenses = activeMovements
    .filter(m => m.type === 'EGRESO')
    .reduce((acc, m) => acc + (m.amount || 0), 0);

  // Gráfico 1: Comparativa de diezmos mes a mes (Año Anterior vs Año Actual según el tiempo)
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const monthCodes = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

  const currTitheMonths = tithes
    .filter(t => String(t.year || (t.date ? t.date.slice(0, 4) : '')) === currentYear)
    .map(t => Number(t.month || (t.date ? t.date.slice(5, 7) : 0)))
    .filter(Boolean);
  const lastCurrTitheMonth = currTitheMonths.length > 0 ? Math.max(...currTitheMonths) : 0;

  const prevTitheMonths = tithes
    .filter(t => String(t.year || (t.date ? t.date.slice(0, 4) : '')) === prevYear)
    .map(t => Number(t.month || (t.date ? t.date.slice(5, 7) : 0)))
    .filter(Boolean);
  const firstPrevTitheMonth = prevTitheMonths.length > 0 ? Math.min(...prevTitheMonths) : 0;
  const lastPrevTitheMonth = prevTitheMonths.length > 0 ? Math.max(...prevTitheMonths) : 0;

  const tithesMonthlyData = monthCodes.map((mc, idx) => {
    const mNum = idx + 1;
    const found = tithes.find(t =>
      String(t.month || (t.date ? t.date.slice(5, 7) : '')).padStart(2, '0') === mc &&
      String(t.year || (t.date ? t.date.slice(0, 4) : '')) === currentYear
    );
    if (found) return Number(found.grossTithe ?? found.grossIncome ?? 0);
    if (lastCurrTitheMonth === 0 || mNum > Math.max(currentMonthNum, lastCurrTitheMonth) || mNum > lastCurrTitheMonth) {
      return null;
    }
    return 0;
  });

  const tithesPrevYearData = monthCodes.map((mc, idx) => {
    const mNum = idx + 1;
    const found = tithes.find(t =>
      String(t.month || (t.date ? t.date.slice(5, 7) : '')).padStart(2, '0') === mc &&
      String(t.year || (t.date ? t.date.slice(0, 4) : '')) === prevYear
    );
    if (found) return Number(found.grossTithe ?? found.grossIncome ?? 0);
    if (firstPrevTitheMonth === 0 || mNum < firstPrevTitheMonth || mNum > lastPrevTitheMonth) {
      return null;
    }
    return 0;
  });

  const tithesLineChart = {
    labels: months,
    datasets: [
      {
        label: `Año Actual ${currentYear} ($)`,
        data: tithesMonthlyData,
        borderColor: 'rgb(79, 70, 229)',
        backgroundColor: 'rgba(79, 70, 229, 0.18)',
        tension: 0.35,
        spanGaps: true,
        pointRadius: 4,
        borderWidth: 2.5
      },
      {
        label: `Año Anterior ${prevYear} ($)`,
        data: tithesPrevYearData,
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.15)',
        borderDash: [5, 4],
        tension: 0.35,
        spanGaps: true,
        pointRadius: 3.5,
        borderWidth: 2
      }
    ]
  };

  // Gráfico 2: Total de ofrendas mes a mes
  const offeringsMonthlyData = monthCodes.map(mc => {
    const prefix = `${currentYear}-${mc}`;
    return offerings
      .filter(o => o.date && o.date.startsWith(prefix))
      .reduce((acc, o) => acc + (o.amount || 0), 0);
  });

  const offeringsBarChart = {
    labels: months,
    datasets: [
      {
        label: `Ofrendas Mensuales ${currentYear} ($)`,
        data: offeringsMonthlyData,
        backgroundColor: 'rgba(245, 158, 11, 0.8)',
        borderColor: 'rgb(245, 158, 11)',
        borderRadius: 8
      }
    ]
  };

  // Gráfico 3: Lado a Lado - Ingresos vs Egresos por Comité
  const committeeNames = committees.map(c => c.name);
  const committeeIncomes = committees.map(c => {
    return activeMovements
      .filter(m => m.committeeId === c.id && m.type === 'INGRESO')
      .reduce((acc, m) => acc + (m.amount || 0), 0);
  });
  const committeeExpenses = committees.map(c => {
    return activeMovements
      .filter(m => m.committeeId === c.id && m.type === 'EGRESO')
      .reduce((acc, m) => acc + (m.amount || 0), 0);
  });

  const comparisonChartData = {
    labels: committeeNames,
    datasets: [
      {
        label: 'Ingresos ($)',
        data: committeeIncomes,
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderRadius: 6
      },
      {
        label: 'Egresos ($)',
        data: committeeExpenses,
        backgroundColor: 'rgba(244, 63, 94, 0.8)',
        borderRadius: 6
      }
    ]
  };

  return (
    <div className="space-y-3.5 sm:space-y-6">
      
      {/* Header */}
      <div>
        <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <PieChart className="w-5 h-5 sm:w-7 sm:h-7 text-purple-600" />
          Estadísticas Generales ({currentYear})
        </h2>
        <p className="text-[0.6875rem] sm:text-xs text-slate-500">Métricas consolidadas de rendimiento financiero congregacional</p>
      </div>

      {/* Tarjetas Acumuladas Anuales con Fondos Suaves Tintados */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        
        {userRole !== 'VISITA' && (
          <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-indigo-50/80 dark:bg-indigo-950/30 border-t-4 border-t-indigo-500 border-x border-b border-indigo-200/80 dark:border-indigo-900/50 shadow-sm sm:shadow-lg shadow-indigo-500/10">
            <span className="text-[0.625rem] sm:text-xs font-black text-indigo-900 dark:text-indigo-200 uppercase tracking-wider">Diezmos Acumulados</span>
            <p className="text-base sm:text-2xl font-black text-indigo-900 dark:text-white mt-0.5 sm:mt-1 tracking-tight">
              {formatCurrency(annualTithes)}
            </p>
            <span className="text-[0.625rem] sm:text-[0.6875rem] font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 sm:mt-1 block">Año {currentYear}</span>
          </div>
        )}

        <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-amber-50/80 dark:bg-amber-950/30 border-t-4 border-t-amber-500 border-x border-b border-amber-200/80 dark:border-amber-900/50 shadow-sm sm:shadow-lg shadow-amber-500/10">
          <span className="text-[0.625rem] sm:text-xs font-black text-amber-900 dark:text-amber-200 uppercase tracking-wider">Ofrendas Acumuladas</span>
          <p className="text-base sm:text-2xl font-black text-amber-900 dark:text-white mt-0.5 sm:mt-1 tracking-tight">
            {formatCurrency(annualOfferings)}
          </p>
          <span className="text-[0.625rem] sm:text-[0.6875rem] font-bold text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-1 block">Año {currentYear}</span>
        </div>

        <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-emerald-50/80 dark:bg-emerald-950/30 border-t-4 border-t-emerald-500 border-x border-b border-emerald-200/80 dark:border-emerald-900/50 shadow-sm sm:shadow-lg shadow-emerald-500/10">
          <span className="text-[0.625rem] sm:text-xs font-black text-emerald-900 dark:text-emerald-200 uppercase tracking-wider">Ingresos Comités</span>
          <p className="text-base sm:text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5 sm:mt-1 tracking-tight">
            {formatCurrency(annualIncomes)}
          </p>
          <span className="text-[0.625rem] sm:text-[0.6875rem] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 sm:mt-1 block">Entradas globales</span>
        </div>

        <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-rose-50/80 dark:bg-rose-950/30 border-t-4 border-t-rose-500 border-x border-b border-rose-200/80 dark:border-rose-900/50 shadow-sm sm:shadow-lg shadow-rose-500/10">
          <span className="text-[0.625rem] sm:text-xs font-black text-rose-900 dark:text-rose-200 uppercase tracking-wider">Egresos Comités</span>
          <p className="text-base sm:text-2xl font-black text-rose-700 dark:text-rose-300 mt-0.5 sm:mt-1 tracking-tight">
            {formatCurrency(annualExpenses)}
          </p>
          <span className="text-[0.625rem] sm:text-[0.6875rem] font-bold text-rose-600 dark:text-rose-400 mt-0.5 sm:mt-1 block">Salidas ejecutadas</span>
        </div>

      </div>

      {/* Gráficos en Rejilla con Contenedores Suavemente Tintados */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-6">
        
        {/* Gráfico 1: Diezmos Comparativo */}
        {userRole !== 'VISITA' && (
          <div className="bg-indigo-50/40 dark:bg-indigo-950/20 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-indigo-200/70 dark:border-indigo-900/40 shadow-sm">
            <h3 className="text-xs sm:text-sm font-black text-indigo-950 dark:text-indigo-200 mb-2 sm:mb-3 tracking-wide uppercase">
              Comparativa Diezmos: {prevYear} vs {currentYear}
            </h3>
            <div className="h-52 sm:h-64">
              <Line data={tithesLineChart} options={{ responsive: true, maintainAspectRatio: false }} />
            </div>
          </div>
        )}

        {/* Gráfico 2: Ofrendas */}
        <div className="bg-amber-50/40 dark:bg-amber-950/20 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-amber-200/70 dark:border-amber-900/40 shadow-sm">
          <h3 className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200 mb-2 sm:mb-3 tracking-wide uppercase">Total de Ofrendas Mes a Mes</h3>
          <div className="h-52 sm:h-64">
            <Bar data={offeringsBarChart} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

      </div>

      {/* Gráfico 3: Lado a Lado Ingresos vs Egresos */}
      <div className="bg-slate-50/70 dark:bg-slate-900/60 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mb-2 sm:mb-3 tracking-wide uppercase">Comparativo Lado a Lado: Ingresos vs Egresos por Comité</h3>
        <div className="h-56 sm:h-72">
          <Bar data={comparisonChartData} options={{ responsive: true, maintainAspectRatio: false }} />
        </div>
      </div>

    </div>
  );
}
