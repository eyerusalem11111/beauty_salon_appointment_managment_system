import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, AlertCircle, Check, X } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { SalonService, ServiceCategory } from '../../types';
import { CATEGORY_MEDIA_MAP, SERVICE_MEDIA_MAP } from '../../lib/constants';
import { formatCurrency, formatDuration } from '../../lib/businessRules';
import { Modal, SafeImage } from '../ui/Primitives';

export function ServicesTab() {
  const {
    state,
    createCategory,
    updateCategory,
    deleteCategory,
    createService,
    updateService,
    toggleServiceActive,
    notifyToast,
  } = useBsams();

  const [catFilter, setCatFilter] = useState<string>('all');
  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceVal, setInlinePriceVal] = useState('');

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ServiceCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');

  const [srvModalOpen, setSrvModalOpen] = useState(false);
  const [editingSrv, setEditingSrv] = useState<SalonService | null>(null);
  const [srvName, setSrvName] = useState('');
  const [srvCategoryId, setSrvCategoryId] = useState(state.categories[0]?.id || '');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvDuration, setSrvDuration] = useState(60);
  const [srvPrice, setSrvPrice] = useState('1500');
  const [srvImageUrl, setSrvImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const visibleServices = catFilter === 'all' ? state.services : state.services.filter((s) => s.categoryId === catFilter);

  const saveInlinePrice = (serviceId: string) => {
    const num = Number(inlinePriceVal);
    const res = updateService(serviceId, { price: num });
    if (!res.ok) {
      notifyToast('error', res.error || 'Price must be positive in ETB.');
      return;
    }
    setInlinePriceId(null);
  };

  const openNewCat = () => {
    setEditingCat(null);
    setCatName('');
    setCatDesc('');
    setCatImageUrl('');
    setError(null);
    setCatModalOpen(true);
  };

  const openEditCat = (cat: ServiceCategory) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatDesc(cat.description);
    setCatImageUrl(cat.imageUrl || '');
    setError(null);
    setCatModalOpen(true);
  };

  const saveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedImg = catImageUrl.trim() || undefined;
    const res = editingCat
      ? updateCategory(editingCat.id, { name: catName, description: catDesc, imageUrl: cleanedImg })
      : createCategory({ name: catName, description: catDesc, imageUrl: cleanedImg, isActive: true });
    if (!res.ok) { setError(res.error || 'Failed.'); return; }
    setCatModalOpen(false);
  };

  const openNewService = () => {
    setEditingSrv(null);
    setSrvName('');
    setSrvCategoryId(state.categories[0]?.id || '');
    setSrvDesc('');
    setSrvDuration(60);
    setSrvPrice('1500');
    setSrvImageUrl('');
    setError(null);
    setSrvModalOpen(true);
  };

  const openEditService = (s: SalonService) => {
    setEditingSrv(s);
    setSrvName(s.name);
    setSrvCategoryId(s.categoryId);
    setSrvDesc(s.description);
    setSrvDuration(s.durationMinutes);
    setSrvPrice(String(s.price));
    setSrvImageUrl(s.imageUrl || '');
    setError(null);
    setSrvModalOpen(true);
  };

  const saveService = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedImg = srvImageUrl.trim() || undefined;
    const res = editingSrv
      ? updateService(editingSrv.id, { name: srvName, categoryId: srvCategoryId, description: srvDesc, durationMinutes: Number(srvDuration), price: Number(srvPrice), imageUrl: cleanedImg })
      : createService({ name: srvName, categoryId: srvCategoryId, description: srvDesc, durationMinutes: Number(srvDuration), price: Number(srvPrice), imageUrl: cleanedImg, isActive: true });
    if (!res.ok) { setError(res.error || 'Could not save service.'); return; }
    setSrvModalOpen(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Services & ETB Pricing</h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Click any price in the table to edit ETB pricing inline (positive values required).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={openNewCat} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#800020] dark:text-[#f8b4c4] bg-[#FDF2F4] dark:bg-[#800020]/25 border border-[#F2D0D7] dark:border-[#800020]/50 rounded-lg">
            <Plus size={14} /> Add Category
          </button>
          <button type="button" onClick={openNewService} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#800020] hover:bg-[#5A0016] rounded-lg">
            <Plus size={14} /> Add Sub-Service
          </button>
        </div>
      </div>

      {/* Category Filter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {state.categories.map((cat) => {
          const count = state.services.filter((s) => s.categoryId === cat.id).length;
          const active = catFilter === cat.id;
          const media = CATEGORY_MEDIA_MAP[cat.id];
          const imgSrc = cat.imageUrl || media?.imageUrl;
          const imgPos = cat.imagePosition || media?.imagePosition || 'object-center';
          const emoji = cat.emoji || media?.emoji || '✨';
          return (
            <div
              key={cat.id}
              onClick={() => setCatFilter(active ? 'all' : cat.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setCatFilter(active ? 'all' : cat.id)}
              className={`p-3 border rounded-xl transition-colors flex items-center gap-3 ${
                active
                  ? 'border-[#800020] bg-[#FDF2F4] dark:bg-[#800020]/30'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-[#800020]/50'
              }`}
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#800020]">
                <SafeImage
                  src={imgSrc}
                  alt={cat.name}
                  className={`w-full h-full object-cover ${imgPos}`}
                  fallbackEmoji={emoji}
                  fallbackVariant="burgundy"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-1">
                  <h3 className="text-xs font-semibold leading-snug line-clamp-1">{cat.name}</h3>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => openEditCat(cat)} aria-label={`Edit ${cat.name}`} className="p-1 text-neutral-400 hover:text-[#800020]">
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = deleteCategory(cat.id);
                        if (!res.ok) notifyToast('error', res.error || 'Cannot delete.');
                      }}
                      aria-label={`Delete ${cat.name}`}
                      className="p-1 text-neutral-400 hover:text-rose-600"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <p className="text-[11px] font-medium text-[#800020] dark:text-[#f8b4c4] mt-1 tabular-nums">
                  {count} sub-service{count !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sub-Services Table with INLINE ETB Price Editing */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden bg-white dark:bg-neutral-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                <th className="px-4 py-3">Sub-Service</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3 text-right">Price (ETB) — Inline Edit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
              {visibleServices.map((srv) => {
                const cat = state.categories.find((c) => c.id === srv.categoryId);
                const catMedia = cat ? CATEGORY_MEDIA_MAP[cat.id] : undefined;
                const srvMedia = SERVICE_MEDIA_MAP[srv.id];
                const imgSrc = srv.imageUrl;
                const imgPos = srv.imagePosition || srvMedia?.imagePosition || 'object-center';
                const emoji = cat?.emoji || catMedia?.emoji || '✨';
                const isEditingPrice = inlinePriceId === srv.id;
                return (
                  <tr key={srv.id} className={`hover:bg-[#FDF2F4]/40 dark:hover:bg-[#800020]/10 ${!srv.isActive ? 'opacity-60' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-9 rounded-md overflow-hidden shrink-0 bg-[#800020]">
                          <SafeImage
                            src={imgSrc}
                            alt={srv.name}
                            className={`w-full h-full object-cover ${imgPos}`}
                            fallbackEmoji={emoji}
                            fallbackVariant="burgundy"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold">{srv.name}</p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 max-w-xs">{srv.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">{cat?.name}</td>
                    <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300 tabular-nums">{formatDuration(srv.durationMinutes)}</td>
                    <td className="px-4 py-3 text-right">
                      {isEditingPrice ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            step="10"
                            autoFocus
                            value={inlinePriceVal}
                            onChange={(e) => setInlinePriceVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveInlinePrice(srv.id);
                              if (e.key === 'Escape') setInlinePriceId(null);
                            }}
                            className="w-24 px-2 py-1 text-xs text-right bg-white dark:bg-neutral-950 border border-[#800020] rounded tabular-nums"
                          />
                          <button type="button" onClick={() => saveInlinePrice(srv.id)} aria-label="Save price" className="p-1 text-emerald-700 hover:bg-emerald-50 rounded">
                            <Check size={14} />
                          </button>
                          <button type="button" onClick={() => setInlinePriceId(null)} aria-label="Cancel price edit" className="p-1 text-neutral-400 hover:bg-neutral-100 rounded">
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setInlinePriceId(srv.id);
                            setInlinePriceVal(String(srv.price));
                          }}
                          title="Click to edit price in ETB"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#800020] dark:text-[#f8b4c4] hover:underline tabular-nums"
                        >
                          {formatCurrency(srv.price)}
                          <Pencil size={11} className="opacity-60" />
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[11px] font-medium ${srv.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-neutral-500'}`}>
                        {srv.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEditService(srv)} className="p-1.5 text-neutral-500 hover:text-[#800020] rounded" aria-label={`Edit ${srv.name}`}>
                          <Pencil size={14} />
                        </button>
                        <button type="button" onClick={() => toggleServiceActive(srv.id)} className="p-1.5 text-neutral-500 hover:text-[#800020] rounded" aria-label="Toggle visibility">
                          {srv.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Modal */}
      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title={editingCat ? 'Edit Category' : 'New Category'} maxWidth="max-w-md">
        <form onSubmit={saveCategory} className="space-y-4">
          {error && <div className="flex items-start gap-2 p-3 text-xs text-[#800020] bg-[#FDF2F4] rounded-lg"><AlertCircle size={14} /> {error}</div>}
          <div>
            <label className="block text-xs font-medium mb-1">Category Name</label>
            <input type="text" required value={catName} onChange={(e) => setCatName(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea rows={2} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Image URL (optional)</label>
            <input type="text" value={catImageUrl} onChange={(e) => setCatImageUrl(e.target.value)} placeholder="Leave blank for default salon photo" className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCatModalOpen(false)} className="px-4 py-2 text-xs text-neutral-600 dark:text-neutral-400">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#800020] rounded-lg">Save Category</button>
          </div>
        </form>
      </Modal>

      {/* Service Modal */}
      <Modal open={srvModalOpen} onClose={() => setSrvModalOpen(false)} title={editingSrv ? 'Edit Sub-Service' : 'New Sub-Service'} maxWidth="max-w-md">
        <form onSubmit={saveService} className="space-y-4">
          {error && <div className="flex items-start gap-2 p-3 text-xs text-[#800020] bg-[#FDF2F4] rounded-lg"><AlertCircle size={14} /> {error}</div>}
          <div>
            <label className="block text-xs font-medium mb-1">Sub-Service Name</label>
            <input type="text" required value={srvName} onChange={(e) => setSrvName(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select value={srvCategoryId} onChange={(e) => setSrvCategoryId(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg">
              {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Duration (min)</label>
              <input type="number" required min={15} step={15} value={srvDuration} onChange={(e) => setSrvDuration(Number(e.target.value))} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Price (ETB)</label>
              <input type="number" required min={1} step="1" value={srvPrice} onChange={(e) => setSrvPrice(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea rows={3} value={srvDesc} onChange={(e) => setSrvDesc(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Image URL (optional)</label>
            <input type="text" value={srvImageUrl} onChange={(e) => setSrvImageUrl(e.target.value)} placeholder="Leave blank for default salon photo" className="w-full px-3 py-2 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSrvModalOpen(false)} className="px-4 py-2 text-xs text-neutral-600 dark:text-neutral-400">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#800020] rounded-lg">{editingSrv ? 'Save Changes' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
