import { useState, type FormEvent } from 'react';
import { Edit3, Loader2, Plus, Power, X } from 'lucide-react';
import { adminApi } from '../../lib/api';
import type { Service } from '../../types/database';
import { formatCurrency } from '../../utils/scheduling';

interface ServicesPanelProps {
  accessToken: string;
  services: Service[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

interface ServiceFormState {
  name: string;
  description: string;
  duration_minutes: string;
  price: string;
  is_active: boolean;
}

const EMPTY_FORM: ServiceFormState = {
  name: '',
  description: '',
  duration_minutes: '60',
  price: '5000.00',
  is_active: true,
};

export function ServicesPanel({
  accessToken,
  services,
  loading,
  onRefresh,
}: ServicesPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [form, setForm] = useState<ServiceFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(EMPTY_FORM);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (service: Service) => {
    setEditingService(service);
    setForm({
      name: service.name,
      description: service.description || '',
      duration_minutes: String(service.duration_minutes),
      price: String(service.price),
      is_active: service.is_active,
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();

    const duration = Number.parseInt(form.duration_minutes, 10);
    const price = Number.parseFloat(form.price);

    if (!form.name.trim()) {
      setErrorMsg('Service name is required.');
      return;
    }
    if (!Number.isFinite(duration) || duration < 15) {
      setErrorMsg('Duration must be at least 15 minutes.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setErrorMsg('Price must be zero or greater.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        duration_minutes: duration,
        price,
        is_active: form.is_active,
      };

      if (editingService) {
        await adminApi.updateService(accessToken, editingService.id, payload);
      } else {
        await adminApi.createService(accessToken, payload);
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save delivery service.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (service: Service) => {
    setTogglingId(service.id);
    setErrorMsg(null);
    try {
      await adminApi.updateService(accessToken, service.id, {
        is_active: !service.is_active,
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to update service status.'
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#0B162C]">
            Delivery Services Catalog
          </h2>
          <p className="text-xs text-slate-500">
            Active services appear on the public website and booking flow. Inactive
            services stay archived here without breaking historical bookings.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Delivery Service</span>
        </button>
      </div>

      {errorMsg && !modalOpen && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
            <span>Loading services...</span>
          </div>
        ) : services.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="font-display font-semibold text-[#0B162C]">
              No delivery services created yet
            </p>
            <p className="text-sm text-slate-500">
              Add your first courier or parcel delivery service to make it available
              for online booking.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Service</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {services.map((service) => (
              <div
                key={service.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 hover:bg-[#F6F8FB]/70 transition-colors"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-display text-base font-bold text-[#0B162C]">
                      {service.name}
                    </h3>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                        service.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {service.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {service.description || 'No description provided.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 lg:gap-6 shrink-0">
                  <div className="font-mono text-sm tabular-nums text-right">
                    <span className="block font-bold text-[#0B162C]">
                      {formatCurrency(Number(service.price))}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {service.duration_minutes} min window
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(service)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B162C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={togglingId === service.id}
                      onClick={() => handleToggleActive(service)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                        service.is_active
                          ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200'
                          : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{service.is_active ? 'Deactivate' : 'Activate'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
          className="fixed inset-0 z-50 bg-[#060D1A]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90svh] overflow-y-auto">
            <div className="px-4 py-3 sm:px-6 sm:py-4 bg-[#0B162C] text-white flex items-center justify-between">
              <h3 id="service-modal-title" className="font-display text-base sm:text-lg font-bold">
                {editingService ? 'Edit Delivery Service' : 'New Delivery Service'}
              </h3>
              <button
                type="button"
                aria-label="Close service form"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
              <div>
                <label
                  htmlFor="service-name"
                  className="block text-sm font-medium text-[#0B162C] mb-1.5"
                >
                  Service Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="service-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Same-Day Delivery"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label
                  htmlFor="service-description"
                  className="block text-sm font-medium text-[#0B162C] mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="service-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe parcel handling, dispatch scope, and suitability..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="service-duration"
                    className="block text-sm font-medium text-[#0B162C] mb-1.5"
                  >
                    Slot Duration (Minutes)
                  </label>
                  <input
                    id="service-duration"
                    type="number"
                    min={15}
                    step={15}
                    required
                    value={form.duration_minutes}
                    onChange={(e) =>
                      setForm({ ...form, duration_minutes: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="service-price"
                    className="block text-sm font-medium text-[#0B162C] mb-1.5"
                  >
                    Price (NGN / ₦)
                  </label>
                  <input
                    id="service-price"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                <span className="text-sm font-medium text-[#0B162C]">
                  Active (visible on public website and booking flow)
                </span>
              </label>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingService ? 'Save Changes' : 'Create Service'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
