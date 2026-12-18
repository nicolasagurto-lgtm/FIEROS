import React from 'react';
import { Package, AlertTriangle, PackageCheck, Boxes } from 'lucide-react';
import type { Appointment, InventoryItem } from '../types';

interface DashboardStatsProps {
  appointments: Appointment[];
  inventory: InventoryItem[];
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({ inventory }) => {
  const totalUnits = inventory.reduce((acc, item) => acc + item.stock, 0);
  const outOfStockCount = inventory.filter((i) => i.stock === 0).length;
  const lowStockCount = inventory.filter((i) => i.stock <= i.minStock).length;
  const totalInventoryValue = inventory.reduce(
    (acc, item) => acc + item.stock * item.unitPrice,
    0
  );

  const formatCLP = (amount: number) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(amount);

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-icon stat-blue">
          <Package size={22} />
        </div>
        <div>
          <div className="stat-value">{inventory.length}</div>
          <div className="stat-label">Repuestos Registrados</div>
          <div className="stat-sub">Catálogo activo</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon stat-amber">
          <Boxes size={22} />
        </div>
        <div>
          <div className="stat-value">{totalUnits}</div>
          <div className="stat-label">Unidades en Stock</div>
          <div className="stat-sub">Total en bodega</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon stat-red">
          <AlertTriangle size={22} />
        </div>
        <div>
          <div className="stat-value">{lowStockCount}</div>
          <div className="stat-label">Alertas de Stock</div>
          <div className="stat-sub">{outOfStockCount} sin stock</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon stat-green">
          <PackageCheck size={22} />
        </div>
        <div>
          <div className="stat-value">{formatCLP(totalInventoryValue)}</div>
          <div className="stat-label">Valor en Inventario</div>
          <div className="stat-sub">Total valorizado</div>
        </div>
      </div>
    </div>
  );
};
