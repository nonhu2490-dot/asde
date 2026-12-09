import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Instagram,
  MapPin,
  MessageCircle,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { JOAO_PHOTO_FALLBACK } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { formatCurrencyBRL, getNextAvailableSlot, getShopOpenStatus } from '../lib/schedule';
import { ClipperShowcase3D } from './ClipperShowcase3D';
import { KineticBarberEmblem } from './KineticBarberEmblem';
import { ResilientImage } from './ResilientImage';
import { SpatialTiltCard } from './SpatialTiltCard';

interface CatalogSectionsProps {
  onSelectProfessional: (proId: string) => void;
}

export const CatalogSections: React.FC<CatalogSectionsProps> = ({ onSelectProfessional }) => {
  const {
    shopConfig,
    plans,
    products,
    professionals,
    businessHours,
    bookedSlots,
  } = useShop();

  const [copiedAddress, setCopiedAddress] = useState(false);

  const activePlans = plans.filter((p) => p.active);
  const activeProducts = products.filter((p) => p.active);
  const activePros = professionals.filter((p) => p.active);

  const openStatus = getShopOpenStatus(businessHours);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    shopConfig.address
  )}`;

  const cleanWaDigits = shopConfig.whatsappNumber.replace(/\D/g, '');
  const getWaLink = (text: string) =>
    `https://wa.me/${cleanWaDigits}?text=${encodeURIComponent(text)}`;

  const handleBookWithPro = (proId: string) => {
    onSelectProfessional(proId);
    const el = document.getElementById('agendar');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(shopConfig.address);
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2500);
    } catch {
      setCopiedAddress(false);
    }
  };

  return (
    <>
      {/* Profissionais */}
      <section
        id="profissionais"
        className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-white dark:bg-[#0A0A0A]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-gsap-reveal
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
          >
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[#9e7c16] dark:text-[#D4AF37]">
                Nossa equipe
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
                Profissionais dedicados ao seu visual
              </h2>
            </div>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Agende diretamente com o profissional de sua preferência
            </p>
          </div>

          <div
            data-gsap-stagger-group
            className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {activePros.map((pro) => {
              const nextSlot = getNextAvailableSlot(pro.id, businessHours, bookedSlots, 30);
              return (
                <div key={pro.id} data-gsap-stagger-item className="flex min-w-0">
                  <SpatialTiltCard
                    intensity={5}
                    className="w-full min-w-0 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#121212] p-5 sm:p-8 flex flex-col justify-between hover:border-[#D4AF37]/60 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-4">
                        <ResilientImage
                          src={pro.photoUrl}
                          fallbackSrc={pro.id === 'joao' ? JOAO_PHOTO_FALLBACK : undefined}
                          alt={pro.name}
                          className="w-20 h-20 rounded-2xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-xl font-bold text-neutral-950 dark:text-white truncate">
                            {pro.name}
                          </h3>
                          <p className="text-xs font-medium text-[#9e7c16] dark:text-[#D4AF37]">
                            {pro.role}
                          </p>
                          <p className="mt-1.5 font-mono text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                            Próx. horário: {nextSlot ? nextSlot.formatted : 'Consulte a agenda'}
                          </p>
                        </div>
                      </div>

                      <p className="mt-5 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        {pro.bio}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBookWithPro(pro.id)}
                      className="group mt-7 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-5 py-3 min-h-[46px] text-sm font-semibold hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <span>Agendar com {pro.name}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
                    </button>
                  </SpatialTiltCard>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Planos */}
      <section
        id="planos"
        className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/40 dark:bg-[#0D0D0D]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-gsap-reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[#9e7c16] dark:text-[#D4AF37]">
                Assinaturas mensais
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
                Planos para manter o visual sempre em dia
              </h2>
            </div>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Sem fidelidade oculta · Agendamento rápido
            </p>
          </div>

          <div
            data-gsap-stagger-group
            className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {activePlans.map((plan) => (
              <div key={plan.id} data-gsap-stagger-item className="flex min-w-0">
                <SpatialTiltCard
                  intensity={5}
                  className="w-full min-w-0 flex flex-col justify-between rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-5 sm:p-8"
                >
                  <div>
                    <h3 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
                      {plan.name}
                    </h3>
                    <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                      {plan.description}
                    </p>

                    <div className="mt-6 flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-bold text-neutral-950 dark:text-white tabular-nums">
                        {formatCurrencyBRL(plan.price)}
                      </span>
                      <span className="text-sm text-neutral-500 dark:text-neutral-400">
                        /{plan.billingCycle}
                      </span>
                    </div>

                    <div className="mt-6 pt-5 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
                      <div className="flex items-center gap-2.5 text-sm text-neutral-800 dark:text-neutral-200">
                        <Check className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
                        <span>Serviços inclusos: {plan.includedServices}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-sm text-neutral-800 dark:text-neutral-200">
                        <Check className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
                        <span>Atendimento ilimitado no período</span>
                      </div>
                    </div>
                  </div>

                  <a
                    href={getWaLink(`Olá! Tenho interesse em assinar o plano: ${plan.name}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-8 inline-flex items-center justify-center gap-2 w-full min-h-[46px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold hover:opacity-90 transition-all active:scale-[0.98]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Assinar pelo WhatsApp</span>
                  </a>
                </SpatialTiltCard>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Produtos */}
      <section
        id="produtos"
        className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-white dark:bg-[#0A0A0A]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-gsap-reveal className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9e7c16] dark:text-[#D4AF37]">
              Catálogo da barbearia
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
              Produtos selecionados
            </h2>
          </div>

          {activeProducts.length === 0 ? (
            <div
              data-gsap-reveal
              className="mt-10 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#121212] px-6 py-14 text-center"
            >
              <div className="mx-auto w-12 h-12 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-500 dark:text-neutral-400">
                <Package className="w-5 h-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-neutral-950 dark:text-white">
                Nenhum produto adicionado
              </h3>
              <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                Os produtos cadastrados pela equipe da {shopConfig.shopName} aparecerão aqui automaticamente.
              </p>
            </div>
          ) : (
            <div
              data-gsap-stagger-group
              className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {activeProducts.map((product) => (
                <div key={product.id} data-gsap-stagger-item className="flex min-w-0">
                  <SpatialTiltCard
                    intensity={5}
                    className="w-full min-w-0 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#121212] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                        <ResilientImage
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                      </div>
                      <div className="p-6">
                        <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                          <span>{product.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{product.stock} em estoque</span>
                        </div>
                        <h3 className="mt-2 font-display text-lg font-bold text-neutral-950 dark:text-white">
                          {product.name}
                        </h3>
                        <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                          {product.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
                      <span className="font-mono text-lg font-bold text-neutral-950 dark:text-white tabular-nums">
                        {formatCurrencyBRL(product.price)}
                      </span>
                      <a
                        href={getWaLink(
                          `Olá! Gostaria de reservar o produto: ${product.name} (${formatCurrencyBRL(product.price)})`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-4 py-2 min-h-[40px] text-xs font-semibold hover:opacity-90 transition-all active:scale-95"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Reservar</span>
                      </a>
                    </div>
                  </SpatialTiltCard>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Sobre / Quem Somos */}
      <section
        id="sobre"
        className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/40 dark:bg-[#0D0D0D]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div data-gsap-reveal className="lg:col-span-6 min-w-0 space-y-5">
              <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#9e7c16] dark:text-[#D4AF37]">
                <KineticBarberEmblem className="w-5 h-5" />
                <span>Sobre a barbearia</span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
                Estilo visual adequado para cada cliente
              </h2>

              <p className="text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {shopConfig.slogan} Unimos técnica apurada de corte e barba, pontualidade no agendamento e atenção aos detalhes em Comendador Soares.
              </p>

              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-semibold text-neutral-950 dark:text-white">
                    Atendimento sem filas
                  </p>
                  <p className="mt-1 text-neutral-600 dark:text-neutral-400">
                    Horário reservado online para você chegar e sentar na cadeira sem espera desnecessária.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-neutral-950 dark:text-white">
                    Acabamento na régua
                  </p>
                  <p className="mt-1 text-neutral-600 dark:text-neutral-400">
                    Ferramentas higienizadas, lâmina precisa e foco no formato ideal para o seu estilo.
                  </p>
                </div>
              </div>
            </div>

            <div data-gsap-reveal className="lg:col-span-6 min-w-0">
              <ClipperShowcase3D />
            </div>
          </div>
        </div>
      </section>

      {/* Horário de Funcionamento & Formas de Pagamento */}
      <section
        id="horarios"
        className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-white dark:bg-[#0A0A0A]"
      >
        <div
          data-gsap-stagger-group
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          <div
            data-gsap-stagger-item
            className="lg:col-span-7 min-w-0 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#121212] p-5 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#9e7c16] dark:text-[#D4AF37]">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Horário de funcionamento</span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  openStatus.isOpenNow
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{openStatus.currentLabel}</span>
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Agenda semanal da barbearia
            </h2>

            <div className="mt-6 divide-y divide-neutral-200 dark:divide-neutral-800">
              {businessHours
                .slice()
                .sort((a, b) => a.dayIndex - b.dayIndex)
                .map((day) => (
                  <div
                    key={day.dayKey}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {day.dayName}
                    </span>
                    <span
                      className={`font-mono tabular-nums text-xs sm:text-sm ${
                        day.isOpen && day.intervals.length > 0
                          ? 'text-neutral-800 dark:text-neutral-200 font-medium'
                          : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                    >
                      {day.isOpen && day.intervals.length > 0
                        ? day.intervals.map((i) => i.replace('-', ' - ')).join('  |  ')
                        : 'Fechado'}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div
            data-gsap-stagger-item
            className="lg:col-span-5 min-w-0 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#121212] p-5 sm:p-8 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#9e7c16] dark:text-[#D4AF37]">
                <CreditCard className="w-4 h-4" />
                <span>Formas de pagamento</span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
                Facilidade no atendimento
              </h3>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                Escolha a opção mais prática ao concluir seu corte ou assinatura.
              </p>

              <ul className="mt-6 divide-y divide-neutral-200 dark:divide-neutral-800">
                {shopConfig.paymentMethods.map((method) => (
                  <li
                    key={method}
                    className="py-3 flex items-center justify-between text-sm font-medium text-neutral-900 dark:text-neutral-100"
                  >
                    <span>{method}</span>
                    <Check className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37]" />
                  </li>
                ))}
              </ul>
            </div>

            <a
              href="#agendar"
              className="mt-8 inline-flex items-center justify-center w-full min-h-[46px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-semibold text-neutral-900 dark:text-white hover:border-[#D4AF37] transition-all active:scale-[0.98]"
            >
              Escolher horário disponível
            </a>
          </div>
        </div>
      </section>

      {/* Localização & Contato */}
      <section
        id="contato"
        className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-white dark:bg-[#0A0A0A]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-gsap-reveal
            className="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#121212] p-5 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-7 min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-semibold">
                <span className="text-[#9e7c16] dark:text-[#D4AF37]">Localização & Contato</span>
                <span aria-hidden="true" className="text-neutral-400">·</span>
                <span
                  className={
                    openStatus.isOpenNow
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }
                >
                  {openStatus.currentLabel} ({openStatus.detail})
                </span>
              </div>

              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
                Venha nos visitar em Nova Iguaçu
              </h2>

              <div className="mt-4 flex items-start gap-2.5 text-sm sm:text-base text-neutral-700 dark:text-neutral-300">
                <MapPin className="w-5 h-5 text-[#9e7c16] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="break-words">{shopConfig.address}</span>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-3">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-5 py-3 min-h-[44px] text-sm font-semibold hover:opacity-90 transition-all active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>Como chegar</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-700 px-5 py-3 min-h-[44px] text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:border-[#D4AF37] transition-all active:scale-95 cursor-pointer"
                >
                  {copiedAddress ? (
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
                  )}
                  <span>{copiedAddress ? 'Endereço copiado' : 'Copiar endereço'}</span>
                </button>

                <a
                  href={shopConfig.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-700 px-5 py-3 min-h-[44px] text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:border-[#D4AF37] transition-all active:scale-95"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>WhatsApp</span>
                </a>

                <a
                  href={shopConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-700 px-5 py-3 min-h-[44px] text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:border-[#D4AF37] transition-all active:scale-95"
                >
                  <Instagram className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
                  <span className="truncate">{shopConfig.instagramHandle}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 min-w-0 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0A] p-5 sm:p-6 space-y-3">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Atendimento direto
              </p>
              <p className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Dúvidas sobre horários, planos ou produtos?
              </p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Fale direto pelo WhatsApp ou acompanhe os cortes recentes no Instagram oficial da barbearia.
              </p>
              <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                <span>Status atual</span>
                <span
                  className={
                    openStatus.isOpenNow
                      ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                      : 'font-semibold text-neutral-700 dark:text-neutral-300'
                  }
                >
                  {openStatus.currentLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
