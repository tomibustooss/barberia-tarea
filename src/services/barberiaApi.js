import {
  mockAppointments,
  mockBarbers,
  mockBranches,
  mockClientes,
  mockPromotions,
  mockServices
} from '../data/mockData';

const API_BASE = 'http://localhost:8081';
const AUTH_KEY = 'barberia_auth';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Devuelve el token JWT almacenado, o null si no hay sesión */
const getToken = () => {
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    return stored ? JSON.parse(stored).token : null;
  } catch {
    return null;
  }
};

/** Devuelve el id del usuario autenticado, o 1 como fallback para demo */
export const getClienteIdActual = () => {
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    return stored ? JSON.parse(stored).id : 1;
  } catch {
    return 1;
  }
};

/** Headers base con Authorization JWT si hay sesión */
const authHeaders = (extra = {}) => {
  const headers = { 'Content-Type': 'application/json', ...extra };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

/** Fetch genérico con fallback a datos mock si el backend no responde */
async function fetchJson(url, fallbackData, options = {}) {
  try {
    const response = await fetch(url, {
      headers: authHeaders(options.headers || {}),
      ...options
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } catch {
    return fallbackData;
  }
}

// ─── LocalStorage para citas (caché local) ──────────────────────────────────

const LOCAL_APPOINTMENTS_KEY = 'barberia_local_appointments';

const readLocalAppointments = () => {
  try {
    const stored = localStorage.getItem(LOCAL_APPOINTMENTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const writeLocalAppointments = (appointments) => {
  try {
    localStorage.setItem(LOCAL_APPOINTMENTS_KEY, JSON.stringify(appointments));
  } catch {
    // Ignorar si localStorage no está disponible
  }
};

const timeToMinutes = (timeString) => {
  const [hours = '0', minutes = '0'] = String(timeString || '00:00').split(':');
  return Number(hours) * 60 + Number(minutes);
};

const hasSchedulingConflict = (candidate, existing) => {
  if (!candidate || !existing) return false;
  if (Number(candidate.barberoId) !== Number(existing.barberoId)) return false;
  if (String(candidate.fecha) !== String(existing.fecha)) return false;
  return Math.abs(timeToMinutes(candidate.hora) - timeToMinutes(existing.hora)) <= 40;
};

// ─── API pública ─────────────────────────────────────────────────────────────

export const getServices = async () =>
  fetchJson(`${API_BASE}/api/v1/servicios`, mockServices);

export const getBarbers = async () =>
  fetchJson(`${API_BASE}/api/v1/barberos`, mockBarbers);

export const getBranches = async () =>
  fetchJson(`${API_BASE}/sucursales`, mockBranches);

export const getPromotions = async () =>
  fetchJson(`${API_BASE}/promociones`, mockPromotions);

export const getClients = async () =>
  fetchJson(`${API_BASE}/clientes`, mockClientes);

// ─── Citas ───────────────────────────────────────────────────────────────────

export const getAppointments = async (clientId) => {
  const id = clientId || getClienteIdActual();

  const remoteAppointments = await fetchJson(
    `${API_BASE}/api/v1/citas/cliente/${id}`,
    [],
    { headers: { rol: 'CLIENTE', usuarioId: String(id) } }
  );

  const localAppointments = readLocalAppointments().filter(
    (a) => Number(a.clienteId) === Number(id)
  );

  const combined = [...(Array.isArray(remoteAppointments) ? remoteAppointments : []), ...localAppointments];
  const byId = new Map();
  const withoutId = [];

  combined.forEach((a) => {
    if (a.id == null) { withoutId.push(a); return; }
    byId.set(String(a.id), a);
  });

  return [...byId.values(), ...withoutId];
};

export const createAppointment = async (payload) => {
  const clienteId = getClienteIdActual();
  const appointment = {
    ...payload,
    id: Date.now(),
    clienteId,
    estado: 'PENDIENTE',
    servicioNombre: payload.servicioNombre || 'Servicio seleccionado',
    barberoNombre: payload.barberoNombre || 'Barbero seleccionado',
    sucursalNombre: payload.sucursalNombre || 'Sucursal seleccionada'
  };

  const existingAppointments = await getAppointments(clienteId);
  const hasConflict = existingAppointments.some((e) => hasSchedulingConflict(appointment, e));

  if (hasConflict) {
    return {
      error: 'Esta hora ya está ocupada para ese barbero. Elige otra hora con al menos 40 minutos de diferencia.'
    };
  }

  // Guardar localmente de respaldo
  writeLocalAppointments([appointment, ...existingAppointments]);

  try {
    const response = await fetch(`${API_BASE}/api/v1/citas`, {
      method: 'POST',
      headers: authHeaders({ rol: 'CLIENTE', usuarioId: String(clienteId) }),
      body: JSON.stringify({ ...appointment, clienteId })
    });

    if (!response.ok) throw new Error('No se pudo reservar la cita');
    return await response.json();
  } catch {
    return appointment;
  }
};

// ─── Admin ───────────────────────────────────────────────────────────────────

export const getAdminRecords = async () => ({
  servicios: await getServices(),
  barberos: await getBarbers(),
  sucursales: await getBranches(),
  citas: await fetchJson(`${API_BASE}/api/v1/citas`, []),
  promociones: await getPromotions(),
  inventario: await fetchJson(`${API_BASE}/inventario`, [
    { id: 1, producto: 'Gel para cabello', stock: 32, categoria: 'Producto de cuidado' },
    { id: 2, producto: 'Máquina de recorte', stock: 4, categoria: 'Equipo' }
  ]),
  pagos: await fetchJson(`${API_BASE}/api/v1/pagos`, [
    { id: 1, concepto: 'Corte clásico', monto: 18000, metodo: 'Tarjeta', estado: 'Pagado' },
    { id: 2, concepto: 'Combo corte + barba', monto: 26000, metodo: 'WebPay', estado: 'Pendiente' }
  ])
});
