import type { Appointment } from '../types';

const GCAL_CLIENT_ID_KEY = 'fieros_gcal_client_id';
const GCAL_SCOPE = 'https://www.googleapis.com/auth/calendar.events';

export function getStoredClientId(): string {
  return localStorage.getItem(GCAL_CLIENT_ID_KEY) || '';
}

export function setStoredClientId(clientId: string): void {
  localStorage.setItem(GCAL_CLIENT_ID_KEY, clientId.trim());
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

export function requestGoogleAccessToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error('Google Identity Services aún no ha cargado. Recarga la página.'));
      return;
    }

    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: GCAL_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error || 'No se pudo obtener el token de acceso.'));
        } else {
          resolve(response.access_token);
        }
      },
    });

    tokenClient.requestAccessToken();
  });
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  apt: Appointment
): Promise<{ htmlLink?: string }> {
  const [hh, mm] = apt.time.split(':').map(Number);
  const startDateTime = `${apt.date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
  const endHour = (hh + 1) % 24;
  const endDateTime = `${apt.date}T${String(endHour).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;

  const description = [
    `Cliente: ${apt.clientName}`,
    apt.clientPhone ? `Teléfono: ${apt.clientPhone}` : '',
    `Vehículo: ${apt.vehicleModel || 'N/A'} (${apt.vehiclePlate})`,
    apt.notes ? `Notas: ${apt.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `FIEROS: ${apt.serviceType} (${apt.vehiclePlate})`,
        location: 'Automotriz FIEROS',
        description,
        start: {
          dateTime: startDateTime,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        end: {
          dateTime: endDateTime,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error ${res.status}: ${errText}`);
  }

  return res.json();
}
