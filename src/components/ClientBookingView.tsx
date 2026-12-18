import React, { useState } from 'react';
import { Calendar, CheckCircle2, Car, Wrench, Clock, Phone, User, MessageCircle } from 'lucide-react';
import type { Appointment } from '../types';

interface ClientBookingViewProps {
  onBookAppointment: (apt: Omit<Appointment, 'id'>) => void;
  onSwitchToWorkshop?: () => void;
}

const COMMON_SERVICES = [
  'Mantención por kilometraje',
  'Cambio de aceite y filtros',
  'Cambio de pastillas / frenos',
  'Diagnóstico con scanner',
  'Alineación y balanceo',
  'Revisión de suspensión / tren delantero',
  'Otro servicio',
];

const TIME_SLOTS = ['09:00', '10:30', '12:00', '14:30', '16:00', '17:30'];

export const ClientBookingView: React.FC<ClientBookingViewProps> = ({
  onBookAppointment,
  onSwitchToWorkshop,
}) => {
  const today = new Date().toISOString().split('T')[0];
  const [submittedApt, setSubmittedApt] = useState<Omit<Appointment, 'id'> | null>(null);

  const [form, setForm] = useState({
    clientName: '',
    clientPhone: '',
    vehiclePlate: '',
    vehicleModel: '',
    serviceType: COMMON_SERVICES[0],
    customService: '',
    date: today,
    time: TIME_SLOTS[0],
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalService =
      form.serviceType === 'Otro servicio' && form.customService.trim()
        ? form.customService.trim()
        : form.serviceType;

    const newApt: Omit<Appointment, 'id'> = {
      clientName: form.clientName.trim(),
      clientPhone: form.clientPhone.trim(),
      vehiclePlate: form.vehiclePlate.trim().toUpperCase(),
      vehicleModel: form.vehicleModel.trim(),
      serviceType: finalService,
      date: form.date,
      time: form.time,
      status: 'programada',
      notes: form.notes.trim(),
    };

    onBookAppointment(newApt);
    setSubmittedApt(newApt);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img
            src="/logo-fieros-header.png"
            alt="FIEROS Performance"
            className="brand-logo"
          />
          <span className="brand-sub">Reserva de Hora Online</span>
        </div>
        {onSwitchToWorkshop && (
          <button className="btn btn-outline btn-sm" onClick={onSwitchToWorkshop}>
            Volver al Taller
          </button>
        )}
      </header>

      <main className="main-content" style={{ maxWidth: '680px' }}>
        {submittedApt ? (
          <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
            <CheckCircle2
              size={52}
              color="var(--green)"
              style={{ margin: '0 auto 0.75rem' }}
            />
            <h2 style={{ marginBottom: '0.4rem' }}>¡Hora Reservada con Éxito!</h2>
            <p className="subtitle" style={{ marginBottom: '1.5rem' }}>
              Te esperamos en <strong>Automotriz FIEROS</strong>. Aquí tienes el resumen de tu
              cita:
            </p>

            <div
              className="card"
              style={{
                background: 'var(--bg)',
                padding: '1rem 1.25rem',
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                marginBottom: '1.5rem',
                fontSize: '0.9rem',
              }}
            >
              <div>
                <strong>Cliente:</strong> {submittedApt.clientName} ({submittedApt.clientPhone})
              </div>
              <div>
                <strong>Vehículo:</strong> {submittedApt.vehicleModel || 'Vehículo'} ·{' '}
                <strong>{submittedApt.vehiclePlate}</strong>
              </div>
              <div>
                <strong>Servicio:</strong> {submittedApt.serviceType}
              </div>
              <div>
                <strong>Fecha y Hora:</strong> {submittedApt.date} a las {submittedApt.time} hrs
              </div>
            </div>

            <button
              className="btn btn-primary"
              onClick={() => {
                setSubmittedApt(null);
                setForm({
                  clientName: '',
                  clientPhone: '',
                  vehiclePlate: '',
                  vehicleModel: '',
                  serviceType: COMMON_SERVICES[0],
                  customService: '',
                  date: today,
                  time: TIME_SLOTS[0],
                  notes: '',
                });
              }}
            >
              Agendar otra hora
            </button>
          </div>
        ) : (
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                Agenda tu hora en Automotriz FIEROS
              </h2>
              <p className="subtitle">
                Completa los datos de tu vehículo y elige el horario que más te acomode.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="modal-form" style={{ padding: 0 }}>
              <div className="form-row">
                <label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <User size={14} /> Tu Nombre *
                  </span>
                  <input
                    type="text"
                    required
                    className="input"
                    value={form.clientName}
                    onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                    placeholder="Nombre y apellido"
                  />
                </label>
                <label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Phone size={14} /> Teléfono / WhatsApp *
                  </span>
                  <input
                    type="tel"
                    required
                    className="input"
                    value={form.clientPhone}
                    onChange={(e) => setForm({ ...form, clientPhone: e.target.value })}
                    placeholder="+56 9 1234 5678"
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Car size={14} /> Patente *
                  </span>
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
                  Marca / Modelo / Año *
                  <input
                    type="text"
                    required
                    className="input"
                    value={form.vehicleModel}
                    onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                    placeholder="Ej: Mazda CX-5 2021"
                  />
                </label>
              </div>

              <label>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Wrench size={14} /> ¿Qué servicio necesitas? *
                </span>
                <select
                  className="input"
                  value={form.serviceType}
                  onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                >
                  {COMMON_SERVICES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              {form.serviceType === 'Otro servicio' && (
                <label>
                  Describe el servicio *
                  <input
                    type="text"
                    required
                    className="input"
                    value={form.customService}
                    onChange={(e) => setForm({ ...form, customService: e.target.value })}
                    placeholder="Ej: Revisión de aire acondicionado"
                  />
                </label>
              )}

              <div className="form-row">
                <label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Calendar size={14} /> Fecha *
                  </span>
                  <input
                    type="date"
                    required
                    min={today}
                    className="input"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </label>
                <label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Clock size={14} /> Hora *
                  </span>
                  <select
                    className="input"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                  >
                    {TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        {t} hrs
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Comentarios o síntomas del vehículo (opcional)
                <textarea
                  className="input"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Cuéntanos si escuchas algún ruido, luz encendida, etc."
                />
              </label>

              <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center', padding: '0.75rem' }}>
                Confirmar Reserva
              </button>
            </form>
          </div>
        )}
      </main>

      <a
        href="https://wa.me/56900000000?text=Hola%20Automotriz%20FIEROS%2C%20tengo%20una%20consulta%20sobre%20mi%20veh%C3%ADculo."
        target="_blank"
        rel="noopener noreferrer"
        title="Escribir por WhatsApp a Automotriz FIEROS"
        style={{
          position: 'fixed',
          bottom: '1.25rem',
          right: '1.25rem',
          zIndex: 60,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.75rem 1.15rem',
          borderRadius: '999px',
          background: '#25D366',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: '0.9rem',
          textDecoration: 'none',
          boxShadow: '0 10px 25px rgba(37, 211, 102, 0.35)',
        }}
      >
        <MessageCircle size={22} />
        <span>¿Tienes dudas? Aquí las resolvemos</span>
      </a>
    </div>
  );
};
