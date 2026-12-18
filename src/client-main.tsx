import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ClientBookingView } from './components/ClientBookingView';
import { INITIAL_APPOINTMENTS } from './data/mockData';
import type { Appointment } from './types';

const STORAGE_KEY = 'tallerpro_appointments_v1';

function handleBookAppointment(apt: Omit<Appointment, 'id'>) {
  const saved = localStorage.getItem(STORAGE_KEY);
  const current: Appointment[] = saved ? JSON.parse(saved) : INITIAL_APPOINTMENTS;
  const newApt: Appointment = {
    ...apt,
    id: `apt-${Date.now()}`,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([newApt, ...current]));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ClientBookingView onBookAppointment={handleBookAppointment} />
  </StrictMode>
);
