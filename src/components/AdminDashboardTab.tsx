import React, { useMemo } from 'react';
import { CalendarCheck, CalendarX, DollarSign, TrendingUp } from 'lucide-react';
import { addDaysToDateStr, formatCurrencyBRL, formatDateBRShort, getRioNowParts } from '../lib/schedule';
import type { Appointment } from '../types/barbershop';

interface AdminDashboardTabProps {
  appointments: Appointment[];
}

export const AdminDashboardTab: React.FC<AdminDashboardTabProps> = ({ appointments }) => {
  const rioNow = getRioNowParts();
  const todayStr = rioNow.dateStr;
  const weekStartStr = addDaysToDateStr(todayStr, -6);
  const monthPrefix = todayStr.slice(0, 7);

  const metrics = useMemo(() => {
    const active = appointments.filter((a) => a.status !== 'cancelled');
    const cancelled = appointments.filter((a) => a.status === 'cancelled');

    const todayCount = active.filter((a) => a.date === todayStr).length;
    const weekCount = active.filter((a) => a.date >= weekStartStr && a.date <= todayStr).length;
    const monthCount = active.filter((a) => a.date.startsWith(monthPrefix)).length;

    const estimatedRevenue = active
      .filter((a) => a.date.startsWith(monthPrefix))
      .reduce((acc, cur) => acc + (cur.servicePrice || 0), 0);

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const dateStr = addDaysToDateStr(todayStr, i - 6);
      const dayApts = active.filter((a) => a.date === dateStr);
      return {
        dateStr,
        label: formatDateBRShort(dateStr).slice(0, 5),
        count: dayApts.length,
        revenue: dayApts.reduce((s, a) => s + (a.servicePrice || 0), 0),
      };
    });

    const maxCount = Math.max(1, ...last7Days.map((d) => d.count));

    const statusCounts = {
      pending: appointments.filter((a) => a.status === 'pending').length,
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: cancelled.length,
    };

    return {
      todayCount,
      weekCount,
      monthCount,
      totalCount: appointments.length,
      cancelledCount: cancelled.length,
      estimatedRevenue,
      last7Days,
      maxCount,
      statusCounts,
    };
  }, [appointments, todayStr, weekStartStr, monthPrefix]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Agendas hoje</span>
            <CalendarCheck className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
            {metrics.todayCount}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            Semana: {metrics.weekCount} · Mês: {metrics.monthCount}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Total de agendamentos</span>
            <TrendingUp className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
            {metrics.totalCount}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Histórico registrado
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Cancelamentos</span>
            <CalendarX className="w-4 h-4 text-red-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
            {metrics.cancelledCount}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            Taxa:{' '}
            {metrics.totalCount > 0
              ? `${Math.round((metrics.cancelledCount / metrics.totalCount) * 100)}%`
              : '0%'}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Faturamento estimado (mês)</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-neutral-950 dark:text-white tabular-nums">
            {formatCurrencyBRL(metrics.estimatedRevenue)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Agendamentos ativos do mês
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-day SVG Bar Chart */}
        <div className="lg:col-span-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Movimento dos últimos 7 dias
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Quantidade diária de agendamentos ativos
              </p>
            </div>
          </div>

          <div className="mt-6 h-52 flex items-end justify-between gap-1.5 sm:gap-3 pt-4 border-b border-neutral-200 dark:border-neutral-800">
            {metrics.last7Days.map((day) => {
              const heightPct = Math.round((day.count / metrics.maxCount) * 100);
              return (
                <div key={day.dateStr} className="flex-1 min-w-0 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-xs font-semibold text-neutral-700 dark:text-neutral-300 tabular-nums">
                    {day.count}
                  </span>
                  <div className="w-full max-w-[44px] flex items-end h-36 bg-neutral-100 dark:bg-neutral-900 rounded-t-lg overflow-hidden">
                    <div
                      className="w-full bg-[#D4AF37] rounded-t-lg transition-all duration-300"
                      style={{ height: `${Math.max(day.count > 0 ? 12 : 4, heightPct)}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums pb-2">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status Distribution */}
        <div className="lg:col-span-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6">
          <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
            Distribuição por status
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Resumo operacional da agenda
          </p>

          <div className="mt-6 space-y-4">
            {[
              { label: 'Pendentes', count: metrics.statusCounts.pending, color: 'bg-amber-500' },
              { label: 'Confirmados', count: metrics.statusCounts.confirmed, color: 'bg-emerald-500' },
              { label: 'Concluídos', count: metrics.statusCounts.completed, color: 'bg-sky-500' },
              { label: 'Cancelados', count: metrics.statusCounts.cancelled, color: 'bg-red-500' },
            ].map((row) => {
              const pct =
                metrics.totalCount > 0 ? Math.round((row.count / metrics.totalCount) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      {row.label}
                    </span>
                    <span className="font-mono font-semibold text-neutral-950 dark:text-white tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
