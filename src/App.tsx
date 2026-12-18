import { useState, useEffect } from 'react';
import { Package, Sparkles, X, LogOut, Cloud, CloudOff } from 'lucide-react';
import type { Appointment, InventoryItem } from './types';
import { INITIAL_APPOINTMENTS, INITIAL_INVENTORY } from './data/mockData';
import { DashboardStats } from './components/DashboardStats';
import { InventoryView } from './components/InventoryView';
import { AssistantView } from './components/AssistantView';
import { LoginView } from './components/LoginView';
import {
  isFirebaseConfigured,
  subscribeInventory,
  saveInventoryItemToCloud,
  deleteInventoryItemFromCloud,
} from './utils/firebase';

const STORAGE_KEYS = {
  APPOINTMENTS: 'tallerpro_appointments_v1',
  INVENTORY: 'tallerpro_inventory_v1',
  AUTH: 'fieros_auth_v1',
};

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.AUTH) === 'true'
  );
  const [showFloatingAI, setShowFloatingAI] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.APPOINTMENTS);
    return saved ? JSON.parse(saved) : INITIAL_APPOINTMENTS;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.INVENTORY);
    return saved ? JSON.parse(saved) : INITIAL_INVENTORY;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsubscribe = subscribeInventory((cloudItems) => {
      if (cloudItems.length > 0) {
        setInventory(cloudItems);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleAddAppointment = (apt: Omit<Appointment, 'id'>) => {
    const newApt: Appointment = {
      ...apt,
      id: `apt-${Date.now()}`,
    };
    setAppointments((prev) => [newApt, ...prev]);
  };

  const handleAdjustStock = (id: string, delta: number) => {
    setInventory((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, stock: Math.max(0, item.stock + delta) };
        saveInventoryItemToCloud(updated);
        return updated;
      })
    );
  };

  const handleAddItem = (item: Omit<InventoryItem, 'id'>) => {
    const newItem: InventoryItem = {
      ...item,
      id: `inv-${Date.now()}`,
    };
    setInventory((prev) => [newItem, ...prev]);
    saveInventoryItemToCloud(newItem);
  };

  const handleUpdateItem = (updated: InventoryItem) => {
    setInventory((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    saveInventoryItemToCloud(updated);
  };

  const handleDeleteItem = (id: string) => {
    setInventory((prev) => prev.filter((i) => i.id !== id));
    deleteInventoryItemFromCloud(id);
  };

  const handleLoginSuccess = () => {
    localStorage.setItem(STORAGE_KEYS.AUTH, 'true');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH);
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img
            src="/logo-fieros-header.png"
            alt="FIEROS Performance"
            className="brand-logo"
          />
          <span className="brand-sub">Control de Inventario</span>
        </div>

        <nav className="nav-tabs">
          <button className="nav-tab active">
            <Package size={18} />
            Inventario
          </button>
        </nav>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span
            className={`badge ${isFirebaseConfigured ? 'badge-green' : 'badge-amber'}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
            title={
              isFirebaseConfigured
                ? 'Sincronizado con Cloud Firestore'
                : 'Guardado solo en este dispositivo (falta .env de Firebase)'
            }
          >
            {isFirebaseConfigured ? <Cloud size={13} /> : <CloudOff size={13} />}
            {isFirebaseConfigured ? 'Nube' : 'Local'}
          </span>
          <button
            className="btn btn-outline btn-sm"
            onClick={handleLogout}
            title="Cerrar sesión"
          >
            <LogOut size={14} />
            Salir
          </button>
        </div>
      </header>

      <main className="main-content">
        <DashboardStats appointments={appointments} inventory={inventory} />

        <InventoryView
          items={inventory}
          onAdjustStock={handleAdjustStock}
          onAddItem={handleAddItem}
          onUpdateItem={handleUpdateItem}
          onDeleteItem={handleDeleteItem}
        />
      </main>

      <div className="floating-ai-wrapper">
        {showFloatingAI && (
          <div className="floating-ai-panel card">
            <div className="floating-ai-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                <Sparkles size={16} color="var(--primary)" />
                <span>Asistente FIEROS</span>
              </div>
              <button
                className="btn-close"
                onClick={() => setShowFloatingAI(false)}
                title="Cerrar asistente"
              >
                ×
              </button>
            </div>
            <div className="floating-ai-body">
              <AssistantView
                appointments={appointments}
                inventory={inventory}
                onAddAppointment={handleAddAppointment}
                onAdjustStock={handleAdjustStock}
                onAddItem={handleAddItem}
              />
            </div>
          </div>
        )}
        <button
          className="floating-ai-fab"
          onClick={() => setShowFloatingAI((v) => !v)}
          title="Abrir Asistente IA"
        >
          {showFloatingAI ? <X size={22} /> : <Sparkles size={22} />}
          <span>{showFloatingAI ? 'Cerrar' : 'Asistente IA'}</span>
        </button>
      </div>
    </div>
  );
}

export default App;
