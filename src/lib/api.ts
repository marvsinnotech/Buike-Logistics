import type {
  Appointment,
  AppointmentStatus,
  AuthUser,
  BlockedDate,
  BusinessHour,
  BusinessSettings,
  CustomerUser,
  Service,
} from '../types/database';

export interface PublicLogisticsResponse {
  configured: boolean;
  services: Service[];
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: BusinessSettings | null;
}

export interface AvailabilityResponse {
  bookings: Pick<
    Appointment,
    'appointment_date' | 'start_time' | 'end_time' | 'status'
  >[];
}

export interface AdminSessionResponse {
  configured: boolean;
  user: AuthUser | null;
  isAdmin: boolean;
  authError: string | null;
}

export interface AdminLoginResponse {
  user: AuthUser;
  accessToken: string;
  isAdmin: boolean;
  authError: string | null;
}

export interface AdminDashboardResponse {
  appointments: Appointment[];
  services: Service[];
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: BusinessSettings | null;
}

export interface CustomerSessionResponse {
  configured: boolean;
  user: CustomerUser | null;
  authError: string | null;
}

export interface CustomerLoginResponse {
  user: CustomerUser;
  accessToken: string;
}

export interface CustomerRegisterResponse {
  user: CustomerUser | null;
  accessToken: string | null;
  requiresEmailVerification: boolean;
  message: string | null;
}

export interface CustomerShipmentsResponse {
  shipments: Appointment[];
  services: Service[];
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string' && data.error.length > 0
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export const publicApi = {
  getLogistics: () => requestJson<PublicLogisticsResponse>('/api/public/logistics'),

  getAvailability: (date: string) =>
    requestJson<AvailabilityResponse>(
      `/api/public/availability?date=${encodeURIComponent(date)}`
    ),

  createBooking: (payload: {
    full_name: string;
    email: string;
    phone: string;
    service_id: string;
    appointment_date: string;
    start_time: string;
    end_time: string;
    notes: string | null;
  }) =>
    requestJson<{ ok: boolean }>('/api/public/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  getSession: (token: string | null) =>
    requestJson<AdminSessionResponse>('/api/admin/session', {}, token),

  login: (email: string, password: string) =>
    requestJson<AdminLoginResponse>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: (token: string | null) =>
    requestJson<{ ok: boolean }>(
      '/api/admin/logout',
      { method: 'POST' },
      token
    ),

  getDashboard: (token: string) =>
    requestJson<AdminDashboardResponse>('/api/admin/dashboard', {}, token),

  updateBookingStatus: (token: string, id: string, status: AppointmentStatus) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/bookings/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      token
    ),

  createService: (
    token: string,
    payload: {
      name: string;
      description: string | null;
      duration_minutes: number;
      price: number;
      is_active: boolean;
    }
  ) =>
    requestJson<{ ok: boolean }>(
      '/api/admin/services',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  updateService: (
    token: string,
    id: string,
    payload: Partial<{
      name: string;
      description: string | null;
      duration_minutes: number;
      price: number;
      is_active: boolean;
    }>
  ) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/services/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    ),

  saveBusinessHours: (
    token: string,
    hours: {
      id: string | null;
      weekday: number;
      is_open: boolean;
      start_time: string;
      end_time: string;
    }[]
  ) =>
    requestJson<{ ok: boolean }>(
      '/api/admin/hours',
      {
        method: 'PUT',
        body: JSON.stringify({ hours }),
      },
      token
    ),

  addBlockedDate: (
    token: string,
    payload: { blocked_date: string; reason: string | null }
  ) =>
    requestJson<{ ok: boolean }>(
      '/api/admin/blocked-dates',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  removeBlockedDate: (token: string, id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/blocked-dates/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
      token
    ),

  saveSettings: (
    token: string,
    payload: {
      id?: string;
      business_name: string;
      business_email: string;
      business_phone: string;
      business_address: string;
      slot_interval_minutes: number;
      booking_notice_hours: number;
    }
  ) =>
    requestJson<{ ok: boolean }>(
      '/api/admin/settings',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token
    ),
};

export const customerApi = {
  getSession: (token: string | null) =>
    requestJson<CustomerSessionResponse>('/api/customer/session', {}, token),

  login: (email: string, password: string) =>
    requestJson<CustomerLoginResponse>('/api/customer/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (fullName: string, email: string, password: string) =>
    requestJson<CustomerRegisterResponse>('/api/customer/register', {
      method: 'POST',
      body: JSON.stringify({ full_name: fullName, email, password }),
    }),

  logout: (token: string | null) =>
    requestJson<{ ok: boolean }>(
      '/api/customer/logout',
      { method: 'POST' },
      token
    ),

  getShipments: (token: string) =>
    requestJson<CustomerShipmentsResponse>('/api/customer/shipments', {}, token),
};
