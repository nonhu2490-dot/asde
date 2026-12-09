import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Instagram, Lock, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { BARBERSHOP_LOGO_FALLBACK } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';

interface FooterProps {
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdmin }) => {
  const { shopConfig, services, businessHours } = useShop();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const closePrivacyBtnRef = useRef<HTMLButtonElement | null>(null);

  const activeServices = services.filter((s) => s.active);
  const openDays = businessHours
    .filter((h) => h.isOpen && h.intervals.length > 0)
    .sort((a, b) => a.dayIndex - b.dayIndex);

  useEffect(() => {
    if (!privacyOpen) return;
    closePrivacyBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPrivacyOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [privacyOpen]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#080808] pt-14 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Col 1: Brand Summary */}
        <div className="space-y-4 min-w-0">
          <div className="flex items-center gap-3.5">
            <ResilientImage
              src={shopConfig.logoUrl}
              fallbackSrc={BARBERSHOP_LOGO_FALLBACK}
              alt={shopConfig.shopName}
              className="w-11 h-11 rounded-xl object-cover border border-neutral-200 dark:border-neutral-800 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-neutral-950 dark:text-white truncate">
                {shopConfig.shopName}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Nova Iguaçu · RJ
              </p>
            </div>
          </div>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed break-words">
            {shopConfig.slogan}
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-500 break-words">
            {shopConfig.address}
          </p>
        </div>

        {/* Col 2: Links Rápidos */}
        <div>
          <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Navegação
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-neutral-600 dark:text-neutral-400">
            <li>
              <a href="#servicos" className="hover:text-[#9e7c16] dark:hover:text-[#D4AF37]">
                Serviços
              </a>
            </li>
            <li>
              <a href="#agendar" className="hover:text-[#9e7c16] dark:hover:text-[#D4AF37]">
                Agendar horário
              </a>
            </li>
            <li>
              <a href="#profissionais" className="hover:text-[#9e7c16] dark:hover:text-[#D4AF37]">
                Profissionais
              </a>
            </li>
            <li>
              <a href="#planos" className="hover:text-[#9e7c16] dark:hover:text-[#D4AF37]">
                Planos mensais
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#9e7c16] dark:hover:text-[#D4AF37]">
                Dúvidas frequentes
              </a>
            </li>
          </ul>
        </div>

        {/* Col 3: Serviços & Horários */}
        <div>
          <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Serviços e Horários
          </h3>
          <ul className="mt-3 space-y-1.5 text-xs text-neutral-600 dark:text-neutral-400">
            {activeServices.map((srv) => (
              <li key={srv.id}>{srv.name}</li>
            ))}
          </ul>
          <div className="mt-4 pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-1 text-[11px] text-neutral-500 dark:text-neutral-500 tabular-nums">
            {openDays.map((d) => (
              <p key={d.dayKey}>
                {d.dayName.split('-')[0]}: {d.intervals.join(' | ')}
              </p>
            ))}
          </div>
        </div>

        {/* Col 4: Canais, App & Admin */}
        <div className="space-y-4">
          <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Canais e Acesso
          </h3>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={shopConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 min-h-[40px] text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-[#D4AF37] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>WhatsApp</span>
            </a>

            <a
              href={shopConfig.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 min-h-[40px] text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-[#D4AF37] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-[#9e7c16] dark:text-[#D4AF37]" />
              <span>{shopConfig.instagramHandle}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 min-h-[40px] text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-[#D4AF37] transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Área Admin</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Política de Privacidade
            </button>

            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#9e7c16] dark:hover:text-[#D4AF37] cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Voltar ao topo</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-neutral-200/70 dark:border-neutral-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-neutral-500 dark:text-neutral-500">
        <span>
          © {new Date().getFullYear()} {shopConfig.shopName}. Todos os direitos reservados.
        </span>
        <span>Comendador Soares · Nova Iguaçu - RJ</span>
      </div>

      {/* Accessible Privacy Policy Modal */}
      {privacyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 sm:p-8 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#9e7c16] dark:text-[#D4AF37]" />
                <h2
                  id="privacy-modal-title"
                  className="font-display text-lg font-bold text-neutral-950 dark:text-white"
                >
                  Política de Privacidade
                </h2>
              </div>
              <button
                ref={closePrivacyBtnRef}
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="Fechar política de privacidade"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>
                A <strong>{shopConfig.shopName}</strong> coleta exclusivamente os dados necessários para realizar e confirmar seu agendamento (nome, telefone/WhatsApp, e-mail opcional e observações de atendimento).
              </p>
              <p>
                Suas informações ficam protegidas no sistema de agenda da barbearia com acesso restrito aos administradores autorizados e não são compartilhadas com terceiros para fins publicitários.
              </p>
              <p>
                Caso deseje atualizar ou solicitar a exclusão de seus registros de agendamento, entre em contato diretamente pelo WhatsApp oficial da barbearia.
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
