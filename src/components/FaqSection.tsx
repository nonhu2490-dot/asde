import React, { useMemo, useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { formatCurrencyBRL } from '../lib/schedule';

export const FaqSection: React.FC = () => {
  const { shopConfig, businessHours, professionals, services, plans } = useShop();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const openDaysText = useMemo(() => {
    const openDays = businessHours
      .filter((d) => d.isOpen && d.intervals.length > 0)
      .sort((a, b) => a.dayIndex - b.dayIndex)
      .map((d) => `${d.dayName}: ${d.intervals.map((i) => i.replace('-', ' às ')).join(' e ')}`);
    return openDays.length > 0
      ? openDays.join(' · ')
      : 'Consulte a seção Horários ou nosso WhatsApp para confirmar os dias abertos.';
  }, [businessHours]);

  const faqs = useMemo(
    () => [
      {
        q: 'Como funciona o agendamento?',
        a: 'Você escolhe o serviço, seleciona o profissional ou a opção "Qualquer profissional disponível", define o dia e horário livre na agenda e preenche seus dados. Ao finalizar, enviamos um atalho pronto para confirmar via WhatsApp oficial da barbearia.',
      },
      {
        q: 'Quais são os horários de funcionamento?',
        a: openDaysText,
      },
      {
        q: 'Quais formas de pagamento são aceitas?',
        a: `Aceitamos no local: ${shopConfig.paymentMethods.join(', ')}.`,
      },
      {
        q: 'Posso escolher o barbeiro na hora de agendar?',
        a: `Sim. Atualmente você pode selecionar diretamente ${professionals
          .filter((p) => p.active)
          .map((p) => p.name)
          .join(', ') || 'nosso profissional disponível'} ou optar por "Qualquer profissional disponível" para ver todos os horários livres.`,
      },
      {
        q: 'Como faço para remarcar ou cancelar meu horário?',
        a: 'Para remarcar ou cancelar seu agendamento sem imprevistos, basta nos avisar diretamente pelo WhatsApp da barbearia informando seu nome e o horário reservado.',
      },
      {
        q: 'Quais serviços e planos estão disponíveis?',
        a: `Oferecemos ${
          services
            .filter((s) => s.active)
            .map((s) => `${s.name} (${formatCurrencyBRL(s.price)})`)
            .join(', ') || 'cortes e barba completos'
        }${
          plans.some((p) => p.active)
            ? `, além de planos mensais como ${plans
                .filter((p) => p.active)
                .map((p) => `${p.name} por ${formatCurrencyBRL(p.price)}/${p.billingCycle}`)
                .join(', ')}`
            : ''
        }. Para dúvidas específicas, fale conosco no WhatsApp.`,
      },
    ],
    [openDaysText, shopConfig.paymentMethods, professionals, services, plans]
  );

  return (
    <section
      id="faq"
      className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/40 dark:bg-[#0D0D0D]"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div data-gsap-reveal className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold tracking-wide text-[#9e7c16] dark:text-[#D4AF37]">
            Dúvidas frequentes
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance">
            Perguntas e respostas sobre o atendimento
          </h2>
        </div>

        <div data-gsap-reveal className="mt-10 divide-y divide-neutral-200 dark:divide-neutral-800 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] overflow-hidden">
          {faqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-5 min-h-[56px] flex items-center justify-between gap-4 text-left hover:bg-neutral-50 dark:hover:bg-[#161616] transition-colors cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-neutral-950 dark:text-white">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    className="px-6 pb-5 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed"
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <a
            href={shopConfig.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121212] px-5 py-3 min-h-[44px] text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:border-[#D4AF37] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Ainda tem dúvidas? Falar no WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
};
