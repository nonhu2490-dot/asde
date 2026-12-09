import React, { useMemo } from 'react';
import { ArrowRight, Clock, Scissors, Sparkles } from 'lucide-react';
import { SERVICE_CUT_IMAGE, SERVICE_SHAVE_IMAGE } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { formatCurrencyBRL } from '../lib/schedule';
import { ResilientImage } from './ResilientImage';
import { SpatialTiltCard } from './SpatialTiltCard';

interface ServicesSectionProps {
  onSelectService: (serviceId: string) => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({ onSelectService }) => {
  const { services } = useShop();
  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const handleChoose = (serviceId: string) => {
    onSelectService(serviceId);
    const el = document.getElementById('agendar');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="servicos"
      className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-white dark:bg-[#0A0A0A]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          data-gsap-reveal
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#9e7c16] dark:text-[#D4AF37]">
              Menu de cuidados
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
              Serviços sob medida para o seu estilo
            </h2>
          </div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Escolha o atendimento ideal e agende em segundos
          </p>
        </div>

        <div
          data-gsap-stagger-group
          className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {activeServices.map((srv, idx) => {
            const lower = srv.name.toLowerCase();
            const isShaveOnly =
              (lower.includes('barba') && !lower.includes('corte')) ||
              lower.includes('sobrancelha');
            const thumb = isShaveOnly ? SERVICE_SHAVE_IMAGE : SERVICE_CUT_IMAGE;

            return (
              <div key={srv.id} data-gsap-stagger-item className="flex min-w-0">
                <SpatialTiltCard
                  intensity={5}
                  className="w-full min-w-0 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#121212] p-5 sm:p-6 flex flex-col justify-between hover:border-[#D4AF37]/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white dark:bg-[#1A1A1A] border border-neutral-200 dark:border-neutral-800 text-[#9e7c16] dark:text-[#D4AF37]">
                        {isShaveOnly ? (
                          <Sparkles className="w-4 h-4" />
                        ) : (
                          <Scissors className="w-4 h-4" />
                        )}
                      </span>
                      <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="mt-4 aspect-[16/9] rounded-2xl overflow-hidden border border-neutral-200/80 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900">
                      <ResilientImage
                        src={thumb}
                        alt={srv.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <h3 className="mt-5 font-display text-xl font-bold text-neutral-950 dark:text-white">
                      {srv.name}
                    </h3>
                    <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {srv.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-neutral-200 dark:border-neutral-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xl font-bold text-neutral-950 dark:text-white tabular-nums">
                        {formatCurrencyBRL(srv.price)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#9e7c16] dark:text-[#D4AF37]" />
                        {srv.durationMinutes} min
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleChoose(srv.id)}
                      className="group w-full inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-4 py-3 min-h-[44px] text-xs font-bold hover:opacity-90 transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <span>Escolher serviço</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                    </button>
                  </div>
                </SpatialTiltCard>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
