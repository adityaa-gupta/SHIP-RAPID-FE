'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, X, Check, Shield, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import { rateCardService } from '@/services/rateCardService';
import { extractApiError } from '@/utils/apiError';
import type { RateCardZone } from '@/types/rateCard';

interface Props {
  cardId: string;
  zones: RateCardZone[];
  onZonesChange: (zones: RateCardZone[]) => void;
}

interface ZoneFormState {
  name:             string;
  label:            string;
  states:           string[];
  cityOverrides:    string[];
  pincodeOverrides: string[];
  surcharge:        boolean;
  greenTax:         boolean;
}

const EMPTY_FORM: ZoneFormState = { name: '', label: '', states: [], cityOverrides: [], pincodeOverrides: [], surcharge: false, greenTax: false };

function useStates() {
  return useQuery({
    queryKey: ['pincode-states'],
    queryFn:  async () => {
      const res = await apiClient.get(API_ENDPOINTS.PINCODES.STATES);
      return res.data.data.states as string[];
    },
    staleTime: Infinity,
  });
}

function TagInput({
  label,
  values,
  onChange,
  placeholder,
  validate,
  validationError,
}: {
  label: string;
  values: string[];
  onChange: (vals: string[]) => void;
  placeholder?: string;
  validate?: (val: string) => boolean;
  validationError?: string;
}) {
  const [input, setInput] = useState('');
  const [error, setError]  = useState('');

  const add = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (validate && !validate(trimmed)) {
      setError(validationError ?? 'Invalid value');
      return;
    }
    if (values.includes(trimmed)) { setInput(''); return; }
    setError('');
    onChange([...values, trimmed]);
    setInput('');
  };

  const remove = (val: string) => onChange(values.filter(v => v !== val));

  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <div className="flex flex-wrap gap-1.5 mb-2 min-h-[24px]">
        {values.map(v => (
          <span key={v} className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full border border-blue-200">
            {v}
            <button type="button" onClick={() => remove(v)} className="text-blue-400 hover:text-blue-600">
              <X size={10} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => { setInput(e.target.value); if (error) setError(''); }}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          placeholder={placeholder}
          className={`flex-1 h-8 px-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand ${error ? 'border-red-400' : 'border-gray-200'}`}
        />
        <button
          type="button"
          onClick={add}
          className="h-8 px-3 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
        >
          Add
        </button>
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

function StateMultiSelect({
  states,
  selected,
  onChange,
}: {
  states: string[];
  selected: string[];
  onChange: (vals: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = states.filter(s =>
    s.toLowerCase().includes(search.toLowerCase()) && !selected.includes(s)
  );

  const toggle = (state: string) => {
    onChange(selected.includes(state) ? selected.filter(s => s !== state) : [...selected, state]);
  };

  return (
    <div className="relative">
      <label className="block text-xs font-medium text-gray-600 mb-1">States</label>
      <div
        className="min-h-[36px] px-2.5 py-1.5 border border-gray-200 rounded-lg cursor-pointer flex flex-wrap gap-1 items-center bg-white"
        onClick={() => setOpen(o => !o)}
      >
        {selected.length === 0 && <span className="text-gray-400 text-sm">Select states…</span>}
        {selected.map(s => (
          <span
            key={s}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-50 text-orange-700 text-xs rounded-full border border-orange-200"
            onClick={e => { e.stopPropagation(); toggle(s); }}
          >
            {s} <X size={10} />
          </span>
        ))}
        <span className="ml-auto text-gray-400">
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </div>
      {open && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-56 overflow-hidden">
          <div className="p-2 border-b border-gray-100">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search states…"
              className="w-full h-7 px-2 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand"
              autoFocus
              onClick={e => e.stopPropagation()}
            />
          </div>
          <div className="overflow-y-auto max-h-44">
            {filtered.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-3">No states found</p>
            )}
            {filtered.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => toggle(s)}
                className="w-full text-left px-3 py-1.5 text-xs hover:bg-orange-50 text-gray-700"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ZoneForm({
  initial,
  states,
  onSave,
  onCancel,
  saving,
}: {
  initial: ZoneFormState;
  states: string[];
  onSave: (data: ZoneFormState) => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<ZoneFormState>(initial);

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Zone Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value.toUpperCase() }))}
            placeholder="e.g. N1"
            maxLength={8}
            className="w-full h-9 px-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Label *</label>
          <input
            type="text"
            value={form.label}
            onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
            placeholder="e.g. North 1 – Delhi NCR"
            className="w-full h-9 px-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand focus:border-brand bg-white"
          />
        </div>
      </div>

      <StateMultiSelect
        states={states}
        selected={form.states}
        onChange={vals => setForm(f => ({ ...f, states: vals }))}
      />

      <TagInput
        label="City / District Overrides"
        values={form.cityOverrides}
        onChange={vals => setForm(f => ({ ...f, cityOverrides: vals }))}
        placeholder="Type city name and press Add"
      />

      <TagInput
        label="Pincode Overrides (highest priority)"
        values={form.pincodeOverrides}
        onChange={vals => setForm(f => ({ ...f, pincodeOverrides: vals }))}
        placeholder="6-digit pincode, e.g. 110001"
        validate={v => /^\d{6}$/.test(v)}
        validationError="Enter a valid 6-digit pincode"
      />

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={form.surcharge}
          onChange={e => setForm(f => ({ ...f, surcharge: e.target.checked }))}
          className="w-4 h-4 accent-brand"
        />
        <span className="text-sm text-gray-700">HP / J&K / NE Surcharge applies for deliveries in this zone</span>
      </label>

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={form.greenTax}
          onChange={e => setForm(f => ({ ...f, greenTax: e.target.checked }))}
          className="w-4 h-4 accent-brand"
        />
        <span className="text-sm text-gray-700">Green Tax applies when this zone is origin or destination</span>
      </label>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSave(form)}
          disabled={saving || !form.name.trim() || !form.label.trim()}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-brand text-white rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          <Check size={13} />
          {saving ? 'Saving…' : 'Save Zone'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <X size={13} /> Cancel
        </button>
      </div>
    </div>
  );
}

function DeleteConfirm({ zoneName, onConfirm, onCancel }: { zoneName: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl border border-gray-200 p-6 max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center">
            <Trash2 size={16} className="text-red-600" />
          </div>
          <h3 className="text-base font-semibold text-gray-900">Delete Zone</h3>
        </div>
        <p className="text-sm text-gray-600 mb-5">
          Deleting zone <span className="font-semibold text-gray-900">&quot;{zoneName}&quot;</span> will also remove its row and column from the rate matrix. All rates for this zone will be lost.
        </p>
        <div className="flex items-center gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Delete Zone
          </button>
        </div>
      </div>
    </div>
  );
}

export function ZoneManagementSection({ cardId, zones, onZonesChange }: Props) {
  const queryClient = useQueryClient();
  const { data: allStates = [] } = useStates();

  const [addingZone, setAddingZone]   = useState(false);
  const [editingZone, setEditingZone] = useState<string | null>(null);
  const [deletingZone, setDeletingZone] = useState<string | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['rate-card', cardId] });
  };

  const addMutation = useMutation({
    mutationFn: (data: RateCardZone) => rateCardService.addZone(cardId, data),
    onSuccess: (card) => {
      onZonesChange(card.zones);
      setAddingZone(false);
      invalidate();
      toast.success('Zone added');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ zoneName, data }: { zoneName: string; data: RateCardZone }) =>
      rateCardService.updateZone(cardId, zoneName, data),
    onSuccess: (card) => {
      onZonesChange(card.zones);
      setEditingZone(null);
      invalidate();
      toast.success('Zone updated');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const removeMutation = useMutation({
    mutationFn: (zoneName: string) => rateCardService.removeZone(cardId, zoneName),
    onSuccess: (card) => {
      onZonesChange(card.zones);
      setDeletingZone(null);
      invalidate();
      toast.success('Zone deleted');
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <div>
      {deletingZone && (
        <DeleteConfirm
          zoneName={deletingZone}
          onConfirm={() => removeMutation.mutate(deletingZone)}
          onCancel={() => setDeletingZone(null)}
        />
      )}

      <div className="space-y-2">
        {zones.length === 0 && !addingZone && (
          <p className="text-sm text-gray-400 py-4 text-center">No zones defined. Add your first zone to enable routing.</p>
        )}

        {zones.map((zone) => (
          <div key={zone.name}>
            {editingZone === zone.name ? (
              <ZoneForm
                initial={{ name: zone.name, label: zone.label, states: zone.states, cityOverrides: zone.cityOverrides, pincodeOverrides: zone.pincodeOverrides ?? [], surcharge: zone.surcharge, greenTax: zone.greenTax ?? false }}
                states={allStates}
                onSave={(data) => updateMutation.mutate({ zoneName: zone.name, data })}
                onCancel={() => setEditingZone(null)}
                saving={updateMutation.isPending}
              />
            ) : (
              <div className="flex items-start gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-gray-50 group transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full font-mono">{zone.name}</span>
                    <span className="text-sm font-medium text-gray-800">{zone.label}</span>
                    {zone.surcharge && (
                      <span className="flex items-center gap-0.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                        <Shield size={10} /> Surcharge
                      </span>
                    )}
                    {zone.greenTax && (
                      <span className="flex items-center gap-0.5 text-xs text-green-700 bg-green-50 border border-green-200 px-1.5 py-0.5 rounded-full">
                        Green Tax
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                    {zone.states.length > 0 && (
                      <span className="flex items-center gap-1">
                        <MapPin size={10} />
                        {zone.states.slice(0, 4).join(', ')}
                        {zone.states.length > 4 && ` +${zone.states.length - 4} more`}
                      </span>
                    )}
                    {zone.cityOverrides.length > 0 && (
                      <span className="text-gray-400">
                        City overrides: {zone.cityOverrides.slice(0, 3).join(', ')}
                        {zone.cityOverrides.length > 3 && ` +${zone.cityOverrides.length - 3} more`}
                      </span>
                    )}
                    {(zone.pincodeOverrides?.length ?? 0) > 0 && (
                      <span className="text-gray-400">
                        Pincodes: {zone.pincodeOverrides.slice(0, 3).join(', ')}
                        {zone.pincodeOverrides.length > 3 && ` +${zone.pincodeOverrides.length - 3} more`}
                      </span>
                    )}
                    {zone.states.length === 0 && zone.cityOverrides.length === 0 && !zone.pincodeOverrides?.length && (
                      <span className="text-gray-300 italic">No states or overrides configured</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingZone(zone.name)}
                    className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
                    title="Edit zone"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingZone(zone.name)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                    title="Delete zone"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {addingZone ? (
          <ZoneForm
            initial={EMPTY_FORM}
            states={allStates}
            onSave={(data) => addMutation.mutate(data)}
            onCancel={() => setAddingZone(false)}
            saving={addMutation.isPending}
          />
        ) : (
          <button
            type="button"
            onClick={() => setAddingZone(true)}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-600 border border-dashed border-gray-300 rounded-xl hover:border-brand hover:text-brand transition-colors w-full justify-center mt-1"
          >
            <Plus size={13} /> Add Zone
          </button>
        )}
      </div>
    </div>
  );
}
