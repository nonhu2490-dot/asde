import React, { useMemo, useState } from 'react';
import { Calendar, Check, CheckCheck, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { formatCurrencyBRL, formatDateBRShort } from '../lib/schedule';
import { deleteAppointmentAdmin, updateAppointmentAdmin } from '../services/firestoreService';
import type { Appointment, AppointmentStatus, Professional } from '../types/barbershop';

interface AdminBookingsTabProps {
  appointments: Appointment[];
  professionals: Professional[];
  canWriteCloud: boolean;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

const STATUS_CLASSES: Record<AppointmentStatus, string> = {
  pending: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30',
  confirmed: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  completed: 'text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/30',
  cancelled: 'text-red-700 dark:text-red-300 bg-red-500/10 border-red-500/30',
};

export const AdminBookingsTab: React.FC<AdminBookingsTabProps> = ({
  appointments,
  professionals,
  canWriteCloud,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [proFilter, setProFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newProId, setNewProId] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return appointments.filter((apt) => {
      if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
      if (proFilter !== 'all' && apt.professionalId !== proFilter) return false;
      if (dateFilter && apt.date !== dateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          apt.clientName.toLowerCase().includes(q) ||
          apt.clientPhone.toLowerCase().includes(q) ||
          apt.serviceName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [appointments, statusFilter, proFilter, dateFilter, search]);

  const handleStatusChange = async (apt: Appointment, status: AppointmentStatus) => {
    if (!canWriteCloud) return;
    setBusyId(apt.id);
    try {
      await updateAppointmentAdmin(apt, { status });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canWriteCloud) return;
    setBusyId(id);
    try {
      await deleteAppointmentAdmin(id);
    } finally {
      setBusyId(null);
    }
  };

  const openReschedule = (apt: Appointment) => {
    setRescheduleTarget(apt);
    setNewDate(apt.date);
    setNewTime(apt.time);
    setNewProId(apt.professionalId);
  };

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !canWriteCloud) return;
    const pro = professionals.find((p) => p.id === newProId);
    setBusyId(rescheduleTarget.id);
    try {
      await updateAppointmentAdmin(rescheduleTarget, {
        date: newDate,
        time: newTime,
        professionalId: newProId,
        professionalName: pro ? pro.name : rescheduleTarget.professionalName,
        status: 'confirmed',
      });
      setRescheduleTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente ou telefone..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="all">Todos os status</option>
          <option value="pending">Pendente</option>
          <option value="confirmed">Confirmado</option>
          <option value="completed">Concluído</option>
          <option value="cancelled">Cancelado</option>
        </select>

        <select
          value={proFilter}
          onChange={(e) => setProFilter(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="all">Todos os profissionais</option>
          {professionals.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 min-w-0">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-[#D4AF37]"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              aria-label="Limpar data"
              className="p-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Appointments List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-12 text-center">
          <Calendar className="w-8 h-8 text-neutral-400 mx-auto" />
          <h3 className="mt-3 font-display text-base font-bold text-neutral-950 dark:text-white">
            Nenhum agendamento encontrado
          </h3>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Ajuste os filtros ou aguarde novos agendamentos dos clientes.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((apt) => (
            <div
              key={apt.id}
              className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-base font-bold text-neutral-950 dark:text-white">
                    {apt.clientName}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${STATUS_CLASSES[apt.status]}`}
                  >
                    {STATUS_LABELS[apt.status]}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400 tabular-nums">
                  <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                    {formatDateBRShort(apt.date)} · {apt.time}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{apt.serviceName} ({formatCurrencyBRL(apt.servicePrice)})</span>
                  <span aria-hidden="true">·</span>
                  <span>Prof. {apt.professionalName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{apt.clientPhone}</span>
                  {apt.clientEmail && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="break-all">{apt.clientEmail}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{apt.paymentMethod}</span>
                </div>

                {apt.notes && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 break-words">
                    Obs.: {apt.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {apt.status === 'pending' && (
                  <button
                    type="button"
                    disabled={busyId === apt.id}
                    onClick={() => handleStatusChange(apt, 'confirmed')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirmar</span>
                  </button>
                )}

                {apt.status === 'confirmed' && (
                  <button
                    type="button"
                    disabled={busyId === apt.id}
                    onClick={() => handleStatusChange(apt, 'completed')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Concluir</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyId === apt.id}
                  onClick={() => openReschedule(apt)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-[#D4AF37] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Remarcar</span>
                </button>

                {apt.status !== 'cancelled' && (
                  <button
                    type="button"
                    disabled={busyId === apt.id}
                    onClick={() => handleStatusChange(apt, 'cancelled')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancelar</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyId === apt.id}
                  onClick={() => handleDelete(apt.id)}
                  aria-label="Excluir agendamento"
                  className="inline-flex items-center justify-center p-2 min-h-[40px] min-w-[40px] rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setRescheduleTarget(null)}
        >
          <form
            onSubmit={handleSaveReschedule}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Remarcar — {rescheduleTarget.clientName}
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="p-2 text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Profissional
              </label>
              <select
                value={newProId}
                onChange={(e) => setNewProId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
              >
                {professionals.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Nova data
                </label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Novo horário
                </label>
                <input
                  type="time"
                  required
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyId === rescheduleTarget.id}
                className="px-4 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold"
              >
                Salvar remarcação
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
