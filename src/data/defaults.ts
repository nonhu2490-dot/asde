import type {
  BusinessHour,
  PlanItem,
  Professional,
  ServiceItem,
  ShopConfig,
} from '../types/barbershop';

export const BARBERSHOP_LOGO_FALLBACK = '/logo.jpg';
export const BARBERSHOP_LOGO_REMOTE =
  'https://i.postimg.cc/rp2N1KHJ/i5femy-Km-OP2l-Mmw2ts5Ho8Vk-XYRfo-Dvx-RPm-WAc-W2.jpg';

export const JOAO_PHOTO_FALLBACK = '/joao-barber.png';
export const JOAO_PHOTO_REMOTE =
  'https://i.postimg.cc/MG0bdzk7/TQeb-Kqzgp-U6I19kls-Xd-WB8QO9u-Vx-QNWBxq-Bv-EKV2.png';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_barbershop_lounge_1796736331601.jpg';
export const SERVICE_CUT_IMAGE = '/src/assets/images/service_precision_cut_1796736331596.jpg';
export const SERVICE_SHAVE_IMAGE = '/src/assets/images/service_royal_shave_1796736333790.jpg';

export const DEFAULT_SHOP_CONFIG: ShopConfig = {
  shopName: 'JS BARBEARIA',
  slogan: 'Somos a barbearia que busca o melhor estilo visual adequado para cada cliente.',
  address: 'Rua Alcindo Rafael 191, Comendador Soares, Nova Iguaçu - RJ',
  logoUrl: BARBERSHOP_LOGO_REMOTE,
  defaultTheme: 'dark',
  whatsappNumber: '5521999999999',
  whatsappUrl: 'https://wa.me/5521999999999',
  instagramUrl: 'https://instagram.com/jsbarbearia',
  instagramHandle: '@jsbarbearia',
  paymentMethods: ['Crédito', 'Débito', 'Dinheiro', 'Pix', 'Saldo do cliente'],
};

export const DEFAULT_BUSINESS_HOURS: BusinessHour[] = [
  {
    id: 'dom',
    dayKey: 'dom',
    dayIndex: 0,
    dayName: 'Domingo e Feriados',
    isOpen: false,
    intervals: [],
  },
  {
    id: 'seg',
    dayKey: 'seg',
    dayIndex: 1,
    dayName: 'Segunda-feira',
    isOpen: false,
    intervals: [],
  },
  {
    id: 'ter',
    dayKey: 'ter',
    dayIndex: 2,
    dayName: 'Terça-feira',
    isOpen: true,
    intervals: ['10:00-12:00', '13:00-18:00'],
  },
  {
    id: 'qua',
    dayKey: 'qua',
    dayIndex: 3,
    dayName: 'Quarta-feira',
    isOpen: false,
    intervals: [],
  },
  {
    id: 'qui',
    dayKey: 'qui',
    dayIndex: 4,
    dayName: 'Quinta-feira',
    isOpen: true,
    intervals: ['10:00-12:00', '14:00-21:00'],
  },
  {
    id: 'sex',
    dayKey: 'sex',
    dayIndex: 5,
    dayName: 'Sexta-feira',
    isOpen: true,
    intervals: ['09:00-12:00', '13:00-21:00'],
  },
  {
    id: 'sab',
    dayKey: 'sab',
    dayIndex: 6,
    dayName: 'Sábado',
    isOpen: true,
    intervals: ['14:00-20:00'],
  },
];

export const DEFAULT_PROFESSIONALS: Professional[] = [
  {
    id: 'joao',
    name: 'João',
    role: 'Barbeiro Principal',
    bio: 'Especialista em cortes sociais, degradê navalhado, visagismo e acabamento de barba com toalha quente.',
    photoUrl: JOAO_PHOTO_REMOTE,
    active: true,
  },
];

export const SERVICE_DISPLAY_ORDER = [
  'corte-maquina',
  'barba',
  'corte-tesoura',
  'tesoura-social',
  'corte-barba',
  'sobrancelha',
  'freestyle',
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'corte-maquina',
    name: 'Corte à Máquina',
    description: 'Corte prático com máquina e acabamento limpo na régua e navalha.',
    price: 35,
    durationMinutes: 30,
    active: true,
  },
  {
    id: 'barba',
    name: 'Barba',
    description: 'Modelagem completa, alinhamento preciso na navalha e cuidado da pele.',
    price: 25,
    durationMinutes: 30,
    active: true,
  },
  {
    id: 'corte-tesoura',
    name: 'Corte + Tesoura',
    description: 'Combinação de máquina nas laterais com acabamento detalhado na tesoura.',
    price: 40,
    durationMinutes: 45,
    active: true,
  },
  {
    id: 'tesoura-social',
    name: 'Tesoura (Social)',
    description: 'Corte clássico executado integralmente na tesoura para caimento natural.',
    price: 40,
    durationMinutes: 40,
    active: true,
  },
  {
    id: 'corte-barba',
    name: 'Corte + Barba',
    description: 'Combo completo de corte e barba alinhados no detalhe para máxima presença.',
    price: 55,
    durationMinutes: 60,
    active: true,
  },
  {
    id: 'sobrancelha',
    name: 'Sobrancelha',
    description: 'Design limpo e alinhamento natural na navalha ou pinça.',
    price: 15,
    durationMinutes: 15,
    active: true,
  },
  {
    id: 'freestyle',
    name: 'Freestyle (Desenho)',
    description: 'Arte personalizada com traços geométricos ou riscos de precisão na navalha.',
    price: 40,
    durationMinutes: 30,
    active: true,
  },
];

export function sortServicesCanonical(items: ServiceItem[]): ServiceItem[] {
  return [...items].sort((a, b) => {
    const idxA = SERVICE_DISPLAY_ORDER.indexOf(a.id);
    const idxB = SERVICE_DISPLAY_ORDER.indexOf(b.id);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}

export function isLegacySeededServices(
  items: Array<Pick<ServiceItem, 'id' | 'price'>>
): boolean {
  if (items.length !== 4) return false;
  const byId = new Map(items.map((item) => [item.id, Number(item.price)]));
  return (
    !byId.has('corte-maquina') &&
    !byId.has('freestyle') &&
    byId.get('corte') === 40 &&
    byId.get('barba') === 35 &&
    byId.get('corte-barba') === 70 &&
    byId.get('sobrancelha') === 20
  );
}

export const DEFAULT_PLANS: PlanItem[] = [
  {
    id: 'combo-mensal-mauricio',
    name: 'Combo Mensal (Ilimitado) – Maurício',
    includedServices: 'Corte + Barba',
    price: 120,
    billingCycle: 'mês',
    description: 'Acesso ilimitado a Corte + Barba durante todo o mês, com prioridade na agenda.',
    active: true,
  },
];
