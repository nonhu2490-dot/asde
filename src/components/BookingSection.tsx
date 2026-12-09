import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Scissors,
  Sparkles,
  User,
} from 'lucide-react';
import {
  JOAO_PHOTO_FALLBACK,
  SERVICE_CUT_IMAGE,
  SERVICE_SHAVE_IMAGE,
} from '../data/defaults';
import { useShop } from '../context/ShopContext';
import {
  addDaysToDateStr,
  formatCurrencyBRL,
  formatDateBRFull,
  formatDateBRShort,
  generateDaySlots,
  getDayIndexFromDateStr,
  getNextAvailableSlot,
  getRioNowParts,
} from '../lib/schedule';
import { createAppointmentAtomic } from '../services/firestoreService';
import type { Professional } from '../types/barbershop';
import { ResilientImage } from './ResilientImage';

const ANY_PRO_ID = '__any__';

interface BookingReceipt {
  id: string;
  professionalName: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes: number;
  date: string;
  time: string;
  clientName: string;
  paymentMethod: string;
}

interface BookingSectionProps {
  preselectedServiceId?: string | null;
  preselectedProId?: string | null;
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  preselectedServiceId,
  preselectedProId,
}) => {
  const {
    shopConfig,
    professionals,
    services,
    businessHours,
    bookedSlots,
  } = useShop();

  const activePros = useMemo(() => professionals.filter((p) => p.active), [professionals]);
  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    activeServices[0]?.id || 'corte-maquina'
  );
  const [selectedProId, setSelectedProId] = useState<string>(activePros[0]?.id || 'joao');

  const rioNow = getRioNowParts();
  const upcomingDates = useMemo(() => {
    return Array.from({ length: 14 }, (_, idx) => {
      const dateStr = addDaysToDateStr(rioNow.dateStr, idx);
      const dayIndex = getDayIndexFromDateStr(dateStr);
      const rule = businessHours.find((h) => h.dayIndex === dayIndex);
      return {
        dateStr,
        label: formatDateBRFull(dateStr),
        shortDate: formatDateBRShort(dateStr),
        isOpen: Boolean(rule?.isOpen && rule.intervals.length > 0),
      };
    });
  }, [rioNow.dateStr, businessHours]);

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const firstOpen = upcomingDates.find((d) => d.isOpen);
    return firstOpen?.dateStr || rioNow.dateStr;
  });
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(
    shopConfig.paymentMethods[0] || 'Pix'
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);

  useEffect(() => {
    if (preselectedServiceId && activeServices.some((s) => s.id === preselectedServiceId)) {
      setSelectedServiceId(preselectedServiceId);
      setReceipt(null);
    }
  }, [preselectedServiceId, activeServices]);

  useEffect(() => {
    if (preselectedProId && activePros.some((p) => p.id === preselectedProId)) {
      setSelectedProId(preselectedProId);
      setReceipt(null);
    }
  }, [preselectedProId, activePros]);

  useEffect(() => {
    if (
      selectedProId !== ANY_PRO_ID &&
      activePros.length > 0 &&
      !activePros.some((p) => p.id === selectedProId)
    ) {
      setSelectedProId(activePros[0].id);
    }
  }, [activePros, selectedProId]);

  useEffect(() => {
    if (activeServices.length > 0 && !activeServices.some((s) => s.id === selectedServiceId)) {
      setSelectedServiceId(activeServices[0].id);
    }
  }, [activeServices, selectedServiceId]);

  useEffect(() => {
    if (shopConfig.paymentMethods.length > 0 && !shopConfig.paymentMethods.includes(paymentMethod)) {
      setPaymentMethod(shopConfig.paymentMethods[0]);
    }
  }, [shopConfig.paymentMethods, paymentMethod]);

  const selectedService =
    activeServices.find((s) => s.id === selectedServiceId) || activeServices[0];

  const isAnyProMode = selectedProId === ANY_PRO_ID;
  const explicitlyChosenPro = isAnyProMode
    ? null
    : activePros.find((p) => p.id === selectedProId) || activePros[0] || null;

  // Build combined day slots when "Qualquer profissional disponível" is selected
  const daySlots = useMemo(() => {
    if (!selectedService || activePros.length === 0) return [];
    if (!isAnyProMode && explicitlyChosenPro) {
      return generateDaySlots(
        selectedDate,
        businessHours,
        bookedSlots,
        explicitlyChosenPro.id,
        selectedService.durationMinutes
      ).map((slot) => ({
        ...slot,
        assignedPro: explicitlyChosenPro,
      }));
    }

    const perProSlots = activePros.map((pro) => ({
      pro,
      slots: generateDaySlots(
        selectedDate,
        businessHours,
        bookedSlots,
        pro.id,
        selectedService.durationMinutes
      ),
    }));

    const baseSlots = perProSlots[0]?.slots || [];
    return baseSlots.map((slot, idx) => {
      const availableMatch = perProSlots.find((entry) => entry.slots[idx]?.available);
      return {
        time: slot.time,
        available: Boolean(availableMatch),
        reason: availableMatch ? undefined : slot.reason,
        assignedPro: availableMatch?.pro || activePros[0],
      };
    });
  }, [
    selectedDate,
    businessHours,
    bookedSlots,
    selectedService,
    activePros,
    isAnyProMode,
    explicitlyChosenPro,
  ]);

  useEffect(() => {
    if (selectedTime && !daySlots.some((s) => s.time === selectedTime && s.available)) {
      setSelectedTime('');
    }
  }, [daySlots, selectedTime]);

  const resolvedProForSlot: Professional | null = useMemo(() => {
    if (!isAnyProMode) return explicitlyChosenPro;
    if (selectedTime) {
      const matchedSlot = daySlots.find((s) => s.time === selectedTime && s.available);
      if (matchedSlot) return matchedSlot.assignedPro;
    }
    return activePros[0] || null;
  }, [isAnyProMode, explicitlyChosenPro, selectedTime, daySlots, activePros]);

  const anyProNextSlot = useMemo(() => {
    if (activePros.length === 0) return null;
    const candidates = activePros
      .map((p) =>
        getNextAvailableSlot(
          p.id,
          businessHours,
          bookedSlots,
          selectedService?.durationMinutes || 30
        )
      )
      .filter((c): c is { date: string; time: string; formatted: string } => Boolean(c));
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    return candidates[0];
  }, [activePros, businessHours, bookedSlots, selectedService]);

  const completedStepsCount = useMemo(() => {
    if (receipt) return 5;
    let count = 0;
    if (selectedService) count++;
    if (resolvedProForSlot || isAnyProMode) count++;
    if (selectedDate && selectedTime) count++;
    if (clientName.trim().length >= 2 && clientPhone.replace(/\D/g, '').length >= 8) count++;
    return count;
  }, [receipt, selectedService, resolvedProForSlot, isAnyProMode, selectedDate, selectedTime, clientName, clientPhone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedService) {
      setErrorMsg('Selecione um serviço.');
      return;
    }
    if (!resolvedProForSlot) {
      setErrorMsg('Nenhum profissional disponível encontrado.');
      return;
    }
    if (!selectedDate || !selectedTime) {
      setErrorMsg('Escolha uma data e um horário disponível.');
      return;
    }
    if (clientName.trim().length < 2) {
      setErrorMsg('Informe seu nome completo.');
      return;
    }
    if (clientPhone.replace(/\D/g, '').length < 8) {
      setErrorMsg('Informe um WhatsApp ou telefone válido com DDD.');
      return;
    }
    if (clientEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setErrorMsg('E-mail inválido. Deixe em branco ou informe um e-mail válido.');
      return;
    }

    setSubmitting(true);
    try {
      const id = await createAppointmentAtomic({
        professionalId: resolvedProForSlot.id,
        professionalName: resolvedProForSlot.name,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        servicePrice: selectedService.price,
        durationMinutes: selectedService.durationMinutes,
        date: selectedDate,
        time: selectedTime,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientEmail: clientEmail.trim(),
        notes: notes.trim(),
        paymentMethod,
      });

      setReceipt({
        id,
        professionalName: resolvedProForSlot.name,
        serviceName: selectedService.name,
        servicePrice: selectedService.price,
        durationMinutes: selectedService.durationMinutes,
        date: selectedDate,
        time: selectedTime,
        clientName: clientName.trim(),
        paymentMethod,
      });
      setSelectedTime('');
      setNotes('');
    } catch (err) {
      console.error(err);
      setErrorMsg('Não foi possível concluir o agendamento agora. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappConfirmUrl = receipt
    ? `https://wa.me/${shopConfig.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
        `Olá ${shopConfig.shopName}! Acabei de solicitar um agendamento:\n` +
          `Cliente: ${receipt.clientName}\n` +
          `Serviço: ${receipt.serviceName} (${formatCurrencyBRL(receipt.servicePrice)} · ${receipt.durationMinutes} min)\n` +
          `Profissional: ${receipt.professionalName}\n` +
          `Data: ${formatDateBRShort(receipt.date)} às ${receipt.time}\n` +
          `Pagamento: ${receipt.paymentMethod}`
      )}`
    : '#';

  const stepsMeta = [
    { num: '01', label: 'Serviço' },
    { num: '02', label: 'Profissional' },
    { num: '03', label: 'Data e Hora' },
    { num: '04', label: 'Seus Dados' },
    { num: '05', label: 'Confirmação' },
  ];

  return (
    <section
      id="agendar"
      className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/40 dark:bg-[#0D0D0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div data-gsap-reveal className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[#9e7c16] dark:text-[#D4AF37]">
            Agendamento em tempo real
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
            Reserve seu horário sem espera
          </h2>
          <p className="mt-3 text-base text-neutral-600 dark:text-neutral-400">
            Siga os passos abaixo para garantir seu corte ou barba com confirmação direta no WhatsApp.
          </p>
        </div>

        {/* Clean 5-Step Progress Rail */}
        <ol className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {stepsMeta.map((step, idx) => {
            const done = idx < completedStepsCount;
            const current = idx === completedStepsCount || (receipt && idx === 4);
            return (
              <li
                key={step.num}
                className={`min-w-0 rounded-xl border px-3 sm:px-3.5 py-2.5 flex items-center gap-2 transition-colors ${
                  done || current
                    ? 'border-[#D4AF37]/60 bg-white dark:bg-[#141414]'
                    : 'border-neutral-200 dark:border-neutral-800/80 bg-white/60 dark:bg-[#101010]'
                }`}
              >
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    done || current
                      ? 'text-[#9e7c16] dark:text-[#D4AF37]'
                      : 'text-neutral-400 dark:text-neutral-500'
                  }`}
                >
                  {step.num}.
                </span>
                <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>

        {receipt ? (
          /* Step 5: Confirmação Completa */
          <div className="mt-10 max-w-2xl rounded-3xl border border-emerald-500/35 bg-white dark:bg-[#141414] p-6 sm:p-8 shadow-sm transition-all duration-200">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  05. Confirmação do agendamento
                </p>
                <h3 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white">
                  Solicitação registrada na agenda
                </h3>
                <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                  Para agilizar o atendimento e confirmar sua cadeira, envie os dados pelo botão do WhatsApp abaixo.
                </p>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-neutral-200 dark:border-neutral-800 text-sm">
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Cliente</dt>
                <dd className="font-semibold text-neutral-950 dark:text-white mt-0.5">
                  {receipt.clientName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Profissional</dt>
                <dd className="font-semibold text-neutral-950 dark:text-white mt-0.5">
                  {receipt.professionalName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Serviço</dt>
                <dd className="font-semibold text-neutral-950 dark:text-white mt-0.5 tabular-nums">
                  {receipt.serviceName} · {formatCurrencyBRL(receipt.servicePrice)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Duração estimada</dt>
                <dd className="font-mono font-semibold text-neutral-950 dark:text-white mt-0.5 tabular-nums">
                  {receipt.durationMinutes} minutos
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Data e horário</dt>
                <dd className="font-mono font-semibold text-[#9e7c16] dark:text-[#D4AF37] mt-0.5 tabular-nums">
                  {formatDateBRShort(receipt.date)} às {receipt.time}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Pagamento no local</dt>
                <dd className="font-semibold text-neutral-950 dark:text-white mt-0.5">
                  {receipt.paymentMethod}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={whatsappConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 min-h-[44px] text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar confirmação via WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="inline-flex items-center justify-center rounded-xl border border-neutral-300 dark:border-neutral-700 px-5 py-3 min-h-[44px] text-sm font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Fazer outro agendamento
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Steps 1, 2, 3 */}
            <div className="lg:col-span-7 min-w-0 w-full space-y-8">
              {/* Step 1: Serviço */}
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-neutral-950 dark:text-white">
                  <Scissors className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
                  <span>01. Escolha o serviço</span>
                </div>

                <div
                  data-gsap-stagger-group
                  className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                >
                  {activeServices.map((srv) => {
                    const isSelected = srv.id === selectedService?.id;
                    const lower = srv.name.toLowerCase();
                    const isDetail =
                      (lower.includes('barba') && !lower.includes('corte')) ||
                      lower.includes('sobrancelha');
                    const thumb = isDetail ? SERVICE_SHAVE_IMAGE : SERVICE_CUT_IMAGE;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        data-gsap-stagger-item
                        onClick={() => setSelectedServiceId(srv.id)}
                        className={`w-full min-w-0 text-left rounded-2xl border p-4 transition-all duration-150 active:scale-[0.98] cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'border-[#D4AF37] bg-white dark:bg-[#161616] ring-1 ring-[#D4AF37]/40'
                            : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] hover:border-neutral-300 dark:hover:border-neutral-700'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-base font-bold text-neutral-950 dark:text-white break-words">
                            {srv.name}
                          </p>
                          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">
                            {srv.description}
                          </p>
                          <div className="mt-2 flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 tabular-nums">
                            <span className="font-mono font-semibold text-neutral-950 dark:text-white">
                              {formatCurrencyBRL(srv.price)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{srv.durationMinutes} min</span>
                          </div>
                        </div>
                        {thumb && (
                          <ResilientImage
                            src={thumb}
                            alt={srv.name}
                            className="w-14 h-14 rounded-xl object-cover border border-neutral-200 dark:border-neutral-800 shrink-0 hidden sm:block"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Profissional ou Qualquer Disponível */}
              <div>
                <div className="flex items-center gap-2.5 text-sm font-semibold text-neutral-950 dark:text-white">
                  <User className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37]" />
                  <span>02. Escolha o profissional</span>
                </div>

                <div
                  data-gsap-stagger-group
                  className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4"
                >
                  {activePros.map((pro) => {
                    const isSelected = !isAnyProMode && pro.id === explicitlyChosenPro?.id;
                    const nextSlot = getNextAvailableSlot(
                      pro.id,
                      businessHours,
                      bookedSlots,
                      selectedService?.durationMinutes || 30
                    );
                    return (
                      <button
                        key={pro.id}
                        type="button"
                        data-gsap-stagger-item
                        onClick={() => setSelectedProId(pro.id)}
                        className={`text-left rounded-2xl border p-4 transition-all duration-150 active:scale-[0.98] flex items-center gap-4 cursor-pointer ${
                          isSelected
                            ? 'border-[#D4AF37] bg-white dark:bg-[#161616] ring-1 ring-[#D4AF37]/40'
                            : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] hover:border-neutral-300 dark:hover:border-neutral-700'
                        }`}
                      >
                        <ResilientImage
                          src={pro.photoUrl}
                          fallbackSrc={pro.id === 'joao' ? JOAO_PHOTO_FALLBACK : undefined}
                          alt={pro.name}
                          className="w-16 h-16 rounded-2xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-display text-base font-bold text-neutral-950 dark:text-white truncate">
                            {pro.name}
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {pro.role}
                          </p>
                          <p className="mt-1.5 text-xs font-mono font-medium text-[#9e7c16] dark:text-[#D4AF37] tabular-nums">
                            Próximo: {nextSlot ? nextSlot.formatted : 'Sem vagas'}
                          </p>
                        </div>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    data-gsap-stagger-item
                    onClick={() => setSelectedProId(ANY_PRO_ID)}
                    className={`text-left rounded-2xl border p-4 transition-all duration-150 active:scale-[0.98] flex items-center gap-4 cursor-pointer ${
                      isAnyProMode
                        ? 'border-[#D4AF37] bg-white dark:bg-[#161616] ring-1 ring-[#D4AF37]/40'
                        : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] hover:border-neutral-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-[#1c1c1c] border border-neutral-200 dark:border-neutral-700 flex items-center justify-center shrink-0 text-[#9e7c16] dark:text-[#D4AF37]">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-neutral-950 dark:text-white">
                        Qualquer profissional disponível
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Mais flexibilidade de horário
                      </p>
                      <p className="mt-1.5 text-xs font-mono font-medium text-[#9e7c16] dark:text-[#D4AF37] tabular-nums">
                        Próximo: {anyProNextSlot ? anyProNextSlot.formatted : 'Sem vagas'}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Step 3: Data & Horário */}
              <div className="min-w-0 w-full">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-neutral-950 dark:text-white">
                  <Calendar className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
                  <span>03. Escolha data e horário</span>
                </div>

                <div className="mt-4 w-full max-w-full flex items-center gap-2 overflow-x-auto pb-2 overscroll-x-contain">
                  {upcomingDates.map((d) => {
                    const isSelected = d.dateStr === selectedDate;
                    return (
                      <button
                        key={d.dateStr}
                        type="button"
                        onClick={() => setSelectedDate(d.dateStr)}
                        className={`px-3.5 py-2.5 rounded-xl border text-left transition-all shrink-0 min-h-[44px] cursor-pointer ${
                          isSelected
                            ? 'border-[#D4AF37] bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                            : d.isOpen
                              ? 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700'
                              : 'border-neutral-200/60 dark:border-neutral-800/60 bg-neutral-100/60 dark:bg-[#101010] text-neutral-400 dark:text-neutral-600'
                        }`}
                      >
                        <div className="text-[11px] font-medium capitalize whitespace-nowrap">
                          {d.label}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums opacity-80">
                          {d.isOpen ? d.shortDate : 'Fechado'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-3">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Horários para {formatDateBRShort(selectedDate)}
                    </span>
                    <span className="tabular-nums">
                      {daySlots.filter((s) => s.available).length} disponíveis
                    </span>
                  </div>

                  {daySlots.length === 0 ? (
                    <p className="py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
                      Barbearia fechada nesta data. Selecione outro dia acima.
                    </p>
                  ) : daySlots.every((s) => !s.available) ? (
                    <p className="py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
                      Todos os horários disponíveis deste dia já passaram ou foram preenchidos. Escolha outra data acima.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-2.5">
                      {daySlots.map((slot) => {
                        const isPicked = selectedTime === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`min-h-[44px] rounded-xl border font-mono text-sm font-medium tabular-nums transition-all ${
                              !slot.available
                                ? 'border-neutral-200/50 dark:border-neutral-800/50 bg-neutral-100 dark:bg-neutral-900/50 text-neutral-400 dark:text-neutral-600 line-through cursor-not-allowed'
                                : isPicked
                                  ? 'border-[#D4AF37] bg-[#D4AF37] text-neutral-950 font-bold cursor-pointer'
                                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#181818] text-neutral-900 dark:text-neutral-100 hover:border-[#D4AF37] cursor-pointer'
                            }`}
                          >
                            {slot.time}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Step 4 Dados do Cliente & Summary */}
            <form
              data-gsap-reveal
              onSubmit={handleSubmit}
              className="lg:col-span-5 min-w-0 w-full rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-5 sm:p-8 space-y-5 lg:sticky lg:top-24"
            >
              <div>
                <h3 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
                  04. Seus dados e confirmação
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Revise o resumo abaixo e preencha seus dados para concluir.
                </p>
              </div>

              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500 dark:text-neutral-400">Serviço</span>
                  <span className="font-semibold text-neutral-950 dark:text-white text-right">
                    {selectedService?.name || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500 dark:text-neutral-400">Profissional</span>
                  <span className="font-semibold text-neutral-950 dark:text-white text-right">
                    {resolvedProForSlot
                      ? isAnyProMode && !selectedTime
                        ? 'Qualquer disponível'
                        : resolvedProForSlot.name
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500 dark:text-neutral-400">Data e hora</span>
                  <span className="font-mono font-semibold text-[#9e7c16] dark:text-[#D4AF37] tabular-nums text-right">
                    {selectedTime
                      ? `${formatDateBRShort(selectedDate)} · ${selectedTime}`
                      : 'Selecione um horário'}
                  </span>
                </div>
                <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                    Valor ({selectedService?.durationMinutes || 30} min)
                  </span>
                  <span className="font-mono text-base font-bold text-neutral-950 dark:text-white tabular-nums">
                    {selectedService ? formatCurrencyBRL(selectedService.price) : '—'}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="client-name"
                    className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    Nome completo *
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    required
                    maxLength={100}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Lucas Silva"
                    className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] px-3.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="client-phone"
                    className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    Telefone / WhatsApp *
                  </label>
                  <input
                    id="client-phone"
                    type="tel"
                    required
                    maxLength={30}
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="(21) 99999-9999"
                    className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] px-3.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="client-email"
                    className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    E-mail (opcional)
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    maxLength={120}
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] px-3.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="payment-method"
                    className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    Forma de pagamento no local
                  </label>
                  <select
                    id="payment-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] px-3.5 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-[#D4AF37]"
                  >
                    {shopConfig.paymentMethods.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    Observações (opcional)
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={2}
                    maxLength={400}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferência de corte, degradê ou observação..."
                    className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] p-3 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-bold tracking-tight hover:opacity-90 disabled:opacity-50 transition-all active:scale-[0.99] cursor-pointer"
              >
                {submitting ? 'Confirmando reserva...' : 'Confirmar Agendamento'}
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
};
