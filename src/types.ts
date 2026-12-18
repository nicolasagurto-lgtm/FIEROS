export type AppointmentStatus = 'programada' | 'en_proceso' | 'completada' | 'cancelada';

export interface Appointment {
  id: string;
  clientName: string;
  clientPhone: string;
  vehiclePlate: string;
  vehicleModel: string;
  serviceType: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: AppointmentStatus;
  notes?: string;
  mechanicConfirmed?: boolean;
  photoUrl?: string;
}

export type PartCategory =
  | 'Filtros'
  | 'Frenos'
  | 'Aceites y Lubricantes'
  | 'Encendido'
  | 'Suspensión'
  | 'Eléctrico'
  | 'Otros';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  costPrice?: number;
  unitPrice: number;
  location: string;
  supplier: string;
  imageUrl?: string;
}
