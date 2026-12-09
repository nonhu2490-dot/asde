import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
  Moon,
  Plus,
  Save,
  Sun,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { compressImageToDataUrl } from '../lib/imageUtils';
import {
  requestAdminNotificationPermission,
  showAdminPushNotification,
} from '../lib/notifications';
import { formatCurrencyBRL } from '../lib/schedule';
import {
  registerAdminUid,
  removePlan,
  removeProduct,
  removeProfessional,
  removeService,
  savePlan,
  saveProduct,
  saveProfessional,
  saveService,
  updateAdminPushPreference,
  updateBusinessHour,
  updateShopConfig,
} from '../services/firestoreService';
import type {
  BusinessHour,
  PlanItem,
  ProductItem,
  Professional,
  ServiceItem,
  ShopConfig,
  ThemeMode,
} from '../types/barbershop';
import { ResilientImage } from './ResilientImage';

export const AdminHoursTab: React.FC<{
  businessHours: BusinessHour[];
  onSaved: (msg: string) => void;
}> = ({ businessHours, onSaved }) => {
  const [drafts, setDrafts] = useState<Record<string, { isOpen: boolean; intervalsText: string }>>(
    () => {
      const map: Record<string, { isOpen: boolean; intervalsText: string }> = {};
      for (const h of businessHours) {
        map[h.dayKey] = { isOpen: h.isOpen, intervalsText: h.intervals.join(', ') };
      }
      return map;
    }
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    const map: Record<string, { isOpen: boolean; intervalsText: string }> = {};
    for (const h of businessHours) {
      map[h.dayKey] = { isOpen: h.isOpen, intervalsText: h.intervals.join(', ') };
    }
    setDrafts(map);
  }, [businessHours]);

  const handleSaveDay = async (day: BusinessHour) => {
    const draft = drafts[day.dayKey] || { isOpen: day.isOpen, intervalsText: day.intervals.join(', ') };
    const intervals = draft.isOpen
      ? draft.intervalsText
          .split(',')
          .map((s) => s.trim())
          .filter((s) => /^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$/.test(s))
          .map((s) => s.replace(/\s+/g, ''))
          .slice(0, 4)
      : [];

    setSavingKey(day.dayKey);
    try {
      await updateBusinessHour({
        ...day,
        isOpen: draft.isOpen,
        intervals,
      });
      onSaved(`Horário de ${day.dayName} atualizado.`);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-5">
      <div>
        <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          Horários de funcionamento
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
          Informe turnos separados por vírgula (ex.: 10:00-12:00, 13:00-18:00).
        </p>
      </div>

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {businessHours
          .slice()
          .sort((a, b) => a.dayIndex - b.dayIndex)
          .map((day) => {
            const draft = drafts[day.dayKey] || {
              isOpen: day.isOpen,
              intervalsText: day.intervals.join(', '),
            };
            return (
              <div
                key={day.dayKey}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 sm:min-w-[180px]">
                  <input
                    id={`open-${day.dayKey}`}
                    type="checkbox"
                    checked={draft.isOpen}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [day.dayKey]: { ...draft, isOpen: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <label
                    htmlFor={`open-${day.dayKey}`}
                    className="text-sm font-semibold text-neutral-900 dark:text-white"
                  >
                    {day.dayName}
                  </label>
                </div>

                <div className="flex-1 min-w-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    disabled={!draft.isOpen}
                    value={draft.intervalsText}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [day.dayKey]: { ...draft, intervalsText: e.target.value },
                      }))
                    }
                    placeholder={draft.isOpen ? '10:00-12:00, 14:00-20:00' : 'Fechado'}
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-xs disabled:opacity-45"
                  />
                  <button
                    type="button"
                    disabled={savingKey === day.dayKey}
                    onClick={() => handleSaveDay(day)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingKey === day.dayKey ? 'Salvando...' : 'Salvar'}</span>
                  </button>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};

export const AdminProfessionalsTab: React.FC<{
  professionals: Professional[];
  onSaved: (msg: string) => void;
}> = ({ professionals, onSaved }) => {
  const [editing, setEditing] = useState<Professional>({
    id: '',
    name: '',
    role: 'Barbeiro',
    bio: '',
    photoUrl: '',
    active: true,
  });
  const [busy, setBusy] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 520, 0.8);
    setEditing((prev) => ({ ...prev, photoUrl: dataUrl }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing.name.trim()) return;
    setBusy(true);
    try {
      await saveProfessional({
        ...editing,
        id: editing.id || `prof-${Date.now()}`,
      });
      setEditing({ id: '', name: '', role: 'Barbeiro', bio: '', photoUrl: '', active: true });
      onSaved('Profissional salvo com sucesso.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          {editing.id ? 'Editar profissional' : 'Adicionar profissional'}
        </h3>

        <div>
          <label className="block text-xs font-semibold mb-1">Nome</label>
          <input
            type="text"
            required
            value={editing.name}
            onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
            placeholder="Ex: João"
            className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Função</label>
          <input
            type="text"
            required
            value={editing.role}
            onChange={(e) => setEditing((p) => ({ ...p, role: e.target.value }))}
            placeholder="Barbeiro Principal"
            className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Biografia / Especialidade</label>
          <textarea
            rows={2}
            value={editing.bio}
            onChange={(e) => setEditing((p) => ({ ...p, bio: e.target.value }))}
            className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold">Foto (URL ou upload)</label>
          <input
            type="text"
            value={editing.photoUrl}
            onChange={(e) => setEditing((p) => ({ ...p, photoUrl: e.target.value }))}
            placeholder="https://..."
            className="w-full min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-xs"
          />
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
            <Upload className="w-3.5 h-3.5" />
            <span>Enviar imagem do dispositivo</span>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={editing.active}
            onChange={(e) => setEditing((p) => ({ ...p, active: e.target.checked }))}
            className="w-4 h-4 accent-[#D4AF37]"
          />
          <span>Disponível para agendamentos</span>
        </label>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{busy ? 'Salvando...' : editing.id ? 'Atualizar' : 'Cadastrar'}</span>
          </button>
          {editing.id && (
            <button
              type="button"
              onClick={() =>
                setEditing({ id: '', name: '', role: 'Barbeiro', bio: '', photoUrl: '', active: true })
              }
              className="px-4 min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
            >
              Limpar
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-7 min-w-0 space-y-3">
        {professionals.map((pro) => (
          <div
            key={pro.id}
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <ResilientImage
                src={pro.photoUrl}
                alt={pro.name}
                className="w-14 h-14 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-neutral-950 dark:text-white truncate">
                  {pro.name}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {pro.role} · {pro.active ? 'Ativo' : 'Oculto'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(pro)}
                className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={async () => {
                  await removeProfessional(pro.id);
                  onSaved('Profissional removido.');
                }}
                aria-label="Remover profissional"
                className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminServicesTab: React.FC<{
  services: ServiceItem[];
  onSaved: (msg: string) => void;
}> = ({ services, onSaved }) => {
  const [editing, setEditing] = useState<ServiceItem>({
    id: '',
    name: '',
    description: '',
    price: 40,
    durationMinutes: 30,
    active: true,
  });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveService({ ...editing, id: editing.id || `srv-${Date.now()}` });
      setEditing({ id: '', name: '', description: '', price: 40, durationMinutes: 30, active: true });
      onSaved('Serviço salvo com sucesso.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          {editing.id ? 'Editar serviço' : 'Novo serviço'}
        </h3>

        <div>
          <label className="block text-xs font-semibold mb-1">Nome do serviço</label>
          <input
            type="text"
            required
            value={editing.name}
            onChange={(e) => setEditing((s) => ({ ...s, name: e.target.value }))}
            placeholder="Ex: Corte Degradê"
            className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Preço (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={editing.price}
              onChange={(e) => setEditing((s) => ({ ...s, price: Number(e.target.value) }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Duração (min)</label>
            <input
              type="number"
              min="5"
              max="480"
              step="5"
              required
              value={editing.durationMinutes}
              onChange={(e) => setEditing((s) => ({ ...s, durationMinutes: Number(e.target.value) }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Descrição</label>
          <textarea
            rows={2}
            value={editing.description}
            onChange={(e) => setEditing((s) => ({ ...s, description: e.target.value }))}
            className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={editing.active}
            onChange={(e) => setEditing((s) => ({ ...s, active: e.target.checked }))}
            className="w-4 h-4 accent-[#D4AF37]"
          />
          <span>Serviço ativo no site</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 min-h-[44px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
          >
            {busy ? 'Salvando...' : editing.id ? 'Atualizar serviço' : 'Adicionar serviço'}
          </button>
          {editing.id && (
            <button
              type="button"
              onClick={() =>
                setEditing({
                  id: '',
                  name: '',
                  description: '',
                  price: 40,
                  durationMinutes: 30,
                  active: true,
                })
              }
              className="px-4 min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
            >
              Limpar
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-7 min-w-0 space-y-3">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
          >
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-neutral-950 dark:text-white">
                {srv.name}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                {formatCurrencyBRL(srv.price)} · {srv.durationMinutes} min ·{' '}
                {srv.active ? 'Ativo' : 'Inativo'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(srv)}
                className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={async () => {
                  await removeService(srv.id);
                  onSaved('Serviço removido.');
                }}
                aria-label="Remover serviço"
                className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminPlansTab: React.FC<{
  plans: PlanItem[];
  onSaved: (msg: string) => void;
}> = ({ plans, onSaved }) => {
  const [editing, setEditing] = useState<PlanItem>({
    id: '',
    name: '',
    includedServices: 'Corte + Barba',
    price: 120,
    billingCycle: 'mês',
    description: '',
    active: true,
  });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await savePlan({ ...editing, id: editing.id || `plan-${Date.now()}` });
      setEditing({
        id: '',
        name: '',
        includedServices: 'Corte + Barba',
        price: 120,
        billingCycle: 'mês',
        description: '',
        active: true,
      });
      onSaved('Plano salvo com sucesso.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          {editing.id ? 'Editar plano' : 'Criar plano'}
        </h3>

        <div>
          <label className="block text-xs font-semibold mb-1">Nome do plano</label>
          <input
            type="text"
            required
            value={editing.name}
            onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
            placeholder="Combo Mensal (Ilimitado)"
            className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Serviços inclusos</label>
          <input
            type="text"
            required
            value={editing.includedServices}
            onChange={(e) => setEditing((p) => ({ ...p, includedServices: e.target.value }))}
            className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Preço (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={editing.price}
              onChange={(e) => setEditing((p) => ({ ...p, price: Number(e.target.value) }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Ciclo</label>
            <input
              type="text"
              required
              value={editing.billingCycle}
              onChange={(e) => setEditing((p) => ({ ...p, billingCycle: e.target.value }))}
              placeholder="mês"
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Descrição</label>
          <textarea
            rows={2}
            value={editing.description}
            onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
            className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={editing.active}
            onChange={(e) => setEditing((p) => ({ ...p, active: e.target.checked }))}
            className="w-4 h-4 accent-[#D4AF37]"
          />
          <span>Plano ativo no site</span>
        </label>

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[44px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
        >
          {busy ? 'Salvando...' : editing.id ? 'Atualizar plano' : 'Salvar plano'}
        </button>
      </form>

      <div className="lg:col-span-7 min-w-0 space-y-3">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
          >
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-neutral-950 dark:text-white">
                {plan.name}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                {formatCurrencyBRL(plan.price)} /{plan.billingCycle} · {plan.includedServices} ·{' '}
                {plan.active ? 'Ativo' : 'Desativado'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(plan)}
                className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={async () => {
                  await removePlan(plan.id);
                  onSaved('Plano removido.');
                }}
                aria-label="Remover plano"
                className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminProductsTab: React.FC<{
  products: ProductItem[];
  onSaved: (msg: string) => void;
}> = ({ products, onSaved }) => {
  const [editing, setEditing] = useState<ProductItem>({
    id: '',
    name: '',
    description: '',
    price: 45,
    category: 'Finalizadores',
    imageUrl: '',
    stock: 10,
    active: true,
  });
  const [busy, setBusy] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 640, 0.8);
    setEditing((prev) => ({ ...prev, imageUrl: dataUrl }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveProduct({ ...editing, id: editing.id || `prod-${Date.now()}` });
      setEditing({
        id: '',
        name: '',
        description: '',
        price: 45,
        category: 'Finalizadores',
        imageUrl: '',
        stock: 10,
        active: true,
      });
      onSaved('Produto salvo com sucesso.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          {editing.id ? 'Editar produto' : 'Adicionar produto'}
        </h3>

        <div>
          <label className="block text-xs font-semibold mb-1">Nome</label>
          <input
            type="text"
            required
            value={editing.name}
            onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
            placeholder="Pomada Modeladora Matte"
            className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Preço (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={editing.price}
              onChange={(e) => setEditing((p) => ({ ...p, price: Number(e.target.value) }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Estoque</label>
            <input
              type="number"
              min="0"
              required
              value={editing.stock}
              onChange={(e) => setEditing((p) => ({ ...p, stock: Number(e.target.value) }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Categoria</label>
            <input
              type="text"
              required
              value={editing.category}
              onChange={(e) => setEditing((p) => ({ ...p, category: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Descrição</label>
          <textarea
            rows={2}
            value={editing.description}
            onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
            className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold">Imagem (URL ou upload)</label>
          <input
            type="text"
            value={editing.imageUrl}
            onChange={(e) => setEditing((p) => ({ ...p, imageUrl: e.target.value }))}
            placeholder="https://..."
            className="w-full min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-xs"
          />
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
            <Upload className="w-3.5 h-3.5" />
            <span>Enviar imagem</span>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={editing.active}
            onChange={(e) => setEditing((p) => ({ ...p, active: e.target.checked }))}
            className="w-4 h-4 accent-[#D4AF37]"
          />
          <span>Exibir produto no site</span>
        </label>

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[44px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
        >
          {busy ? 'Salvando...' : editing.id ? 'Atualizar produto' : 'Cadastrar produto'}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {products.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-10 text-center">
            <p className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Nenhum produto adicionado
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Use o formulário ao lado para cadastrar seu primeiro produto.
            </p>
          </div>
        ) : (
          products.map((prod) => (
            <div
              key={prod.id}
              className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <ResilientImage
                  src={prod.imageUrl}
                  alt={prod.name}
                  className="w-14 h-14 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-neutral-950 dark:text-white truncate">
                    {prod.name}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {formatCurrencyBRL(prod.price)} · Estoque: {prod.stock} ·{' '}
                    {prod.active ? 'Ativo' : 'Oculto'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(prod)}
                  className="px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await removeProduct(prod.id);
                    onSaved('Produto removido.');
                  }}
                  aria-label="Remover produto"
                  className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const AdminSettingsTab: React.FC<{
  shopConfig: ShopConfig;
  currentUid?: string;
  isBootstrapOwner: boolean;
  pushEnabled: boolean;
  onTogglePush: (enabled: boolean) => void;
  onSaved: (msg: string) => void;
}> = ({
  shopConfig,
  currentUid,
  isBootstrapOwner,
  pushEnabled,
  onTogglePush,
  onSaved,
}) => {
  const [form, setForm] = useState<ShopConfig>(shopConfig);
  const [paymentsInput, setPaymentsInput] = useState(shopConfig.paymentMethods.join(', '));
  const [busy, setBusy] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('admin@x.com');

  useEffect(() => {
    setForm(shopConfig);
    setPaymentsInput(shopConfig.paymentMethods.join(', '));
  }, [shopConfig]);

  const handleThemeChange = async (nextTheme: ThemeMode) => {
    const updated = { ...form, defaultTheme: nextTheme };
    setForm(updated);
    setBusy(true);
    try {
      await updateShopConfig(updated);
      onSaved(
        `Tema global alterado para ${nextTheme === 'dark' ? 'Escuro' : 'Claro'} para todos os visitantes.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const paymentMethods = paymentsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);
      await updateShopConfig({
        ...form,
        paymentMethods: paymentMethods.length > 0 ? paymentMethods : shopConfig.paymentMethods,
      });
      onSaved('Configurações e redes sociais atualizadas.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 512, 0.85);
    setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
  };

  const handleEnablePush = async () => {
    const perm = await requestAdminNotificationPermission();
    if (perm === 'granted') {
      onTogglePush(true);
      if (currentUid) {
        await updateAdminPushPreference(currentUid, true).catch(() => {});
      }
      await showAdminPushNotification(
        'Notificações ativadas — JS Barbearia',
        'Você receberá alertas imediatos sempre que um cliente agendar.'
      );
      onSaved('Notificações push ativadas neste dispositivo.');
    } else {
      onSaved('Permissão de notificação negada no navegador.');
    }
  };

  const handleAuthorizeAdminUid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    await registerAdminUid(newAdminUid.trim(), newAdminEmail.trim(), true);
    setNewAdminUid('');
    onSaved('Administrador autorizado no Firestore.');
  };

  return (
    <div className="space-y-6">
      {/* Global Theme Card */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6">
        <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          Tema padrão do site público
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
          Ao alterar aqui, todos os visitantes passam a ver o tema escolhido automaticamente em tempo real.
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleThemeChange('dark')}
            className={`min-h-[52px] px-4 rounded-xl border flex items-center justify-center gap-2.5 text-sm font-semibold transition-all cursor-pointer ${
              form.defaultTheme === 'dark'
                ? 'border-[#D4AF37] bg-neutral-950 text-white ring-1 ring-[#D4AF37]/40'
                : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <Moon className="w-4 h-4 text-[#D4AF37]" />
            <span>Tema Escuro (Padrão)</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleThemeChange('light')}
            className={`min-h-[52px] px-4 rounded-xl border flex items-center justify-center gap-2.5 text-sm font-semibold transition-all cursor-pointer ${
              form.defaultTheme === 'light'
                ? 'border-[#D4AF37] bg-white text-neutral-950 ring-1 ring-[#D4AF37]/40'
                : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <Sun className="w-4 h-4 text-[#9e7c16]" />
            <span>Tema Claro</span>
          </button>
        </div>
      </div>

      {/* Push Notifications Card */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white flex items-center gap-2">
            <BellRing className="w-4 h-4 text-[#D4AF37]" />
            <span>Notificações Push para novos agendamentos</span>
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Exclusivo para administradores conectados no painel. Envia alerta no celular ou desktop a cada nova reserva.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleEnablePush}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{pushEnabled ? 'Push Ativo — Testar Alerta' : 'Ativar Notificações Push'}</span>
          </button>

          {pushEnabled && (
            <button
              type="button"
              onClick={() => onTogglePush(false)}
              className="px-3 py-2.5 min-h-[42px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              Pausar
            </button>
          )}
        </div>
      </div>

      {/* General & Social Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-5"
      >
        <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          Dados gerais, WhatsApp e redes sociais
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Nome da barbearia</label>
            <input
              type="text"
              required
              value={form.shopName}
              onChange={(e) => setForm((f) => ({ ...f, shopName: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Endereço completo</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">Slogan / Quem somos</label>
            <input
              type="text"
              required
              value={form.slogan}
              onChange={(e) => setForm((f) => ({ ...f, slogan: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Número WhatsApp (com DDI)</label>
            <input
              type="text"
              required
              value={form.whatsappNumber}
              onChange={(e) => setForm((f) => ({ ...f, whatsappNumber: e.target.value }))}
              placeholder="5521999999999"
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Link WhatsApp</label>
            <input
              type="url"
              required
              value={form.whatsappUrl}
              onChange={(e) => setForm((f) => ({ ...f, whatsappUrl: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Instagram (@perfil)</label>
            <input
              type="text"
              required
              value={form.instagramHandle}
              onChange={(e) => setForm((f) => ({ ...f, instagramHandle: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Link do Instagram</label>
            <input
              type="url"
              required
              value={form.instagramUrl}
              onChange={(e) => setForm((f) => ({ ...f, instagramUrl: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">
              Formas de pagamento (separadas por vírgula)
            </label>
            <input
              type="text"
              required
              value={paymentsInput}
              onChange={(e) => setPaymentsInput(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-sm"
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <label className="block text-xs font-semibold">Logo da barbearia (URL ou upload)</label>
            <input
              type="text"
              value={form.logoUrl}
              onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
              className="w-full min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-xs"
            />
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
              <Upload className="w-3.5 h-3.5" />
              <span>Enviar nova logo</span>
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{busy ? 'Salvando...' : 'Salvar configurações'}</span>
        </button>
      </form>

      {/* Optional Multi-Admin Authorization for Owner */}
      {isBootstrapOwner && (
        <form
          onSubmit={handleAuthorizeAdminUid}
          className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#D4AF37]" />
            <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Autorizar outro administrador (UID Firebase)
            </h3>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Cole o UID do usuário criado no Firebase Auth (ex.: admin@x.com) para liberar acesso completo no Firestore.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newAdminUid}
              onChange={(e) => setNewAdminUid(e.target.value)}
              placeholder="UID do usuário no Firebase Auth"
              className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] font-mono text-xs"
            />
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="admin@x.com"
              className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] text-xs"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer"
            >
              Autorizar UID
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
