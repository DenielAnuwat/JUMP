'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Tag, CheckCircle, AlertCircle, ToggleLeft, ToggleRight } from 'lucide-react';

interface Campaign {
  id: number;
  name: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase: number;
  start_date: string;
  end_date: string;
  is_active: number;
  apply_to: string;
}

const emptyForm = {
  name: '', description: '',
  discount_type: 'percentage' as 'percentage' | 'fixed',
  discount_value: '', min_purchase: '',
  start_date: '', end_date: '', apply_to: 'all',
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editCampaign, setEditCampaign] = useState<Campaign | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchCampaigns = async () => {
    const res = await fetch('/api/campaigns');
    setCampaigns(await res.json());
  };

  useEffect(() => { fetchCampaigns(); }, []);

  const openCreate = () => {
    setEditCampaign(null);
    setForm(emptyForm);
    setError('');
    setShowForm(true);
  };

  const openEdit = (c: Campaign) => {
    setEditCampaign(c);
    setForm({
      name: c.name, description: c.description,
      discount_type: c.discount_type, discount_value: String(c.discount_value),
      min_purchase: String(c.min_purchase), start_date: c.start_date,
      end_date: c.end_date, apply_to: c.apply_to,
    });
    setError('');
    setShowForm(true);
  };

  const handleSave = async () => {
    setError('');
    if (!form.name || !form.discount_value || !form.start_date || !form.end_date) {
      setError('Name, discount value, start date, and end date are required');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      discount_value: parseFloat(form.discount_value),
      min_purchase: parseFloat(form.min_purchase) || 0,
    };
    try {
      const url = editCampaign ? `/api/campaigns/${editCampaign.id}` : '/api/campaigns';
      const method = editCampaign ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      setSuccess(editCampaign ? 'Campaign updated!' : 'Campaign created!');
      setShowForm(false);
      fetchCampaigns();
      setTimeout(() => setSuccess(''), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (campaign: Campaign) => {
    await fetch(`/api/campaigns/${campaign.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: campaign.is_active ? 0 : 1 }),
    });
    fetchCampaigns();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this campaign?')) return;
    await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
    fetchCampaigns();
    setSuccess('Campaign deleted');
    setTimeout(() => setSuccess(''), 3000);
  };

  const today = new Date().toISOString().split('T')[0];

  const getStatus = (c: Campaign) => {
    if (!c.is_active) return { label: 'Inactive', color: 'bg-gray-100 text-gray-400' };
    if (c.end_date < today) return { label: 'Expired', color: 'bg-red-100 text-red-500' };
    if (c.start_date > today) return { label: 'Upcoming', color: 'bg-blue-100 text-blue-600' };
    return { label: 'Active', color: 'bg-green-100 text-green-600' };
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
          <p className="text-sm text-gray-500 mt-1">Manage discounts and promotions</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-black text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {success && (
        <div className="flex items-center gap-2 bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg mb-4">
          <CheckCircle className="w-4 h-4" />{success}
        </div>
      )}

      {/* Campaign Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {campaigns.length === 0 ? (
          <div className="col-span-3 bg-white rounded-xl border p-12 text-center text-gray-400">
            <Tag className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No campaigns yet. Create your first one!</p>
          </div>
        ) : campaigns.map(c => {
          const status = getStatus(c);
          return (
            <div key={c.id} className="bg-white rounded-xl border p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Tag className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">{c.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.color}`}>{status.label}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(c)} className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(c.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-3 mb-3 text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {c.discount_type === 'percentage' ? `${c.discount_value}%` : `฿${c.discount_value}`}
                </p>
                <p className="text-xs text-gray-500">{c.discount_type === 'percentage' ? 'percentage off' : 'baht off'}</p>
              </div>

              {c.description && <p className="text-xs text-gray-500 mb-3">{c.description}</p>}
              {c.min_purchase > 0 && <p className="text-xs text-gray-400 mb-3">Min. purchase: ฿{c.min_purchase.toLocaleString()}</p>}

              <div className="text-xs text-gray-400 mb-3">
                {c.start_date} → {c.end_date}
              </div>

              <button
                onClick={() => toggleActive(c)}
                className={`flex items-center gap-2 text-xs font-medium transition-colors ${c.is_active ? 'text-green-600 hover:text-gray-500' : 'text-gray-400 hover:text-green-600'}`}
              >
                {c.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                {c.is_active ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-semibold">{editCampaign ? 'Edit Campaign' : 'New Campaign'}</h2>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
              {error && (
                <div className="flex items-center gap-2 bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Campaign Name <span className="text-red-500">*</span></label>
                <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Summer Sale"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Optional description"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount Type</label>
                  <select value={form.discount_type} onChange={e => setForm(p => ({ ...p, discount_type: e.target.value as 'percentage' | 'fixed' }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black">
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed amount (฿)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount Value <span className="text-red-500">*</span>
                  </label>
                  <input type="number" value={form.discount_value} onChange={e => setForm(p => ({ ...p, discount_value: e.target.value }))}
                    placeholder={form.discount_type === 'percentage' ? 'e.g. 10' : 'e.g. 100'}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min. Purchase (฿)</label>
                <input type="number" value={form.min_purchase} onChange={e => setForm(p => ({ ...p, min_purchase: e.target.value }))}
                  placeholder="0 = no minimum"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date <span className="text-red-500">*</span></label>
                  <input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date <span className="text-red-500">*</span></label>
                  <input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={handleSave} disabled={saving}
                className="px-6 py-2 bg-black text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 flex items-center gap-2">
                {saving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {editCampaign ? 'Save Changes' : 'Create Campaign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
