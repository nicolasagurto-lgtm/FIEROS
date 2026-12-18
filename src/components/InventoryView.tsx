import React, { useState } from 'react';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  Minus,
  Trash2,
  LayoutGrid,
  List,
  Receipt,
  Printer,
  ShoppingCart,
  Pencil,
} from 'lucide-react';
import type { InventoryItem, PartCategory } from '../types';

interface InventoryViewProps {
  items: InventoryItem[];
  onAdjustStock: (id: string, delta: number) => void;
  onAddItem: (item: Omit<InventoryItem, 'id'>) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
}

const CATEGORIES: PartCategory[] = [
  'Filtros',
  'Frenos',
  'Aceites y Lubricantes',
  'Encendido',
  'Suspensión',
  'Eléctrico',
  'Otros',
];

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  onAdjustStock,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [marginPercent, setMarginPercent] = useState<number>(30);
  const [customCategory, setCustomCategory] = useState<string>('');
  const [isCustomCategory, setIsCustomCategory] = useState<boolean>(false);

  const [sellItem, setSellItem] = useState<InventoryItem | null>(null);
  const [sellQty, setSellQty] = useState<number>(1);
  const [sellClient, setSellClient] = useState<string>('');
  const [sellPayment, setSellPayment] = useState<string>('Efectivo');
  const [cart, setCart] = useState<Array<{ item: InventoryItem; qty: number }>>([]);
  const [showCartModal, setShowCartModal] = useState<boolean>(false);
  const [voucher, setVoucher] = useState<{
    id: string;
    date: string;
    lines: Array<{ item: InventoryItem; qty: number; subtotal: number }>;
    total: number;
    client: string;
    payment: string;
  } | null>(null);

  const [form, setForm] = useState<Omit<InventoryItem, 'id'>>({
    sku: '',
    name: '',
    category: 'Filtros',
    stock: 0,
    minStock: 2,
    costPrice: 0,
    unitPrice: 0,
    location: '',
    supplier: '',
    imageUrl: '',
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        const MAX_SIZE = 800;
        let { width, height } = img;
        if (width > MAX_SIZE || height > MAX_SIZE) {
          const ratio = Math.min(MAX_SIZE / width, MAX_SIZE / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setForm((prev) => ({ ...prev, imageUrl: rawDataUrl }));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webpDataUrl = canvas.toDataURL('image/webp', 0.8);
        setForm((prev) => ({
          ...prev,
          imageUrl: webpDataUrl.startsWith('data:image/webp') ? webpDataUrl : rawDataUrl,
        }));
      };
      img.onerror = () => {
        setForm((prev) => ({ ...prev, imageUrl: rawDataUrl }));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const filtered = items.filter((item) => {
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (stockFilter === 'low' && !(item.stock > 0 && item.stock <= item.minStock)) return false;
    if (stockFilter === 'out' && item.stock !== 0) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const allCategories = Array.from(
    new Set([...CATEGORIES, ...items.map((i) => i.category).filter(Boolean)])
  );

  const openEditModal = (item: InventoryItem) => {
    setEditingId(item.id);
    setForm({
      sku: item.sku,
      name: item.name,
      category: item.category,
      stock: item.stock,
      minStock: item.minStock,
      costPrice: item.costPrice ?? 0,
      unitPrice: item.unitPrice,
      location: item.location,
      supplier: item.supplier,
      imageUrl: item.imageUrl || '',
    });
    setIsCustomCategory(false);
    setCustomCategory('');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) return;
    const finalCategory =
      isCustomCategory && customCategory.trim()
        ? customCategory.trim()
        : form.category;
    if (editingId) {
      onUpdateItem({
        ...form,
        id: editingId,
        category: finalCategory,
        sku: form.sku.toUpperCase(),
      });
    } else {
      onAddItem({
        ...form,
        category: finalCategory,
        sku: form.sku.toUpperCase(),
      });
    }
    setEditingId(null);
    setForm({
      sku: '',
      name: '',
      category: 'Filtros',
      stock: 0,
      minStock: 2,
      costPrice: 0,
      unitPrice: 0,
      location: '',
      supplier: '',
      imageUrl: '',
    });
    setCustomCategory('');
    setIsCustomCategory(false);
    setShowModal(false);
  };

  const formatCLP = (amount: number) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(amount);

  const openSellModal = (item: InventoryItem) => {
    setSellItem(item);
    setSellQty(1);
    setSellClient('');
    setSellPayment('Efectivo');
  };

  const handleConfirmSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellItem || sellQty < 1 || sellQty > sellItem.stock) return;
    onAdjustStock(sellItem.id, -sellQty);
    setVoucher({
      id: `V-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleString('es-CL'),
      lines: [{ item: sellItem, qty: sellQty, subtotal: sellItem.unitPrice * sellQty }],
      total: sellItem.unitPrice * sellQty,
      client: sellClient.trim() || 'Público general',
      payment: sellPayment,
    });
    setSellItem(null);
  };

  const addToCart = (item: InventoryItem) => {
    if (item.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        if (existing.qty >= item.stock) return prev;
        return prev.map((c) =>
          c.item.id === item.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.item.id === id
            ? { ...c, qty: Math.min(c.item.stock, Math.max(0, c.qty + delta)) }
            : c
        )
        .filter((c) => c.qty > 0)
    );
  };

  const handleConfirmCartSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    const lines = cart.map((c) => ({
      item: c.item,
      qty: c.qty,
      subtotal: c.item.unitPrice * c.qty,
    }));
    const total = lines.reduce((acc, l) => acc + l.subtotal, 0);
    cart.forEach((c) => onAdjustStock(c.item.id, -c.qty));
    setVoucher({
      id: `V-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleString('es-CL'),
      lines,
      total,
      client: sellClient.trim() || 'Público general',
      payment: sellPayment,
    });
    setCart([]);
    setSellClient('');
    setShowCartModal(false);
  };

  const cartCount = cart.reduce((acc, c) => acc + c.qty, 0);

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2>Inventario de Repuestos e Insumos</h2>
          <p className="subtitle">
            Control de stock, alertas de reposición y ajuste rápido por consumo en taller.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            className={`btn ${cartCount > 0 ? 'btn-amber' : 'btn-outline'}`}
            onClick={() => setShowCartModal(true)}
            title="Ver carrito de ventas"
          >
            <ShoppingCart size={18} />
            Carrito ({cartCount})
          </button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} />
            Nuevo Repuesto
          </button>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input"
          >
            <option value="all">Todas las categorías</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="input"
          >
            <option value="all">Todo el stock</option>
            <option value="low">Stock Bajo</option>
            <option value="out">Sin Stock</option>
          </select>
        </div>

        <div className="filter-group search-group">
          <Search size={16} />
          <input
            type="text"
            placeholder="Buscar por SKU, nombre o proveedor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input search-input"
          />
        </div>

        <div className="view-toggle">
          <button
            type="button"
            className={`btn-icon ${viewMode === 'list' ? 'view-toggle-active' : ''}`}
            onClick={() => setViewMode('list')}
            title="Vista en listado"
          >
            <List size={16} />
          </button>
          <button
            type="button"
            className={`btn-icon ${viewMode === 'grid' ? 'view-toggle-active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Vista en cuadrícula"
          >
            <LayoutGrid size={16} />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <Package size={40} />
          <h3>No se encontraron repuestos</h3>
          <p>Ajusta los filtros o agrega un nuevo repuesto al inventario.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="inventory-grid">
          {filtered.map((item) => {
            const isOut = item.stock === 0;
            const isLow = item.stock > 0 && item.stock <= item.minStock;
            return (
              <div key={item.id} className="card inventory-grid-card">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="inventory-grid-img"
                  />
                ) : (
                  <div className="inventory-grid-img-placeholder">
                    <Package size={40} />
                  </div>
                )}
                <div className="inventory-grid-body">
                  <div className="inventory-grid-top">
                    <span className="mono">{item.sku}</span>
                    <span className="pill">{item.category}</span>
                  </div>
                  <div className="item-name">{item.name}</div>
                  {item.supplier && (
                    <div className="item-supplier">Prov: {item.supplier}</div>
                  )}
                  <div className="inventory-grid-meta">
                    <div>
                      <div className="mono" style={{ fontWeight: 700 }}>
                        Venta: {formatCLP(item.unitPrice)}
                      </div>
                      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Costo: {formatCLP(item.costPrice ?? 0)}
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        isOut ? 'badge-red' : isLow ? 'badge-amber' : 'badge-green'
                      }`}
                    >
                      {item.stock} uds
                    </span>
                  </div>
                  {(isOut || isLow) && (
                    <span className="stock-alert">
                      <AlertTriangle size={13} />
                      {isOut ? 'Sin stock' : `Bajo mínimo (${item.minStock})`}
                    </span>
                  )}
                  <div className="inventory-grid-actions">
                    <div className="stock-controls">
                      <button
                        className="btn-icon"
                        onClick={() => onAdjustStock(item.id, -1)}
                        disabled={item.stock <= 0}
                        title="Descontar 1 unidad"
                      >
                        <Minus size={14} />
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => onAdjustStock(item.id, 1)}
                        title="Agregar 1 unidad"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => addToCart(item)}
                        disabled={item.stock <= 0}
                        title="Agregar al carrito"
                      >
                        <ShoppingCart size={13} /> +Carrito
                      </button>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => openSellModal(item)}
                        disabled={item.stock <= 0}
                        title="Vender y generar voucher"
                      >
                        <Receipt size={13} /> Vender
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => openEditModal(item)}
                        title="Editar repuesto"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        className="btn-icon danger-icon"
                        onClick={() => onDeleteItem(item.id)}
                        title="Eliminar repuesto"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="table-wrapper card">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Repuesto / Insumo</th>
                <th>Categoría</th>
                <th>Ubicación</th>
                <th>Costo</th>
                <th>Precio Venta</th>
                <th>Stock</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const isOut = item.stock === 0;
                const isLow = item.stock > 0 && item.stock <= item.minStock;
                return (
                  <tr key={item.id} className={isOut ? 'row-out' : isLow ? 'row-low' : ''}>
                    <td className="mono">{item.sku}</td>
                    <td>
                      <div className="item-with-thumb">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="item-thumb"
                          />
                        ) : (
                          <div className="item-thumb-placeholder">
                            <Package size={18} />
                          </div>
                        )}
                        <div>
                          <div className="item-name">{item.name}</div>
                          {item.supplier && (
                            <div className="item-supplier">Prov: {item.supplier}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="pill">{item.category}</span>
                    </td>
                    <td>{item.location || '—'}</td>
                    <td className="mono" style={{ color: 'var(--text-muted)' }}>
                      {formatCLP(item.costPrice ?? 0)}
                    </td>
                    <td className="mono">{formatCLP(item.unitPrice)}</td>
                    <td>
                      <div className="stock-cell">
                        <span
                          className={`badge ${
                            isOut ? 'badge-red' : isLow ? 'badge-amber' : 'badge-green'
                          }`}
                        >
                          {item.stock} uds
                        </span>
                        {(isOut || isLow) && (
                          <span className="stock-alert" title={`Mínimo: ${item.minStock}`}>
                            <AlertTriangle size={14} />
                            {isOut ? 'Sin stock' : `Mín ${item.minStock}`}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="stock-controls">
                        <button
                          className="btn-icon"
                          onClick={() => onAdjustStock(item.id, -1)}
                          disabled={item.stock <= 0}
                          title="Descontar 1 unidad"
                        >
                          <Minus size={14} />
                        </button>
                        <button
                          className="btn-icon"
                          onClick={() => onAdjustStock(item.id, 1)}
                          title="Agregar 1 unidad"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => addToCart(item)}
                          disabled={item.stock <= 0}
                          title="Agregar al carrito"
                        >
                          <ShoppingCart size={13} /> +Carrito
                        </button>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => openSellModal(item)}
                          disabled={item.stock <= 0}
                          title="Vender y generar voucher"
                        >
                          <Receipt size={13} /> Vender
                        </button>
                        <button
                          className="btn-icon"
                          onClick={() => openEditModal(item)}
                          title="Editar repuesto"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="btn-icon danger-icon"
                          onClick={() => onDeleteItem(item.id)}
                          title="Eliminar repuesto"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? 'Editar Repuesto' : 'Agregar Nuevo Repuesto'}</h3>
              <button
                className="btn-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingId(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row">
                <label>
                  SKU / Código
                  <input
                    type="text"
                    className="input"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Ej: FIL-ACE-01"
                  />
                </label>
                <label>
                  Categoría
                  <select
                    className="input"
                    value={isCustomCategory ? '__custom__' : form.category}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setIsCustomCategory(true);
                      } else {
                        setIsCustomCategory(false);
                        setForm({ ...form, category: e.target.value as PartCategory });
                      }
                    }}
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__custom__">+ Nueva categoría...</option>
                  </select>
                </label>
              </div>

              {isCustomCategory && (
                <label>
                  Nombre de la nueva categoría *
                  <input
                    type="text"
                    required
                    className="input"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Ej: Neumáticos, Lubricantes Especiales..."
                  />
                </label>
              )}

              <label>
                Nombre del Repuesto *
                <input
                  type="text"
                  required
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ej: Filtro de Aceite Bosch"
                />
              </label>

              <div className="form-row">
                <label>
                  Stock Inicial
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                  />
                </label>
                <label>
                  Stock Mínimo (Alerta)
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Precio Costo (CLP)
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={form.costPrice ?? 0}
                    onChange={(e) => {
                      const cost = Number(e.target.value);
                      const netTotal = Math.round(cost * (1 + marginPercent / 100));
                      const withIva = Math.round(netTotal * 1.19);
                      setForm({
                        ...form,
                        costPrice: cost,
                        unitPrice: withIva,
                      });
                    }}
                  />
                </label>
                <label>
                  % Ganancia (ej: 30 = ×1.3)
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={marginPercent}
                    onChange={(e) => {
                      const pct = Number(e.target.value);
                      setMarginPercent(pct);
                      const cost = form.costPrice ?? 0;
                      const netTotal = Math.round(cost * (1 + pct / 100));
                      const withIva = Math.round(netTotal * 1.19);
                      setForm({
                        ...form,
                        unitPrice: withIva,
                      });
                    }}
                  />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Precio Total (+{marginPercent}% ganancia)
                  <input
                    type="text"
                    readOnly
                    className="input"
                    style={{ background: 'var(--bg)', fontWeight: 600 }}
                    value={formatCLP(
                      Math.round((form.costPrice ?? 0) * (1 + marginPercent / 100))
                    )}
                  />
                </label>
                <label>
                  Precio Final (+19% IVA) (CLP)
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={form.unitPrice}
                    onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
                  />
                </label>
              </div>

              <label>
                Ubicación en Bodega
                <input
                  type="text"
                  className="input"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Ej: Estante B-2"
                />
              </label>

              <label>
                Proveedor
                <input
                  type="text"
                  className="input"
                  value={form.supplier}
                  onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                  placeholder="Nombre del proveedor"
                />
              </label>

              <label>
                Foto del Repuesto (opcional)
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={handleImageUpload}
                />
                {form.imageUrl && (
                  <img
                    src={form.imageUrl}
                    alt="Vista previa"
                    className="item-thumb-preview"
                  />
                )}
              </label>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar Repuesto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {sellItem && (
        <div className="modal-backdrop" onClick={() => setSellItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Registrar Venta</h3>
              <button className="btn-close" onClick={() => setSellItem(null)}>
                ×
              </button>
            </div>
            <form onSubmit={handleConfirmSale} className="modal-form">
              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                {sellItem.name} <span className="mono">({sellItem.sku})</span>
              </div>
              <div className="form-row">
                <label>
                  Cantidad (Máx: {sellItem.stock})
                  <input
                    type="number"
                    min={1}
                    max={sellItem.stock}
                    required
                    className="input"
                    value={sellQty}
                    onChange={(e) => setSellQty(Number(e.target.value))}
                  />
                </label>
                <label>
                  Medio de pago
                  <select
                    className="input"
                    value={sellPayment}
                    onChange={(e) => setSellPayment(e.target.value)}
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Débito">Débito</option>
                    <option value="Crédito">Crédito</option>
                  </select>
                </label>
              </div>
              <label>
                Cliente / Patente (opcional)
                <input
                  type="text"
                  className="input"
                  value={sellClient}
                  onChange={(e) => setSellClient(e.target.value)}
                  placeholder="Ej: Juan Soto · KLRF-42"
                />
              </label>
              <div
                style={{
                  background: 'var(--bg)',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: 700,
                }}
              >
                <span>Total a pagar:</span>
                <span>{formatCLP(sellItem.unitPrice * sellQty)}</span>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setSellItem(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirmar y Generar Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {voucher && (
        <div className="modal-backdrop" onClick={() => setVoucher(null)}>
          <div className="modal voucher-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header no-print">
              <h3>Comprobante de Venta</h3>
              <button className="btn-close" onClick={() => setVoucher(null)}>
                ×
              </button>
            </div>
            <div className="voucher-body">
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <img
                  src="/logo-fieros-header.png"
                  alt="Automotriz FIEROS"
                  style={{ height: '48px', width: 'auto', marginBottom: '0.35rem' }}
                />
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  COMPROBANTE DE VENTA · {voucher.id}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {voucher.date}
                </div>
              </div>

              <div className="voucher-details">
                <div>
                  <span>Cliente:</span>
                  <strong>{voucher.client}</strong>
                </div>
                <div>
                  <span>Medio de pago:</span>
                  <strong>{voucher.payment}</strong>
                </div>
              </div>

              <div className="voucher-items">
                {voucher.lines.map((line) => (
                  <div
                    key={line.item.id}
                    className="voucher-item-row"
                    style={{ marginBottom: '0.45rem' }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{line.item.name}</div>
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {line.item.sku} · {line.qty} × {formatCLP(line.item.unitPrice)}
                      </div>
                    </div>
                    <strong className="mono">{formatCLP(line.subtotal)}</strong>
                  </div>
                ))}
              </div>

              <div className="voucher-total" style={{ flexDirection: 'column', gap: '0.35rem', alignItems: 'stretch' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  <span>Subtotal Neto</span>
                  <span className="mono">{formatCLP(voucher.total)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  <span>IVA (19%)</span>
                  <span className="mono">{formatCLP(Math.round(voucher.total * 0.19))}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '0.45rem' }}>
                  <span>TOTAL</span>
                  <span className="mono">{formatCLP(voucher.total + Math.round(voucher.total * 0.19))}</span>
                </div>
              </div>

              <div className="modal-footer no-print" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setVoucher(null)}
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => window.print()}
                >
                  <Printer size={15} /> Imprimir / PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCartModal && (
        <div className="modal-backdrop" onClick={() => setShowCartModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Carrito de Ventas ({cartCount})</h3>
              <button className="btn-close" onClick={() => setShowCartModal(false)}>
                ×
              </button>
            </div>
            {cart.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                El carrito está vacío. Usa <strong>+Carrito</strong> en los repuestos que quieras vender.
              </div>
            ) : (
              <form onSubmit={handleConfirmCartSale} className="modal-form">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '220px', overflowY: 'auto' }}>
                  {cart.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 0.65rem',
                        background: 'var(--bg)',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{item.name}</div>
                        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {formatCLP(item.unitPrice)} c/u
                        </div>
                      </div>
                      <div className="stock-controls">
                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => updateCartQty(item.id, -1)}
                        >
                          <Minus size={13} />
                        </button>
                        <strong style={{ minWidth: '20px', textAlign: 'center' }}>{qty}</strong>
                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => updateCartQty(item.id, 1)}
                          disabled={qty >= item.stock}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="form-row">
                  <label>
                    Cliente / Patente (opcional)
                    <input
                      type="text"
                      className="input"
                      value={sellClient}
                      onChange={(e) => setSellClient(e.target.value)}
                      placeholder="Ej: Juan Soto · KLRF-42"
                    />
                  </label>
                  <label>
                    Medio de pago
                    <select
                      className="input"
                      value={sellPayment}
                      onChange={(e) => setSellPayment(e.target.value)}
                    >
                      <option value="Efectivo">Efectivo</option>
                      <option value="Transferencia">Transferencia</option>
                      <option value="Débito">Débito</option>
                      <option value="Crédito">Crédito</option>
                    </select>
                  </label>
                </div>

                <div
                  style={{
                    background: 'var(--bg)',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 700,
                  }}
                >
                  <span>Total general:</span>
                  <span>
                    {formatCLP(cart.reduce((acc, c) => acc + c.item.unitPrice * c.qty, 0))}
                  </span>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setShowCartModal(false)}
                  >
                    Seguir agregando
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Confirmar y Generar Voucher
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
