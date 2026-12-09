import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useShop } from '../context/ShopContext';

export const FloatingWhatsApp: React.FC = () => {
  const { shopConfig } = useShop();

  const cleanDigits = shopConfig.whatsappNumber.replace(/\D/g, '');
  const href = cleanDigits
    ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent(
        `Olá ${shopConfig.shopName}! Gostaria de tirar uma dúvida sobre horários e cortes.`
      )}`
    : shopConfig.whatsappUrl;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar pelo WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_10px_28px_rgba(5,150,105,0.4)] border border-emerald-400/30 transition-all duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
    >
      <MessageCircle className="w-5 h-5" />
    </a>
  );
};
