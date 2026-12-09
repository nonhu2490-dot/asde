import React from 'react';
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  CreditCard,
  MapPin,
  Moon,
  Scissors,
  Sun,
  UserCheck,
} from 'lucide-react';
import { BARBERSHOP_LOGO_FALLBACK, HERO_BANNER_IMAGE } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { getNextAvailableSlot } from '../lib/schedule';
import { AlgorithmicGoldCanvas } from './AlgorithmicGoldCanvas';
import { KineticBarberEmblem } from './KineticBarberEmblem';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';
import { SpatialTiltCard } from './SpatialTiltCard';

export const HeroSection: React.FC = () => {
  const { shopConfig, professionals, businessHours, bookedSlots, theme, setLocalTheme } =
    useShop();

  const activePros = professionals.filter((p) => p.active);
  const featuredPro = activePros[0] || professionals[0];
  const nextSlot = featuredPro
    ? getNextAvailableSlot(featuredPro.id, businessHours, bookedSlots, 30)
    : null;

  return (
    <section
      id="topo"
      className="relative overflow-hidden border-b border-neutral-200 dark:border-neutral-800/80 bg-[#FAF9F6] dark:bg-[#0A0A0A] pt-20 sm:pt-24 transition-colors duration-200"
    >
      {/* Studio Environment Backdrop + Theme-Aware Readability Scrim */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <ResilientImage
          src={HERO_BANNER_IMAGE}
          alt=""
          loading="eager"
          fetchPriority="high"
          className="w-full h-full object-cover opacity-12 dark:opacity-30"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/92 via-[#FAF9F6]/85 to-white/96 dark:from-[#0A0A0A]/90 dark:via-[#0A0A0A]/80 dark:to-[#0A0A0A]/95"
      />

      <AlgorithmicGoldCanvas className="opacity-55" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 lg:pt-10 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-stretch">
          {/* Left Content Column */}
          <div className="lg:col-span-6 min-w-0 flex flex-col justify-between rounded-3xl border border-neutral-200/90 dark:border-white/12 bg-white/92 dark:bg-[#121212]/85 backdrop-blur-md p-5 sm:p-8 lg:p-10 shadow-[0_20px_50px_rgba(15,23,42,0.07)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-colors duration-200">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <KineticBarberEmblem className="w-6 h-6 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium tracking-wide text-[#9e7c16] dark:text-[#D4AF37] truncate">
                      {shopConfig.shopName} · Nova Iguaçu, RJ
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                      Barbearia Clássica & Visagismo
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLocalTheme(theme === 'dark' ? 'light' : 'dark')}
                  aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
                  title={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] shrink-0 rounded-xl border border-neutral-200 dark:border-white/15 bg-neutral-100/90 dark:bg-white/5 text-neutral-800 dark:text-neutral-200 hover:border-[#D4AF37] hover:text-[#9e7c16] dark:hover:text-[#D4AF37] transition-colors active:scale-95 cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>

              <h1 className="mt-6 font-display text-[clamp(1.85rem,6vw,3.75rem)] font-extrabold tracking-tight leading-[1.06] text-neutral-950 dark:text-white text-balance break-words">
                SEU ESTILO COMEÇA AQUI
              </h1>

              <p className="mt-4 text-sm sm:text-lg text-neutral-700 dark:text-neutral-200 leading-relaxed max-w-xl">
                Cortes precisos, barba bem cuidada e atendimento feito para valorizar a sua identidade.
              </p>

              <p className="mt-2.5 text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-xl">
                {shopConfig.slogan}
              </p>

              <div className="mt-5 flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-300">
                <MapPin className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="break-words">{shopConfig.address}</span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-white/10 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <a
                href="#agendar"
                className="group relative overflow-hidden inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#D4AF37] text-neutral-950 px-5 sm:px-6 py-3.5 min-h-[48px] text-sm font-bold tracking-tight hover:bg-[#e0bb48] transition-all duration-150 active:scale-[0.98] whitespace-nowrap shadow-[0_10px_28px_rgba(212,175,55,0.28)]"
              >
                <span>AGENDAR AGORA</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
              </a>

              <a
                href="#servicos"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-white/20 bg-neutral-100/80 dark:bg-white/5 text-neutral-900 dark:text-white px-5 py-3.5 min-h-[48px] text-sm font-semibold hover:border-[#D4AF37] hover:text-[#9e7c16] dark:hover:text-[#D4AF37] transition-colors duration-150 active:scale-[0.98] whitespace-nowrap"
              >
                <Scissors className="w-4 h-4" />
                <span>CONHECER SERVIÇOS</span>
              </a>

              <PWAInstallButton
                variant="compact"
                className="w-full sm:w-auto dark:!border-white/25 dark:!text-neutral-100 dark:hover:!bg-white/10"
              />
            </div>
          </div>

          {/* Right Media Column with 3D Spatial Tilt & Theme-Adapted Logo Showcase */}
          <div className="lg:col-span-6 min-w-0 flex">
            <SpatialTiltCard
              intensity={6}
              className="w-full min-w-0 relative rounded-3xl overflow-hidden border border-neutral-200/90 dark:border-white/12 bg-white dark:bg-black/85 flex flex-col justify-between min-h-[280px] sm:min-h-[380px] shadow-[0_20px_50px_rgba(15,23,42,0.08)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.55)] transition-colors duration-200"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(212,175,55,0.12),transparent_65%)] dark:bg-[radial-gradient(circle_at_50%_42%,rgba(212,175,55,0.16),transparent_65%)]"
              />

              <div className="relative z-10 flex-1 flex items-center justify-center p-3.5 sm:p-5 pb-0 dark:p-0">
                <div className="w-full h-full rounded-2xl dark:rounded-none bg-black dark:bg-transparent flex items-center justify-center overflow-hidden p-4 sm:p-6 dark:p-10 dark:pb-24">
                  <ResilientImage
                    src={shopConfig.logoUrl}
                    fallbackSrc={BARBERSHOP_LOGO_FALLBACK}
                    alt={`Logo ${shopConfig.shopName}`}
                    loading="eager"
                    fetchPriority="high"
                    className="w-full h-full max-h-[240px] sm:max-h-[300px] dark:max-h-[340px] object-contain"
                  />
                </div>
              </div>

              <div className="relative z-10 dark:absolute dark:bottom-0 dark:left-0 dark:right-0 dark:bg-gradient-to-t dark:from-black/90 dark:via-black/50 dark:to-transparent px-5 py-4 sm:px-8 sm:py-6 text-neutral-950 dark:text-white">
                <p className="text-xs font-medium text-[#9e7c16] dark:text-[#D4AF37]">
                  Atendimento com hora marcada · Comendador Soares
                </p>
                <p className="mt-1 font-display text-lg sm:text-2xl font-bold tracking-tight text-balance">
                  Precisão na lâmina, alinhamento e presença visual.
                </p>
              </div>
            </SpatialTiltCard>
          </div>
        </div>

        {/* Full-Width 4-Column Quick Status Strip */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div className="min-w-0 rounded-2xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#121212]/90 backdrop-blur-sm p-5 transition-colors hover:border-[#D4AF37]/60 shadow-[0_8px_24px_rgba(15,23,42,0.04)] dark:shadow-none">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>Próximo horário livre</span>
              <CalendarClock className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
            </div>
            <p className="mt-2 font-mono text-lg font-semibold text-neutral-950 dark:text-white tabular-nums truncate">
              {nextSlot ? nextSlot.formatted : 'Consulte a agenda'}
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#121212]/90 backdrop-blur-sm p-5 transition-colors hover:border-[#D4AF37]/60 shadow-[0_8px_24px_rgba(15,23,42,0.04)] dark:shadow-none">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>Profissional em destaque</span>
              <UserCheck className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0" />
            </div>
            <p className="mt-2 font-display text-lg font-bold text-neutral-950 dark:text-white truncate">
              {featuredPro ? featuredPro.name : 'João'}{' '}
              <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                · {activePros.length} {activePros.length === 1 ? 'disponível' : 'disponíveis'}
              </span>
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#121212]/90 backdrop-blur-sm p-5 transition-colors hover:border-[#D4AF37]/60 shadow-[0_8px_24px_rgba(15,23,42,0.04)] dark:shadow-none">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>Localização</span>
              <MapPin className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37]" />
            </div>
            <p className="mt-2 font-display text-base font-bold text-neutral-950 dark:text-white truncate">
              Comendador Soares
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              Nova Iguaçu · RJ
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#121212]/90 backdrop-blur-sm p-5 transition-colors hover:border-[#D4AF37]/60 shadow-[0_8px_24px_rgba(15,23,42,0.04)] dark:shadow-none">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>Formas de pagamento</span>
              <CreditCard className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37]" />
            </div>
            <p className="mt-2 text-sm font-semibold text-neutral-950 dark:text-white truncate">
              {shopConfig.paymentMethods.slice(0, 4).join(' · ')}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
              {shopConfig.paymentMethods.length} opções aceitas
            </p>
          </div>
        </div>

        {/* Smooth Scroll Indicator */}
        <div className="mt-8 flex justify-center">
          <a
            href="#servicos"
            aria-label="Explorar serviços da barbearia"
            className="inline-flex flex-col items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#9e7c16] dark:hover:text-[#D4AF37] transition-colors py-1 px-3"
          >
            <span>Explorar serviços</span>
            <ChevronDown className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
};
