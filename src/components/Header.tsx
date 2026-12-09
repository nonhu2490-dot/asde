import React, { useEffect, useState } from 'react';
import { Lock, Menu, Moon, Sun, X } from 'lucide-react';
import { BARBERSHOP_LOGO_FALLBACK } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  onOpenAdmin: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenAdmin }) => {
  const { shopConfig, theme, setLocalTheme } = useShop();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { href: '#servicos', label: 'Serviços' },
    { href: '#agendar', label: 'Agendar' },
    { href: '#profissionais', label: 'Profissionais' },
    { href: '#planos', label: 'Planos' },
    { href: '#contato', label: 'Contato' },
  ];

  const mobileLinks = [
    { href: '#servicos', label: 'Serviços' },
    { href: '#agendar', label: 'Agendar horário' },
    { href: '#profissionais', label: 'Profissionais' },
    { href: '#planos', label: 'Planos mensais' },
    { href: '#produtos', label: 'Produtos' },
    { href: '#sobre', label: 'Quem Somos' },
    { href: '#horarios', label: 'Horários e Pagamentos' },
    { href: '#contato', label: 'Localização & Contato' },
    { href: '#faq', label: 'Perguntas Frequentes' },
  ];

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  const isTopDarkOverlay = !scrolled && theme === 'dark';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 dark:bg-[#0D0D0D]/92 backdrop-blur-md border-b border-[#D4AF37]/30 shadow-[0_8px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.5)]'
          : theme === 'dark'
            ? 'bg-gradient-to-b from-black/75 via-black/45 to-transparent border-b border-transparent'
            : 'bg-gradient-to-b from-white/95 via-white/80 to-transparent border-b border-neutral-200/60'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Brand Lockup (single clean text line) */}
        <a
          href="#topo"
          className="flex items-center gap-2 sm:gap-3 min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
        >
          <ResilientImage
            src={shopConfig.logoUrl}
            fallbackSrc={BARBERSHOP_LOGO_FALLBACK}
            alt={shopConfig.shopName}
            loading="eager"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-[#D4AF37]/40 shrink-0"
          />
          <span
            className={`font-display text-sm sm:text-lg font-bold tracking-tight truncate transition-colors ${
              isTopDarkOverlay
                ? 'text-white'
                : 'text-neutral-950 dark:text-neutral-50'
            }`}
          >
            {shopConfig.shopName}
          </span>
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-full after:bg-[#D4AF37] after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200 ${
                isTopDarkOverlay
                  ? 'text-neutral-200 hover:text-white'
                  : 'text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href="#agendar"
            className="inline-flex items-center justify-center rounded-xl bg-[#D4AF37] text-neutral-950 px-3 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-bold hover:bg-[#c5a02e] transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 shadow-sm"
          >
            Agendar agora
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
            className={`md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border transition-colors cursor-pointer ${
              isTopDarkOverlay
                ? 'border-white/25 bg-black/40 text-white hover:bg-black/60'
                : 'border-neutral-200 bg-white/80 dark:bg-transparent dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Accessible Full-Width Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] px-4 py-5 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
          <nav aria-label="Menu mobile" className="grid grid-cols-1 gap-1">
            {mobileLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleNavClick}
                className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center gap-2.5">
            <PWAInstallButton variant="primary" className="flex-1" />

            <button
              type="button"
              onClick={() => setLocalTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
