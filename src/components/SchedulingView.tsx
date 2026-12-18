import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Search,
  Wrench,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Car,
  Phone,
  User,
  CalendarPlus,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import type { Appointment, AppointmentStatus, InventoryItem } from '../types';
import { matchPartsForService } from '../utils/partsMatcher';
import { createGoogleCalendarEvent } from '../utils/googleCalendar';

interface SchedulingViewProps {
  appointments: Appointment[];
  inventory: InventoryItem[];
  gcalToken: string | null;
  onAddAppointment: (apt: Omit<Appointment, 'id'>) => void;
  onUpdateStatus: (id: string, status: AppointmentStatus) => void;
  onDeleteAppointment: (id: string) => void;
  onToggleMechanicConfirm: (id: string) => void;
}

const STATUS_LABELS: Record<AppointmentStatus, { label: string; badgeClass: string }> = {
  programada: { label: 'Programada', badgeClass: 'badge-blue' },
  en_proceso: { label: 'En Proceso', badgeClass: 'badge-amber' },
  completada: { label: 'Completada', badgeClass: 'badge-green' },
  cancelada: { label: 'Cupo Liberado', badgeClass: 'badge-red' },
};

export const SchedulingView: React.FC<SchedulingViewProps> = ({
  appointments,
  inventory,
  gcalToken,
  onAddAppointment,
  onUpdateStatus,
  onDeleteAppointment,
  onToggleMechanicConfirm,
}) => {
  const today = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [syncedIds, setSyncedIds] = useState<Record<string, boolean>>({});

  const handleDirectSync = async (apt: Appointment) => {
    if (!gcalToken) return;
    try {
      await createGoogleCalendarEvent(gcalToken, apt);
      setSyncedIds((prev) => ({ ...prev, [apt.id]: true }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al sincronizar con Google Calendar');
    }
  };

  const [form, setForm] = useState<Omit<Appointment, 'id'>>({
    clientName: '',
    clientPhone: '',
    vehiclePlate: '',
    vehicleModel: '',
    serviceType: '',
    date: today,
    time: '09:00',
    status: 'programada',
    notes: '',
  });

  const filtered = appointments
    .filter((a) => {
      if (selectedDate && a.date !== selectedDate) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          a.clientName.toLowerCase().includes(q) ||
          a.vehiclePlate.toLowerCase().includes(q) ||
          a.vehicleModel.toLowerCase().includes(q) ||
          a.serviceType.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => a.time.localeCompare(b.time));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName || !form.vehiclePlate || !form.serviceType) return;
    onAddAppointment({
      ...form,
      vehiclePlate: form.vehiclePlate.toUpperCase(),
    });
    setForm({
      clientName: '',
      clientPhone: '',
      vehiclePlate: '',
      vehicleModel: '',
      serviceType: '',
      date: selectedDate || today,
      time: '09:00',
      status: 'programada',
      notes: '',
    });
    setShowModal(false);
  };

  const buildGoogleCalendarUrl = (apt: Appointment) => {
    const startDate = apt.date.replace(/-/g, '');
    const [hh, mm] = apt.time.split(':').map(Number);
    const startStr = `${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
    const endHour = (hh + 1) % 24;
    const endStr = `${String(endHour).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;

    const title = `FIEROS: ${apt.serviceType} (${apt.vehiclePlate})`;
    const details = [
      `Cliente: ${apt.clientName}`,
      apt.clientPhone ? `Teléfono: ${apt.clientPhone}` : '',
      `Vehículo: ${apt.vehicleModel || 'N/A'} (${apt.vehiclePlate})`,
      apt.notes ? `Notas: ${apt.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${startDate}T${startStr}/${startDate}T${endStr}`,
      details,
      location: 'Automotriz FIEROS',
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2>Agendamiento y Gestión de Cupos</h2>
          <p className="subtitle">
            Control de citas por bahía, mecánico y liberación de cupos en tiempo real.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />
          Nueva Cita
        </button>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <Calendar size={16} />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input"
          />
          {selectedDate && (
            <button
              className="btn-link"
              onClick={() => setSelectedDate('')}
              title="Ver todas las fechas"
            >
              Todas
            </button>
          )}
        </div>

        <div className="filter-group">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input"
          >
            <option value="all">Todos los estados</option>
            <option value="programada">Programadas</option>
            <option value="en_proceso">En Proceso</option>
            <option value="completada">Completadas</option>
            <option value="cancelada">Cupos Liberados</option>
          </select>
        </div>

        <div className="filter-group search-group">
          <Search size={16} />
          <input
            type="text"
            placeholder="Buscar por patente, cliente o servicio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input search-input"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <Calendar size={40} />
          <h3>No hay citas para los filtros seleccionados</h3>
          <p>Puedes agendar una nueva cita o cambiar la fecha de búsqueda.</p>
        </div>
      ) : (
        <div className="kanban-board">
          {(
            [
              {
                key: 'programada',
                title: 'Programadas',
                items: filtered.filter(
                  (a) => a.status === 'programada' || a.status === 'cancelada'
                ),
              },
              {
                key: 'en_proceso',
                title: 'En Proceso',
                items: filtered.filter((a) => a.status === 'en_proceso'),
              },
              {
                key: 'completada',
                title: 'Completadas',
                items: filtered.filter((a) => a.status === 'completada'),
              },
            ] as const
          ).map((col) => (
            <div key={col.key} className="kanban-column">
              <div className="kanban-column-header">
                <span>{col.title}</span>
                <span className="pill">{col.items.length}</span>
              </div>
              <div className="kanban-column-list">
                {col.items.length === 0 ? (
                  <div className="kanban-empty">Sin vehículos</div>
                ) : (
                  col.items.map((apt) => {
                    const statusInfo = STATUS_LABELS[apt.status];
                    return (
                      <div key={apt.id} className={`card apt-card status-border-${apt.status}`}>
                <div className="apt-card-header">
                  <div className="apt-time">
                    <Clock size={15} />
                    <span>{apt.time}</span>
                    <span className="apt-date-tag">{apt.date}</span>
                  </div>
                  <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.label}</span>
                </div>

                <div className="apt-vehicle">
                  <Car size={18} />
                  <div>
                    <strong>{apt.vehiclePlate}</strong>
                    <span> · {apt.vehicleModel || 'Vehículo'}</span>
                  </div>
                </div>

                <div className="apt-service">
                  <Wrench size={15} />
                  <span>{apt.serviceType}</span>
                </div>

                <div className="apt-meta">
                  <div>
                    <User size={14} /> {apt.clientName}
                  </div>
                  {apt.clientPhone && (
                    <div>
                      <Phone size={14} /> {apt.clientPhone}
                    </div>
                  )}
                </div>

                {apt.notes && <p className="apt-notes">“{apt.notes}”</p>}

                {apt.photoUrl && (
                  <img
                    src={apt.photoUrl}
                    alt="Foto adjunta del cliente"
                    style={{
                      width: '100%',
                      maxHeight: '140px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                    }}
                  />
                )}

                {apt.status !== 'cancelada' &&
                  apt.status !== 'completada' &&
                  (() => {
                    const suggested = matchPartsForService(
                      apt.serviceType,
                      apt.notes,
                      inventory
                    );
                    if (suggested.length === 0) return null;
                    const missing = suggested.filter((s) => s.availability === 'sin_stock');
                    const low = suggested.filter((s) => s.availability === 'bajo');
                    return (
                      <div className="parts-check-box">
                        <div className="parts-check-header">
                          <span>Chequeo de Repuestos</span>
                          {missing.length > 0 ? (
                            <span className="parts-alert-tag tag-red">
                              <AlertTriangle size={12} /> Faltan {missing.length}
                            </span>
                          ) : low.length > 0 ? (
                            <span className="parts-alert-tag tag-amber">
                              <AlertTriangle size={12} /> Stock bajo ({low.length})
                            </span>
                          ) : (
                            <span className="parts-alert-tag tag-green">Todo disponible</span>
                          )}
                        </div>
                        <ul className="parts-check-list">
                          {suggested.slice(0, 3).map(({ item, availability }) => (
                            <li key={item.id} className={`part-line part-${availability}`}>
                              <span>{item.name}</span>
                              <strong>
                                {availability === 'sin_stock'
                                  ? 'NO HAY (0)'
                                  : `${item.stock} uds`}
                              </strong>
                            </li>
                          ))}
                        </ul>
                        <label className="mechanic-confirm-label">
                          <input
                            type="checkbox"
                            checked={Boolean(apt.mechanicConfirmed)}
                            onChange={() => onToggleMechanicConfirm(apt.id)}
                          />
                          <ShieldCheck size={14} />
                          <span>Confirmado por el taller</span>
                        </label>
                      </div>
                    );
                  })()}

                <div className="apt-actions">
                  {apt.status === 'programada' && (
                    <>
                      <button
                        className="btn btn-sm btn-amber"
                        onClick={() => onUpdateStatus(apt.id, 'en_proceso')}
                      >
                        <PlayCircle size={14} /> Iniciar
                      </button>
                      <button
                        className="btn btn-sm btn-outline-red"
                        onClick={() => onUpdateStatus(apt.id, 'cancelada')}
                      >
                        <XCircle size={14} /> Liberar Cupo
                      </button>
                    </>
                  )}
                  {apt.status === 'en_proceso' && (
                    <button
                      className="btn btn-sm btn-green"
                      onClick={() => onUpdateStatus(apt.id, 'completada')}
                    >
                      <CheckCircle2 size={14} /> Completar
                    </button>
                  )}
                  {apt.status === 'cancelada' && (
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => onUpdateStatus(apt.id, 'programada')}
                    >
                      Reasignar Cupo
                    </button>
                  )}
                  {gcalToken ? (
                    <button
                      className={`btn btn-sm ${syncedIds[apt.id] ? 'btn-green' : 'btn-outline'}`}
                      onClick={() => handleDirectSync(apt)}
                      title="Sincronizar directo con Google Calendar"
                    >
                      <CalendarPlus size={14} />{' '}
                      {syncedIds[apt.id] ? 'Sincronizado ✓' : 'Sincronizar'}
                    </button>
                  ) : (
                    <a
                      href={buildGoogleCalendarUrl(apt)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-outline"
                      title="Abrir en Google Calendar"
                    >
                      <CalendarPlus size={14} /> Calendar
                    </a>
                  )}
                  <button
                    className="btn-link danger-link"
                    onClick={() => onDeleteAppointment(apt.id)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Agendar Nueva Cita</h3>
              <button className="btn-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row">
                <label>
                  Cliente *
                  <input
                    type="text"
                    required
                    className="input"
                    value={form.clientName}
                    onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                    placeholder="Nombre completo"
                  />
                </label>
                <label>
                  Teléfono
                  <input
                    type="text"
                    className="input"
                    value={form.clientPhone}
                    onChange={(e) => setForm({ ...form, clientPhone: e.target.value })}
                    placeholder="+56 9 ..."
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  Patente *
                  <input
                    type="text"
                    required
                    className="input"
                    value={form.vehiclePlate}
                    onChange={(e) => setForm({ ...form, vehiclePlate: e.target.value })}
                    placeholder="Ej: KLRF-42"
                  />
                </label>
                <label>
                  Marca / Modelo / Año
                  <input
                    type="text"
                    className="input"
                    value={form.vehicleModel}
                    onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                    placeholder="Ej: Toyota Corolla 2020"
                  />
                </label>
              </div>

              <label>
                Servicio / Trabajo a realizar *
                <input
                  type="text"
                  required
                  className="input"
                  value={form.serviceType}
                  onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                  placeholder="Ej: Mantención 40.000 km, Cambio de frenos..."
                />
              </label>

              <div className="form-row">
                <label>
                  Fecha *
                  <input
                    type="date"
                    required
                    className="input"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </label>
                <label>
                  Hora *
                  <input
                    type="time"
                    required
                    className="input"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                  />
                </label>
              </div>

              <label>
                Notas / Observaciones
                <textarea
                  className="input"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Síntomas reportados por el cliente..."
                />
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
                  Guardar Cita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
