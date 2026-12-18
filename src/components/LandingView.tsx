import React from 'react';
import { Calendar, Clock, MapPin, Phone, Check, MessageCircle } from 'lucide-react';

const SERVICES = [
  {
    title: 'Mantención Preventiva',
    desc: 'Cambio de aceite sintético, filtros y revisión general según kilometraje.',
  },
  {
    title: 'Frenos y Suspensión',
    desc: 'Pastillas, discos, amortiguadores, tren delantero y alineación.',
  },
  {
    title: 'Diagnóstico con Scanner',
    desc: 'Revisión de fallas electrónicas, Check Engine, sensores y batería.',
  },
  {
    title: 'Afinamiento y Performance',
    desc: 'Bujías, inyección, puesta a punto y optimización de motor.',
  },
];

export const LandingView: React.FC = () => {
  return (
    <div className="app-shell" style={{ background: '#ffffff', color: '#111827' }}>
      <header
        className="topbar"
        style={{
          background: '#ffffff',
          borderBottom: '1px solid #e5e7eb',
        }}
      >
        <div className="brand">
          <img
            src="/logo-fieros-header.png"
            alt="Automotriz FIEROS"
            className="brand-logo"
          />
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <a
            href="#servicios"
            style={{
              color: '#374151',
              textDecoration: 'none',
              fontSize: '0.9rem',
              fontWeight: 600,
            }}
          >
            Servicios
          </a>
          <a
            href="#horarios"
            style={{
              color: '#374151',
              textDecoration: 'none',
              fontSize: '0.9rem',
              fontWeight: 600,
            }}
          >
            Horarios
          </a>
          <a href="/reservar.html" className="btn btn-primary">
            <Calendar size={16} />
            Agendar hora
          </a>
        </nav>
      </header>

      <main style={{ flex: 1 }}>
        {/* Hero */}
        <section
          style={{
            maxWidth: '1080px',
            margin: '0 auto',
            padding: '3rem 1.5rem 2.5rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '2.5rem',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p
              style={{
                color: '#dc2626',
                fontWeight: 700,
                fontSize: '0.85rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Taller Mecánico & Performance
            </p>

            <h1
              style={{
                fontSize: 'clamp(1.9rem, 4vw, 2.75rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                color: '#111827',
              }}
            >
              Mecánica confiable para tu vehículo en Automotriz FIEROS
            </h1>

            <p style={{ color: '#4b5563', fontSize: '1rem', lineHeight: 1.6 }}>
              Atención directa, diagnóstico claro y repuestos de calidad. Agenda tu hora
              online en menos de un minuto y evita esperas innecesarias.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
              <a
                href="/reservar.html"
                className="btn btn-primary"
                style={{ padding: '0.75rem 1.35rem', fontSize: '0.95rem' }}
              >
                Reservar hora ahora
              </a>
              <a
                href="#servicios"
                className="btn btn-outline"
                style={{ padding: '0.75rem 1.25rem', fontSize: '0.95rem' }}
              >
                Ver servicios
              </a>
            </div>
          </div>

          <div
            style={{
              background: '#f9fafb',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '2rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1.25rem',
            }}
          >
            <img
              src="/logo-fieros-icon.png"
              alt="Automotriz FIEROS"
              style={{ width: '180px', height: 'auto' }}
            />
            <div
              style={{
                width: '100%',
                borderTop: '1px solid #e5e7eb',
                paddingTop: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                fontSize: '0.875rem',
                color: '#374151',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Check size={16} color="#16a34a" />
                <span>Presupuesto claro antes de trabajar</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Check size={16} color="#16a34a" />
                <span>Repuestos verificados en taller</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Check size={16} color="#16a34a" />
                <span>Confirmación rápida por WhatsApp</span>
              </div>
            </div>
          </div>
        </section>

        {/* Servicios */}
        <section
          id="servicios"
          style={{
            background: '#f9fafb',
            borderTop: '1px solid #e5e7eb',
            borderBottom: '1px solid #e5e7eb',
            padding: '2.75rem 1.5rem',
          }}
        >
          <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.35rem' }}>
              Servicios del Taller
            </h2>
            <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
              Trabajamos en equipo para darte una solución rápida y segura.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '1rem',
              }}
            >
              {SERVICES.map((s) => (
                <div
                  key={s.title}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '10px',
                    padding: '1.25rem',
                  }}
                >
                  <h3
                    style={{
                      fontSize: '1rem',
                      fontWeight: 700,
                      marginBottom: '0.4rem',
                      color: '#111827',
                    }}
                  >
                    {s.title}
                  </h3>
                  <p style={{ color: '#4b5563', fontSize: '0.875rem', lineHeight: 1.5 }}>
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Horarios y Contacto */}
        <section
          id="horarios"
          style={{
            maxWidth: '1080px',
            margin: '0 auto',
            padding: '2.75rem 1.5rem 4.5rem',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <Clock size={20} color="#dc2626" style={{ marginTop: '2px' }} />
              <div>
                <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Horarios de Atención</div>
                <div style={{ color: '#4b5563', fontSize: '0.9rem' }}>
                  Lunes a Viernes: 09:00 – 18:30 hrs
                  <br />
                  Sábados: 09:30 – 14:00 hrs
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <MapPin size={20} color="#dc2626" style={{ marginTop: '2px' }} />
              <div>
                <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Automotriz FIEROS</div>
                <div style={{ color: '#4b5563', fontSize: '0.9rem' }}>
                  Atención con hora agendada para evitar esperas.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <Phone size={20} color="#dc2626" style={{ marginTop: '2px' }} />
              <div>
                <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>¿Necesitas hora?</div>
                <a
                  href="/reservar.html"
                  style={{ color: '#dc2626', fontWeight: 700, fontSize: '0.9rem' }}
                >
                  Ir al formulario de reserva →
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer
        style={{
          borderTop: '1px solid #e5e7eb',
          padding: '1.25rem 1.5rem',
          textAlign: 'center',
          fontSize: '0.8rem',
          color: '#6b7280',
          background: '#ffffff',
        }}
      >
        © {new Date().getFullYear()} Automotriz FIEROS. Todos los derechos reservados.
      </footer>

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
          boxShadow: '0 6px 18px rgba(0, 0, 0, 0.16)',
        }}
      >
        <MessageCircle size={22} />
        <span>¿Tienes dudas? Aquí las resolvemos</span>
      </a>
    </div>
  );
};
