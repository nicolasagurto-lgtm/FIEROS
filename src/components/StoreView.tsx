import React, { useState, useEffect } from 'react';
import {
  Search,
  ShoppingCart,
  Package,
  Plus,
  Minus,
  MessageCircle,
  Wrench,
  Settings,
  Mountain,
  ChevronRight,
  Flame,
} from 'lucide-react';
import type { InventoryItem } from '../types';
import { isFirebaseConfigured, fetchStoreCatalog } from '../utils/firebase';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import '../store.css';

const WHATSAPP_NUMBER = '56957130002';

const BRANDS = [
  'YATO',
  'Rough Country',
  'Bully Dog',
  'K&N',
  'Formula 1',
  'LEGO',
  'Red Bull',
  'Ford',
  'Mustang',
  'TOYOTA',
];

export const StoreView: React.FC = () => {
  const [items, setItems] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('tallerpro_inventory_v1');
    return saved ? JSON.parse(saved) : [];
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<Array<{ item: InventoryItem; qty: number }>>([]);
  const [showCart, setShowCart] = useState<boolean>(false);
  const [quickViewItem, setQuickViewItem] = useState<InventoryItem | null>(null);
  const [activeTab, setActiveTab] = useState<'inicio' | 'catalogo'>(() =>
    window.location.hash === '#catalogo' ? 'catalogo' : 'inicio'
  );
  const [carouselIndex, setCarouselIndex] = useState<number>(0);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const goToTab = (tab: 'inicio' | 'catalogo') => {
    setActiveTab(tab);
    window.location.hash = tab === 'catalogo' ? '#catalogo' : '#inicio';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const CACHE_KEY = 'fieros_store_cache_v1';
    const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos

    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { ts, data } = JSON.parse(cached) as { ts: number; data: InventoryItem[] };
        if (Date.now() - ts < CACHE_TTL_MS && Array.isArray(data) && data.length > 0) {
          setItems(data);
          return;
        }
      }
    } catch {
      // Ignorar errores de parseo de caché
    }

    let cancelled = false;
    fetchStoreCatalog(48)
      .then(({ items: cloudItems, lastDoc: cursor, hasMore: more }) => {
        if (cancelled || cloudItems.length === 0) return;
        setItems(cloudItems);
        setLastDoc(cursor);
        setHasMore(more);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: cloudItems }));
        } catch {
          // Ignorar si localStorage está lleno
        }
      })
      .catch((err) => {
        console.error('Error cargando catálogo:', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoadMore = async () => {
    if (!lastDoc || loadingMore) return;
    setLoadingMore(true);
    try {
      const { items: moreItems, lastDoc: nextCursor, hasMore: more } = await fetchStoreCatalog(48, lastDoc);
      if (moreItems.length > 0) {
        setItems((prev) => [...prev, ...moreItems]);
      }
      setLastDoc(nextCursor);
      setHasMore(more);
    } catch (err) {
      console.error('Error cargando más productos:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const categories = Array.from(
    new Set(items.map((i) => i.category).filter(Boolean))
  );

  const inStockItems = items.filter((item) => item.stock > 0);

  useEffect(() => {
    if (inStockItems.length <= 3) return;
    const timer = setInterval(() => {
      setCarouselIndex((prev) => (prev + 3) % inStockItems.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [inStockItems.length]);

  const rotatingProducts =
    inStockItems.length <= 3
      ? inStockItems
      : [0, 1, 2].map((offset) => inStockItems[(carouselIndex + offset) % inStockItems.length]);

  const filtered = items.filter((item) => {
    if (item.stock <= 0) return false;
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const formatCLP = (amount: number) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(amount);

  const addToCart = (item: InventoryItem) => {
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

  const cartCount = cart.reduce((acc, c) => acc + c.qty, 0);
  const cartTotal = cart.reduce((acc, c) => acc + c.item.unitPrice * c.qty, 0);

  const buildWhatsAppOrderUrl = () => {
    const lines = cart
      .map(
        (c) =>
          `• ${c.qty}x ${c.item.name} (${c.item.unitPrice > 0 ? formatCLP(c.item.unitPrice * c.qty) : 'Por cotizar'})`
      )
      .join('\n');
    const msg = `Hola Fieros Garage Performance! Quiero consultar/comprar estos productos:\n\n${lines}\n\nTotal estimado: ${formatCLP(cartTotal)}`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="fieros-store">
      {/* Header */}
      <header className="fg-header">
        <div className="fg-topbar-inner">
          <a
            href="#inicio"
            className="fg-brand"
            onClick={(e) => {
              e.preventDefault();
              goToTab('inicio');
            }}
          >
            <img
              src="/logo-fieros-header.png"
              alt="Fieros Garage Performance"
              className="fg-brand-logo"
            />
          </a>

          <nav className="fg-nav">
            <a
              href="#inicio"
              className={activeTab === 'inicio' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                goToTab('inicio');
              }}
            >
              Inicio
            </a>
            <a
              href="#catalogo"
              className={activeTab === 'catalogo' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                goToTab('catalogo');
              }}
            >
              Productos
            </a>
            <a
              href="https://www.fieros.cl/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Taller
            </a>
          </nav>

          <div className="fg-header-actions">
            <a
              href="https://www.instagram.com/fierosperformanceoficial/?hl=es"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Fieros Performance"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: '1px solid var(--fg-border)',
                background: 'var(--fg-surface-2)',
                color: '#e2e8f0',
                textDecoration: 'none',
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://www.facebook.com/fieros.cl/?locale=es_LA"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook Fieros"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: '1px solid var(--fg-border)',
                background: 'var(--fg-surface-2)',
                color: '#e2e8f0',
                textDecoration: 'none',
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
            <button
              className={`fg-cart-btn ${cartCount > 0 ? 'has-items' : ''}`}
              onClick={() => setShowCart(true)}
            >
              <ShoppingCart size={17} />
              Carrito ({cartCount})
            </button>
          </div>
        </div>
      </header>

      {activeTab === 'inicio' ? (
        <>
          {/* Hero */}
      <section id="inicio" className="fg-hero">
        <div className="fg-hero-inner">
          <div className="fg-hero-grid">
            <div>
              <div className="fg-eyebrow">
                <Flame size={15} />
                Fieros Garage Performance
              </div>
              <h1 className="fg-hero-title">
                Lleva tu vehículo al
                <span>Siguiente Nivel</span>
              </h1>
              <p className="fg-hero-sub">
                Performance &middot; Off-Road &middot; Accesorios Exclusivos
              </p>

              <div className="fg-pillars">
                <div className="fg-pillar">
                  <Wrench size={18} className="fg-pillar-icon" />
                  <span>Taller Especializado</span>
                </div>
                <div className="fg-pillar">
                  <Settings size={18} className="fg-pillar-icon" />
                  <span>Modificaciones y Performance</span>
                </div>
                <div className="fg-pillar">
                  <Mountain size={18} className="fg-pillar-icon" />
                  <span>Accesorios Off-Road</span>
                </div>
              </div>

              <div className="fg-hero-ctas">
                <button
                  type="button"
                  className="fg-btn-primary"
                  onClick={() => goToTab('catalogo')}
                >
                  <ShoppingCart size={16} />
                  Explorar Productos
                  <ChevronRight size={16} />
                </button>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hola! Quiero cotizar una instalación en el taller.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fg-btn-secondary"
                >
                  <Wrench size={16} />
                  Cotizar Instalación
                  <ChevronRight size={16} />
                </a>
              </div>
            </div>

            <div className="fg-hero-visual" style={{ opacity: 0, pointerEvents: 'none' }} aria-hidden="true" />
          </div>

          {/* Two Divisions */}
          <div id="divisiones" className="fg-divisions">
            <div className="fg-division-card fg-division-performance">
              <div className="fg-division-title">
                FIEROS <span>PERFORMANCE</span>
              </div>
              <p className="fg-division-desc">
                Repuestos, modificaciones, accesorios Off-Road y taller especializado para llevar tu camioneta o auto al máximo rendimiento.
              </p>
            </div>
            <div className="fg-division-card fg-division-garage">
              <div className="fg-division-title">
                FIEROS <span>GARAGE</span>
              </div>
              <p className="fg-division-desc">
                Escuderías de Fórmula 1, autos y maquinaria de colección, vestuario y accesorios exclusivos para fanáticos del motor.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Brands Strip */}
      <div className="fg-brands">
        <div className="fg-brands-inner">
          {BRANDS.map((brand) => (
            <span key={brand} className="fg-brand-tag">
              {brand}
            </span>
          ))}
        </div>
      </div>

      {/* Featured 3 Rotating Products */}
      <section className="fg-catalog">
        <div className="fg-catalog-header">
          <div>
            <h2 className="fg-catalog-title">Productos Destacados</h2>
            <p className="fg-catalog-sub">
              Selección rotativa en tiempo real &middot; Haz clic en &ldquo;Explorar Productos&rdquo; para ver el catálogo completo.
            </p>
          </div>
          <button
            type="button"
            className="fg-btn-primary"
            style={{ padding: '0.65rem 1.2rem', fontSize: '0.82rem' }}
            onClick={() => goToTab('catalogo')}
          >
            Ver catálogo completo
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="fg-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          {rotatingProducts.map((item) => (
            <div key={item.id} className="fg-card">
              <div className="fg-card-img-wrap" onClick={() => setQuickViewItem(item)}>
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    className="fg-card-img"
                  />
                ) : (
                  <Package size={40} color="#64748b" />
                )}
              </div>
              <div className="fg-card-body">
                <div className="fg-card-top">
                  <span className="fg-pill">{item.category}</span>
                  <span className="fg-badge-stock">Disponible</span>
                </div>
                <div
                  className="fg-card-name"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setQuickViewItem(item)}
                >
                  {item.name}
                </div>
                <div className="fg-card-price">
                  {item.unitPrice > 0 ? formatCLP(item.unitPrice) : 'Consultar precio'}
                </div>
                <button
                  className="fg-add-btn"
                  onClick={() => addToCart(item)}
                >
                  <ShoppingCart size={15} />
                  Agregar al carrito
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
        </>
      ) : (
      /* Full Catalog Tab */
      <main id="catalogo" className="fg-catalog">
        <div className="fg-catalog-header">
          <div>
            <h2 className="fg-catalog-title">Catálogo Automotriz FIEROS</h2>
            <p className="fg-catalog-sub">
              Explora nuestros productos disponibles y solicita tu pedido directo por WhatsApp.
            </p>
          </div>
          <button
            type="button"
            className="fg-btn-secondary"
            style={{ padding: '0.6rem 1rem', fontSize: '0.8rem' }}
            onClick={() => goToTab('inicio')}
          >
            ← Volver al inicio
          </button>
        </div>

        <div className="fg-cat-pills">
          <button
            type="button"
            className={`fg-cat-pill ${categoryFilter === 'all' ? 'active' : ''}`}
            onClick={() => setCategoryFilter('all')}
          >
            Todas
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={`fg-cat-pill ${categoryFilter === c ? 'active' : ''}`}
              onClick={() => setCategoryFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="fg-filters">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="fg-select"
          >
            <option value="all">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="fg-search-wrap">
            <Search size={16} />
            <input
              type="text"
              placeholder="Buscar producto..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="fg-search-input"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '4rem 1rem',
              background: 'var(--fg-surface)',
              borderRadius: '12px',
              border: '1px solid var(--fg-border)',
              color: 'var(--fg-muted)',
            }}
          >
            <Package size={40} style={{ marginBottom: '0.75rem', opacity: 0.6 }} />
            <h3 style={{ color: 'var(--fg-text)', marginBottom: '0.25rem' }}>
              No hay productos disponibles
            </h3>
            <p>Prueba con otra categoría o término de búsqueda.</p>
          </div>
        ) : (
          <>
          <div className="fg-grid">
            {filtered.map((item) => (
              <div key={item.id} className="fg-card">
                <div className="fg-card-img-wrap" onClick={() => setQuickViewItem(item)}>
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="fg-card-img"
                    />
                  ) : (
                    <Package size={40} color="#64748b" />
                  )}
                </div>
                <div className="fg-card-body">
                  <div className="fg-card-top">
                    <span className="fg-pill">{item.category}</span>
                    <span className="fg-badge-stock">Disponible</span>
                  </div>
                  <div
                    className="fg-card-name"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setQuickViewItem(item)}
                  >
                    {item.name}
                  </div>
                  <div className="fg-card-price">
                    {item.unitPrice > 0 ? formatCLP(item.unitPrice) : 'Consultar precio'}
                  </div>
                  <button
                    className="fg-add-btn"
                    onClick={() => addToCart(item)}
                  >
                    <ShoppingCart size={15} />
                    Agregar al carrito
                  </button>
                </div>
              </div>
            ))}
          </div>
          {hasMore && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}>
              <button
                className="fg-btn-primary"
                onClick={handleLoadMore}
                disabled={loadingMore}
                style={{ minWidth: '220px', opacity: loadingMore ? 0.7 : 1 }}
              >
                {loadingMore ? 'Cargando...' : 'Cargar más productos'}
              </button>
            </div>
          )}
          </>
        )}
      </main>
      )}

      {/* Quick View Modal */}
      {quickViewItem && (
        <div className="fg-modal-backdrop" onClick={() => setQuickViewItem(null)}>
          <div className="fg-modal" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <div className="fg-modal-header">
              <span className="fg-pill">{quickViewItem.category}</span>
              <button className="fg-modal-close" onClick={() => setQuickViewItem(null)}>
                ×
              </button>
            </div>
            <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '10px',
                  height: '260px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1rem',
                }}
              >
                {quickViewItem.imageUrl ? (
                  <img
                    src={quickViewItem.imageUrl}
                    alt={quickViewItem.name}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <Package size={48} color="#64748b" />
                )}
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <span className="fg-badge-stock">Stock: {quickViewItem.stock}</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--fg-orange)' }}>
                    {quickViewItem.unitPrice > 0 ? formatCLP(quickViewItem.unitPrice) : 'Consultar precio'}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, lineHeight: 1.35 }}>
                  {quickViewItem.name}
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="fg-add-btn"
                  style={{ flex: 1, padding: '0.8rem 1rem' }}
                  onClick={() => {
                    addToCart(quickViewItem);
                    setQuickViewItem(null);
                    setShowCart(true);
                  }}
                >
                  <ShoppingCart size={16} />
                  Agregar al carrito
                </button>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola! Me interesa este producto: ${quickViewItem.name}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fg-btn-primary"
                  style={{ background: '#25D366', boxShadow: 'none', padding: '0.8rem 1rem', fontSize: '0.82rem' }}
                >
                  <MessageCircle size={16} />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      {showCart && (
        <div className="fg-drawer-backdrop" onClick={() => setShowCart(false)}>
          <div className="fg-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="fg-modal-header">
              <h3 style={{ fontWeight: 800 }}>Tu Carrito ({cartCount})</h3>
              <button className="fg-modal-close" onClick={() => setShowCart(false)}>
                ×
              </button>
            </div>
            {cart.length === 0 ? (
              <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--fg-muted)', margin: 'auto 0' }}>
                <ShoppingCart size={36} style={{ opacity: 0.4, marginBottom: '0.75rem' }} />
                <div>Tu carrito está vacío.</div>
              </div>
            ) : (
              <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, overflow: 'hidden' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, overflowY: 'auto' }}>
                  {cart.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.65rem 0.75rem',
                        background: 'var(--fg-surface-2)',
                        border: '1px solid var(--fg-border)',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>
                          {item.unitPrice > 0 ? `${formatCLP(item.unitPrice)} c/u` : 'Por cotizar'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '6px',
                            border: '1px solid var(--fg-border)',
                            background: 'var(--fg-surface)',
                            color: '#fff',
                            cursor: 'pointer',
                            display: 'grid',
                            placeItems: 'center',
                          }}
                        >
                          <Minus size={13} />
                        </button>
                        <strong style={{ minWidth: '20px', textAlign: 'center' }}>{qty}</strong>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          disabled={qty >= item.stock}
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '6px',
                            border: '1px solid var(--fg-border)',
                            background: 'var(--fg-surface)',
                            color: '#fff',
                            cursor: 'pointer',
                            display: 'grid',
                            placeItems: 'center',
                          }}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    background: 'var(--fg-surface-2)',
                    border: '1px solid var(--fg-border)',
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 800,
                  }}
                >
                  <span>Total estimado:</span>
                  <span style={{ color: 'var(--fg-orange)' }}>{formatCLP(cartTotal)}</span>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="fg-btn-secondary"
                    style={{ padding: '0.65rem 1rem', fontSize: '0.8rem' }}
                    onClick={() => setShowCart(false)}
                  >
                    Seguir viendo
                  </button>
                  <a
                    href={buildWhatsAppOrderUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fg-btn-primary"
                    style={{
                      background: '#25D366',
                      boxShadow: 'none',
                      padding: '0.65rem 1rem',
                      fontSize: '0.8rem',
                    }}
                  >
                    <MessageCircle size={16} /> Pedir por WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating WhatsApp */}
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hola Fieros Garage Performance! Tengo una consulta.')}`}
        target="_blank"
        rel="noopener noreferrer"
        className="fg-floating-wa"
      >
        <MessageCircle size={20} />
        <span>¿Tienes dudas? Aquí las resolvemos</span>
      </a>
    </div>
  );
};
