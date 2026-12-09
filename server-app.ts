import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const VALID_BOOKING_STATUSES = new Set([
  'pending',
  'confirmed',
  'completed',
  'cancelled',
]);

export const isServerlessRuntime = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);

function isValidHttpUrl(value: string | undefined): value is string {
  if (!value || value.includes('PASTE_YOUR_SUPABASE_URL_HERE')) {
    return false;
  }
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidKey(value: string | undefined): value is string {
  return Boolean(
    value &&
      value.trim().length > 0 &&
      !value.includes('PASTE_YOUR_PUBLISHABLE_KEY_HERE')
  );
}

function getSupabaseEnv() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL
  )?.trim();
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY
  )?.trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY
  )?.trim();

  const configured = isValidHttpUrl(url) && isValidKey(anonKey);
  return {
    url: url ?? '',
    anonKey: anonKey ?? '',
    serviceKey: isValidKey(serviceKey) ? serviceKey : null,
    configured,
  };
}

function createPublicClient(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env.configured) return null;
  return createClient(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function createAvailabilityClient(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env.configured) return null;
  return createClient(env.url, env.serviceKey || env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function createUserClient(accessToken: string): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env.configured) return null;
  return createClient(env.url, env.anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

interface AdminRequest extends Request {
  adminUser?: { id: string; email: string | null };
  supabase?: SupabaseClient;
}

interface CustomerRequest extends Request {
  customerUser?: {
    id: string;
    email: string;
    fullName: string | null;
  };
  accessToken?: string;
}

async function requireCustomer(
  req: CustomerRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const publicClient = createPublicClient();
  if (!publicClient) {
    res.status(503).json({
      error: 'Customer tracking service is not configured on the server.',
    });
    return;
  }

  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to view your shipments.' });
    return;
  }

  try {
    const {
      data: { user },
      error: userError,
    } = await publicClient.auth.getUser(token);

    if (userError || !user || !user.email) {
      res.status(401).json({ error: 'Session is invalid or expired.' });
      return;
    }

    const fullName =
      typeof user.user_metadata?.full_name === 'string' &&
      user.user_metadata.full_name.trim().length > 0
        ? user.user_metadata.full_name.trim()
        : null;

    req.customerUser = {
      id: user.id,
      email: user.email.trim(),
      fullName,
    };
    req.accessToken = token;
    next();
  } catch {
    res.status(500).json({ error: 'Unable to verify customer session.' });
  }
}

async function requireAdmin(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const publicClient = createPublicClient();
  if (!publicClient) {
    res.status(503).json({
      error: 'Database service is not configured on the server.',
    });
    return;
  }

  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const {
      data: { user },
      error: userError,
    } = await publicClient.auth.getUser(token);

    if (userError || !user) {
      res.status(401).json({ error: 'Session is invalid or expired.' });
      return;
    }

    const userClient = createUserClient(token);
    if (!userClient) {
      res.status(503).json({ error: 'Database service is unavailable.' });
      return;
    }

    const { data: adminRow, error: adminError } = await userClient
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (adminError) {
      res.status(500).json({ error: 'Unable to verify admin privileges.' });
      return;
    }

    if (!adminRow?.user_id) {
      res.status(403).json({
        error: 'You are signed in, but you are not authorized as an admin.',
      });
      return;
    }

    req.adminUser = { id: user.id, email: user.email ?? null };
    req.supabase = userClient;
    next();
  } catch {
    res.status(500).json({ error: 'Unable to verify session.' });
  }
}

interface RealtimeBroadcastPayload {
  scope: 'public' | 'customer' | 'admin';
  table: string;
  appointmentDate?: string | null;
  timestamp: number;
}

const publicSseClients = new Set<Response>();
const adminSseClients = new Set<Response>();
const customerSseClients = new Map<Response, string>();

function removeSseClient(res: Response): void {
  publicSseClients.delete(res);
  adminSseClients.delete(res);
  customerSseClients.delete(res);
}

function initSseResponse(res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
}

function writeSseEvent(
  res: Response,
  eventName: string,
  payload:
    | RealtimeBroadcastPayload
    | { connected: boolean; mode: 'stream' | 'serverless'; timestamp: number }
): void {
  try {
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    removeSseClient(res);
  }
}

function writeSseHeartbeat(res: Response): void {
  try {
    res.write(': heartbeat\n\n');
  } catch {
    removeSseClient(res);
  }
}

function broadcastCatalogChange(
  table: 'services' | 'business_hours' | 'blocked_dates' | 'business_settings'
): void {
  const timestamp = Date.now();
  for (const client of publicSseClients) {
    writeSseEvent(client, 'sync', { scope: 'public', table, timestamp });
  }
  for (const client of adminSseClients) {
    writeSseEvent(client, 'sync', { scope: 'admin', table, timestamp });
  }
  if (table === 'services') {
    for (const [client] of customerSseClients) {
      writeSseEvent(client, 'sync', { scope: 'customer', table, timestamp });
    }
  }
}

function broadcastAppointmentChange(details: {
  email?: string | null;
  appointmentDate?: string | null;
}): void {
  const timestamp = Date.now();
  const appointmentDate =
    typeof details.appointmentDate === 'string' && details.appointmentDate.trim()
      ? details.appointmentDate.trim()
      : null;
  const normalizedEmail =
    typeof details.email === 'string' ? details.email.trim().toLowerCase() : '';

  for (const client of publicSseClients) {
    writeSseEvent(client, 'sync', {
      scope: 'public',
      table: 'availability',
      appointmentDate,
      timestamp,
    });
  }

  for (const client of adminSseClients) {
    writeSseEvent(client, 'sync', {
      scope: 'admin',
      table: 'appointments',
      appointmentDate,
      timestamp,
    });
  }

  if (normalizedEmail) {
    for (const [client, clientEmail] of customerSseClients) {
      if (clientEmail === normalizedEmail) {
        writeSseEvent(client, 'sync', {
          scope: 'customer',
          table: 'shipments',
          appointmentDate,
          timestamp,
        });
      }
    }
  }
}

const realtimeState: {
  status: string;
  lastError: string | null;
  lastConnectedAt: number | null;
} = {
  status: isServerlessRuntime ? 'serverless-polling' : 'initializing',
  lastError: null,
  lastConnectedAt: null,
};

export function startSupabaseRealtimeBridge(): void {
  if (isServerlessRuntime) {
    realtimeState.status = 'serverless-polling';
    return;
  }

  const env = getSupabaseEnv();
  if (!env.configured) {
    realtimeState.status = 'unconfigured';
    realtimeState.lastError = 'Supabase environment variables are not configured.';
    return;
  }

  let activeClient: SupabaseClient | null = null;
  let retryAttempt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const connect = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    if (activeClient) {
      activeClient.removeAllChannels().catch(() => {});
      activeClient = null;
    }

    realtimeState.status = 'connecting';

    const client = createClient(env.url, env.serviceKey || env.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 10 } },
    });
    activeClient = client;

    const channel = client
      .channel('buike-logistics-db-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'services' },
        () => broadcastCatalogChange('services')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'business_hours' },
        () => broadcastCatalogChange('business_hours')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blocked_dates' },
        () => broadcastCatalogChange('blocked_dates')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'business_settings' },
        () => broadcastCatalogChange('business_settings')
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'appointments' },
        (payload) => {
          const newRow = (payload.new ?? {}) as Record<string, unknown>;
          const oldRow = (payload.old ?? {}) as Record<string, unknown>;
          const appointmentDate =
            typeof newRow.appointment_date === 'string'
              ? newRow.appointment_date
              : typeof oldRow.appointment_date === 'string'
                ? oldRow.appointment_date
                : null;
          const email =
            typeof newRow.email === 'string'
              ? newRow.email
              : typeof oldRow.email === 'string'
                ? oldRow.email
                : null;

          broadcastAppointmentChange({ email, appointmentDate });
        }
      );

    channel.subscribe((status, err) => {
      if (status === 'SUBSCRIBED') {
        retryAttempt = 0;
        realtimeState.status = 'SUBSCRIBED';
        realtimeState.lastError = null;
        realtimeState.lastConnectedAt = Date.now();
        console.log('Supabase Realtime connected (buike-logistics-db-sync)');
      } else if (
        status === 'CHANNEL_ERROR' ||
        status === 'TIMED_OUT' ||
        status === 'CLOSED'
      ) {
        if (activeClient !== client) return;
        realtimeState.status = status;
        realtimeState.lastError = err?.message || `Realtime status: ${status}`;
        console.error('Supabase Realtime status:', status, err?.message || '');
        const delayMs = Math.min(30000, 3000 * Math.pow(2, retryAttempt));
        retryAttempt += 1;
        reconnectTimer = setTimeout(connect, delayMs);
      } else {
        realtimeState.status = status;
      }
    });
  };

  connect();
}

export function startSseHeartbeat(): void {
  const heartbeatInterval = setInterval(() => {
    for (const client of publicSseClients) {
      writeSseHeartbeat(client);
    }
    for (const client of adminSseClients) {
      writeSseHeartbeat(client);
    }
    for (const [client] of customerSseClients) {
      writeSseHeartbeat(client);
    }
  }, 25000);
  heartbeatInterval.unref?.();
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Public Logistics Configuration
  app.get('/api/public/logistics', async (_req: Request, res: Response) => {
    const client = createAvailabilityClient();
    if (!client) {
      res.json({
        configured: false,
        services: [],
        businessHours: [],
        blockedDates: [],
        settings: null,
      });
      return;
    }

    try {
      const [servicesRes, hoursRes, blockedRes, settingsRes] = await Promise.all([
        client
          .from('services')
          .select('id, name, description, duration_minutes, price, is_active, created_at')
          .eq('is_active', true)
          .order('created_at', { ascending: true }),
        client
          .from('business_hours')
          .select('id, weekday, is_open, start_time, end_time')
          .order('weekday', { ascending: true }),
        client
          .from('blocked_dates')
          .select('id, blocked_date, reason, created_at')
          .order('blocked_date', { ascending: true }),
        client
          .from('business_settings')
          .select(
            'id, business_name, business_email, business_phone, business_address, slot_interval_minutes, booking_notice_hours, created_at'
          )
          .limit(1)
          .maybeSingle(),
      ]);

      if (servicesRes.error) throw new Error(servicesRes.error.message);
      if (hoursRes.error) throw new Error(hoursRes.error.message);
      if (blockedRes.error) throw new Error(blockedRes.error.message);
      if (settingsRes.error) throw new Error(settingsRes.error.message);

      res.json({
        configured: true,
        services: servicesRes.data ?? [],
        businessHours: hoursRes.data ?? [],
        blockedDates: blockedRes.data ?? [],
        settings: settingsRes.data ?? null,
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load logistics configuration.',
      });
    }
  });

  // Public Slot Availability (non-PII time windows only)
  app.get('/api/public/availability', async (req: Request, res: Response) => {
    const dateParam = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      res.status(400).json({ error: 'Valid date query parameter (YYYY-MM-DD) is required.' });
      return;
    }

    const client = createAvailabilityClient();
    if (!client) {
      res.json({ bookings: [] });
      return;
    }

    try {
      const { data, error } = await client
        .from('appointments')
        .select('appointment_date, start_time, end_time, status')
        .eq('appointment_date', dateParam);

      if (error) {
        console.error('Availability query error:', error.message);
        res.json({ bookings: [] });
        return;
      }

      res.json({ bookings: data ?? [] });
    } catch {
      res.json({ bookings: [] });
    }
  });

  // Public Booking Creation
  app.post('/api/public/bookings', async (req: Request, res: Response) => {
    const client = createAvailabilityClient();
    if (!client) {
      res.status(503).json({
        error: 'Booking service is not configured on the server yet.',
      });
      return;
    }

    const body = req.body ?? {};
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const serviceId = typeof body.service_id === 'string' ? body.service_id.trim() : '';
    const appointmentDate =
      typeof body.appointment_date === 'string' ? body.appointment_date.trim() : '';
    const startTime = typeof body.start_time === 'string' ? body.start_time.trim() : '';
    const endTime = typeof body.end_time === 'string' ? body.end_time.trim() : '';
    const notes =
      typeof body.notes === 'string' && body.notes.trim().length > 0
        ? body.notes.trim().slice(0, 2000)
        : null;

    if (fullName.length < 2 || fullName.length > 150) {
      res.status(400).json({ error: 'Please provide a valid full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 7 || phone.length > 40) {
      res.status(400).json({ error: 'Please provide a valid phone number.' });
      return;
    }
    if (!serviceId) {
      res.status(400).json({ error: 'Please select a delivery service.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      res.status(400).json({ error: 'Please provide a valid collection date.' });
      return;
    }
    if (!/^\d{2}:\d{2}(:\d{2})?$/.test(startTime) || !/^\d{2}:\d{2}(:\d{2})?$/.test(endTime)) {
      res.status(400).json({ error: 'Please select a valid collection time window.' });
      return;
    }

    try {
      const { data: activeService, error: serviceError } = await client
        .from('services')
        .select('id, is_active')
        .eq('id', serviceId)
        .maybeSingle();

      if (serviceError) {
        res.status(400).json({ error: serviceError.message });
        return;
      }

      if (!activeService || !activeService.is_active) {
        res.status(400).json({ error: 'Selected delivery service is not currently available.' });
        return;
      }

      const { error } = await client.from('appointments').insert([
        {
          full_name: fullName,
          email: email.toLowerCase(),
          phone,
          service_id: serviceId,
          appointment_date: appointmentDate,
          start_time: startTime,
          end_time: endTime,
          status: 'pending',
          notes,
        },
      ]);

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      broadcastAppointmentChange({
        email: email.toLowerCase(),
        appointmentDate,
      });

      res.status(201).json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to submit delivery booking.',
      });
    }
  });

  // Admin Session Check
  app.get('/api/admin/session', async (req: Request, res: Response) => {
    const env = getSupabaseEnv();
    if (!env.configured) {
      res.json({
        configured: false,
        user: null,
        isAdmin: false,
        authError: null,
      });
      return;
    }

    const token = extractBearerToken(req);
    if (!token) {
      res.json({
        configured: true,
        user: null,
        isAdmin: false,
        authError: null,
      });
      return;
    }

    const publicClient = createPublicClient();
    const userClient = createUserClient(token);
    if (!publicClient || !userClient) {
      res.status(503).json({ error: 'Authentication service unavailable.' });
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await publicClient.auth.getUser(token);

      if (userError || !user) {
        res.json({
          configured: true,
          user: null,
          isAdmin: false,
          authError: null,
        });
        return;
      }

      const { data: adminRow, error: adminError } = await userClient
        .from('admin_users')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      res.json({
        configured: true,
        user: { id: user.id, email: user.email ?? null },
        isAdmin: Boolean(adminRow?.user_id),
        authError: adminError ? adminError.message : null,
      });
    } catch (err) {
      res.status(500).json({
        configured: true,
        user: null,
        isAdmin: false,
        authError: err instanceof Error ? err.message : 'Unable to check session.',
      });
    }
  });

  // Admin Login
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const publicClient = createPublicClient();
    if (!publicClient) {
      res.status(503).json({
        error: 'Server database configuration is missing. Configure SUPABASE_URL and SUPABASE_ANON_KEY on the server.',
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    try {
      const { data, error } = await publicClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user || !data.session) {
        res.status(401).json({
          error: error?.message || 'Invalid login credentials.',
        });
        return;
      }

      const userClient = createUserClient(data.session.access_token);
      let isAdmin = false;
      let authError: string | null = null;

      if (userClient) {
        const { data: adminRow, error: adminQueryError } = await userClient
          .from('admin_users')
          .select('user_id')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (adminQueryError) {
          authError = adminQueryError.message;
        } else {
          isAdmin = Boolean(adminRow?.user_id);
        }
      }

      res.json({
        user: { id: data.user.id, email: data.user.email ?? null },
        accessToken: data.session.access_token,
        isAdmin,
        authError,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to sign in right now.',
      });
    }
  });

  // Admin Logout
  app.post('/api/admin/logout', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const userClient = createUserClient(token);
      if (userClient) {
        try {
          await userClient.auth.signOut();
        } catch {
          // Client clears memory session regardless
        }
      }
    }
    res.json({ ok: true });
  });

  // Protected Admin Dashboard Data
  app.get(
    '/api/admin/dashboard',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const client = req.supabase!;
      try {
        const [apptRes, servRes, hoursRes, blockedRes, settingsRes] =
          await Promise.all([
            client
              .from('appointments')
              .select(
                'id, full_name, email, phone, service_id, appointment_date, start_time, end_time, status, notes, created_at'
              )
              .order('appointment_date', { ascending: false }),
            client
              .from('services')
              .select(
                'id, name, description, duration_minutes, price, is_active, created_at'
              )
              .order('created_at', { ascending: true }),
            client
              .from('business_hours')
              .select('id, weekday, is_open, start_time, end_time')
              .order('weekday', { ascending: true }),
            client
              .from('blocked_dates')
              .select('id, blocked_date, reason, created_at')
              .order('blocked_date', { ascending: true }),
            client
              .from('business_settings')
              .select(
                'id, business_name, business_email, business_phone, business_address, slot_interval_minutes, booking_notice_hours, created_at'
              )
              .limit(1)
              .maybeSingle(),
          ]);

        if (apptRes.error) throw new Error(apptRes.error.message);
        if (servRes.error) throw new Error(servRes.error.message);
        if (hoursRes.error) throw new Error(hoursRes.error.message);
        if (blockedRes.error) throw new Error(blockedRes.error.message);
        if (settingsRes.error) throw new Error(settingsRes.error.message);

        res.json({
          appointments: apptRes.data ?? [],
          services: servRes.data ?? [],
          businessHours: hoursRes.data ?? [],
          blockedDates: blockedRes.data ?? [],
          settings: settingsRes.data ?? null,
        });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Failed to load dashboard data.',
        });
      }
    }
  );

  // Update Booking Status
  app.patch(
    '/api/admin/bookings/:id',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const bookingId = req.params.id?.trim();
      const status =
        typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';

      if (!bookingId || !VALID_BOOKING_STATUSES.has(status)) {
        res.status(400).json({ error: 'Valid booking id and status are required.' });
        return;
      }

      try {
        const { data: updatedRow, error } = await req.supabase!
          .from('appointments')
          .update({ status })
          .eq('id', bookingId)
          .select('email, appointment_date')
          .maybeSingle();

        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }

        broadcastAppointmentChange({
          email:
            typeof updatedRow?.email === 'string' ? updatedRow.email : null,
          appointmentDate:
            typeof updatedRow?.appointment_date === 'string'
              ? updatedRow.appointment_date
              : null,
        });

        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Unable to update booking status.',
        });
      }
    }
  );

  // Create Delivery Service
  app.post(
    '/api/admin/services',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const description =
        typeof req.body?.description === 'string' && req.body.description.trim()
          ? req.body.description.trim()
          : null;
      const duration = Number(req.body?.duration_minutes);
      const price = Number(req.body?.price);
      const isActive = Boolean(req.body?.is_active);

      if (!name) {
        res.status(400).json({ error: 'Service name is required.' });
        return;
      }
      if (!Number.isFinite(duration) || duration < 15) {
        res.status(400).json({ error: 'Duration must be at least 15 minutes.' });
        return;
      }
      if (!Number.isFinite(price) || price < 0) {
        res.status(400).json({ error: 'Price must be zero or greater.' });
        return;
      }

      try {
        const { error } = await req.supabase!.from('services').insert([
          {
            name,
            description,
            duration_minutes: Math.round(duration),
            price,
            is_active: isActive,
          },
        ]);

        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        broadcastCatalogChange('services');
        res.status(201).json({ ok: true });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Unable to create delivery service.',
        });
      }
    }
  );

  // Update Delivery Service (edit fields or toggle active)
  app.patch(
    '/api/admin/services/:id',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const serviceId = req.params.id?.trim();
      if (!serviceId) {
        res.status(400).json({ error: 'Service id is required.' });
        return;
      }

      const payload: Record<string, unknown> = {};
      if (req.body?.name !== undefined) {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        if (!name) {
          res.status(400).json({ error: 'Service name cannot be empty.' });
          return;
        }
        payload.name = name;
      }
      if (req.body?.description !== undefined) {
        payload.description =
          typeof req.body.description === 'string' && req.body.description.trim()
            ? req.body.description.trim()
            : null;
      }
      if (req.body?.duration_minutes !== undefined) {
        const duration = Number(req.body.duration_minutes);
        if (!Number.isFinite(duration) || duration < 15) {
          res.status(400).json({ error: 'Duration must be at least 15 minutes.' });
          return;
        }
        payload.duration_minutes = Math.round(duration);
      }
      if (req.body?.price !== undefined) {
        const price = Number(req.body.price);
        if (!Number.isFinite(price) || price < 0) {
          res.status(400).json({ error: 'Price must be zero or greater.' });
          return;
        }
        payload.price = price;
      }
      if (req.body?.is_active !== undefined) {
        payload.is_active = Boolean(req.body.is_active);
      }

      if (Object.keys(payload).length === 0) {
        res.status(400).json({ error: 'No valid update fields provided.' });
        return;
      }

      try {
        const { error } = await req.supabase!
          .from('services')
          .update(payload)
          .eq('id', serviceId);

        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        broadcastCatalogChange('services');
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Unable to update delivery service.',
        });
      }
    }
  );

  // Save Weekly Business Hours
  app.put(
    '/api/admin/hours',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const rows = Array.isArray(req.body?.hours) ? req.body.hours : null;
      if (!rows || rows.length === 0) {
        res.status(400).json({ error: 'Hours payload must be a non-empty array.' });
        return;
      }

      for (const row of rows) {
        const weekday = Number(row?.weekday);
        const isOpen = Boolean(row?.is_open);
        const start = typeof row?.start_time === 'string' ? row.start_time.trim() : '';
        const end = typeof row?.end_time === 'string' ? row.end_time.trim() : '';

        if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
          res.status(400).json({ error: 'Invalid weekday value.' });
          return;
        }
        if (
          !/^\d{2}:\d{2}(:\d{2})?$/.test(start) ||
          !/^\d{2}:\d{2}(:\d{2})?$/.test(end)
        ) {
          res.status(400).json({ error: 'Invalid start or end time format.' });
          return;
        }
        if (isOpen && end <= start) {
          res.status(400).json({
            error: 'Closing time must be after opening time for open days.',
          });
          return;
        }
      }

      try {
        for (const row of rows) {
          const startNorm =
            row.start_time.trim().length === 5
              ? `${row.start_time.trim()}:00`
              : row.start_time.trim();
          const endNorm =
            row.end_time.trim().length === 5
              ? `${row.end_time.trim()}:00`
              : row.end_time.trim();

          const payload = {
            weekday: Number(row.weekday),
            is_open: Boolean(row.is_open),
            start_time: startNorm,
            end_time: endNorm,
          };

          if (typeof row.id === 'string' && row.id.trim().length > 0) {
            const { error } = await req.supabase!
              .from('business_hours')
              .update(payload)
              .eq('id', row.id.trim());
            if (error) throw new Error(error.message);
          } else {
            const { error } = await req.supabase!
              .from('business_hours')
              .insert([payload]);
            if (error) throw new Error(error.message);
          }
        }

        broadcastCatalogChange('business_hours');
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Failed to save business hours.',
        });
      }
    }
  );

  // Add Blocked Date
  app.post(
    '/api/admin/blocked-dates',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const blockedDate =
        typeof req.body?.blocked_date === 'string' ? req.body.blocked_date.trim() : '';
      const reason =
        typeof req.body?.reason === 'string' && req.body.reason.trim()
          ? req.body.reason.trim().slice(0, 300)
          : null;

      if (!/^\d{4}-\d{2}-\d{2}$/.test(blockedDate)) {
        res.status(400).json({ error: 'Valid blocked_date (YYYY-MM-DD) is required.' });
        return;
      }

      try {
        const { error } = await req.supabase!.from('blocked_dates').insert([
          {
            blocked_date: blockedDate,
            reason,
          },
        ]);

        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        broadcastCatalogChange('blocked_dates');
        res.status(201).json({ ok: true });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Unable to add blocked date.',
        });
      }
    }
  );

  // Delete Blocked Date
  app.delete(
    '/api/admin/blocked-dates/:id',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const id = req.params.id?.trim();
      if (!id) {
        res.status(400).json({ error: 'Blocked date id is required.' });
        return;
      }

      try {
        const { error } = await req.supabase!
          .from('blocked_dates')
          .delete()
          .eq('id', id);

        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        broadcastCatalogChange('blocked_dates');
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Unable to remove blocked date.',
        });
      }
    }
  );

  // Save Business Settings
  app.put(
    '/api/admin/settings',
    requireAdmin,
    async (req: AdminRequest, res: Response) => {
      const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
      const businessName =
        typeof req.body?.business_name === 'string'
          ? req.body.business_name.trim()
          : '';
      const businessEmail =
        typeof req.body?.business_email === 'string'
          ? req.body.business_email.trim()
          : '';
      const businessPhone =
        typeof req.body?.business_phone === 'string'
          ? req.body.business_phone.trim()
          : '';
      const businessAddress =
        typeof req.body?.business_address === 'string'
          ? req.body.business_address.trim()
          : '';
      const slotInterval = Number(req.body?.slot_interval_minutes);
      const noticeHours = Number(req.body?.booking_notice_hours);

      if (!businessName) {
        res.status(400).json({ error: 'Company Name is required.' });
        return;
      }
      if (!Number.isFinite(slotInterval) || slotInterval < 15) {
        res.status(400).json({
          error: 'Booking Slot Interval must be at least 15 minutes.',
        });
        return;
      }
      if (!Number.isFinite(noticeHours) || noticeHours < 0) {
        res.status(400).json({
          error: 'Booking Notice hours cannot be negative.',
        });
        return;
      }

      const payload = {
        business_name: businessName,
        business_email: businessEmail,
        business_phone: businessPhone,
        business_address: businessAddress,
        slot_interval_minutes: Math.round(slotInterval),
        booking_notice_hours: Math.round(noticeHours),
      };

      try {
        if (id) {
          const { error } = await req.supabase!
            .from('business_settings')
            .update(payload)
            .eq('id', id);
          if (error) throw new Error(error.message);
        } else {
          const { error } = await req.supabase!
            .from('business_settings')
            .insert([payload]);
          if (error) throw new Error(error.message);
        }

        broadcastCatalogChange('business_settings');
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error ? err.message : 'Unable to save business settings.',
        });
      }
    }
  );

  // Customer Session Check
  app.get('/api/customer/session', async (req: Request, res: Response) => {
    const env = getSupabaseEnv();
    if (!env.configured) {
      res.json({
        configured: false,
        user: null,
        authError: null,
      });
      return;
    }

    const token = extractBearerToken(req);
    if (!token) {
      res.json({
        configured: true,
        user: null,
        authError: null,
      });
      return;
    }

    const publicClient = createPublicClient();
    if (!publicClient) {
      res.status(503).json({ error: 'Authentication service unavailable.' });
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await publicClient.auth.getUser(token);

      if (userError || !user || !user.email) {
        res.json({
          configured: true,
          user: null,
          authError: null,
        });
        return;
      }

      const fullName =
        typeof user.user_metadata?.full_name === 'string' &&
        user.user_metadata.full_name.trim().length > 0
          ? user.user_metadata.full_name.trim()
          : null;

      res.json({
        configured: true,
        user: {
          id: user.id,
          email: user.email,
          fullName,
        },
        authError: null,
      });
    } catch (err) {
      res.status(500).json({
        configured: true,
        user: null,
        authError: err instanceof Error ? err.message : 'Unable to check session.',
      });
    }
  });

  // Customer Sign In
  app.post('/api/customer/login', async (req: Request, res: Response) => {
    const publicClient = createPublicClient();
    if (!publicClient) {
      res.status(503).json({
        error: 'Server database configuration is missing. Configure SUPABASE_URL and SUPABASE_ANON_KEY on the server.',
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    try {
      const { data, error } = await publicClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user || !data.session || !data.user.email) {
        res.status(401).json({
          error: error?.message || 'Invalid email or password.',
        });
        return;
      }

      const fullName =
        typeof data.user.user_metadata?.full_name === 'string' &&
        data.user.user_metadata.full_name.trim().length > 0
          ? data.user.user_metadata.full_name.trim()
          : null;

      res.json({
        user: {
          id: data.user.id,
          email: data.user.email,
          fullName,
        },
        accessToken: data.session.access_token,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to sign in right now.',
      });
    }
  });

  // Customer Registration
  app.post('/api/customer/register', async (req: Request, res: Response) => {
    const publicClient = createPublicClient();
    if (!publicClient) {
      res.status(503).json({
        error: 'Server database configuration is missing. Configure SUPABASE_URL and SUPABASE_ANON_KEY on the server.',
      });
      return;
    }

    const fullName =
      typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2 || fullName.length > 120) {
      res.status(400).json({ error: 'Please enter your full name (2-120 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 8 and 128 characters.',
      });
      return;
    }

    try {
      const { data, error } = await publicClient.auth.signUp({
        email: email.toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      if (data.session && data.user && data.user.email) {
        res.status(201).json({
          user: {
            id: data.user.id,
            email: data.user.email,
            fullName,
          },
          accessToken: data.session.access_token,
          requiresEmailVerification: false,
          message: 'Account created and signed in.',
        });
        return;
      }

      res.status(201).json({
        user: null,
        accessToken: null,
        requiresEmailVerification: true,
        message:
          'Account created. Please verify your email inbox, then sign in to track your shipments.',
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to create customer account right now.',
      });
    }
  });

  // Customer Logout
  app.post('/api/customer/logout', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const userClient = createUserClient(token);
      if (userClient) {
        try {
          await userClient.auth.signOut();
        } catch {
          // Client clears memory session regardless
        }
      }
    }
    res.json({ ok: true });
  });

  // Customer Tracked Products / Shipments (Strictly scoped to authenticated user's verified email)
  app.get(
    '/api/customer/shipments',
    requireCustomer,
    async (req: CustomerRequest, res: Response) => {
      const env = getSupabaseEnv();
      const verifiedEmail = req.customerUser!.email.trim();
      const normalizedEmail = verifiedEmail.toLowerCase();

      const dataClient = env.serviceKey
        ? createAvailabilityClient()
        : createUserClient(req.accessToken!);

      if (!dataClient) {
        res.status(503).json({ error: 'Database service is unavailable.' });
        return;
      }

      try {
        const emailVariants = Array.from(new Set([verifiedEmail, normalizedEmail]));
        const [apptRes, servRes] = await Promise.all([
          dataClient
            .from('appointments')
            .select(
              'id, full_name, email, phone, service_id, appointment_date, start_time, end_time, status, notes, created_at'
            )
            .in('email', emailVariants)
            .order('appointment_date', { ascending: false })
            .order('start_time', { ascending: false }),
          dataClient
            .from('services')
            .select('id, name, description, duration_minutes, price, is_active, created_at')
            .order('created_at', { ascending: true }),
        ]);

        if (apptRes.error) {
          throw new Error(apptRes.error.message);
        }

        // Belt-and-suspenders ownership filter in server memory
        const ownedShipments = (apptRes.data ?? []).filter(
          (item) =>
            typeof item.email === 'string' &&
            item.email.trim().toLowerCase() === normalizedEmail
        );

        res.json({
          shipments: ownedShipments,
          services: servRes.data ?? [],
        });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Unable to load your tracked shipments right now.',
        });
      }
    }
  );

  // Public Real-Time Stream (non-PII catalog & slot availability updates)
  app.get('/api/realtime/public', (req: Request, res: Response) => {
    initSseResponse(res);
    if (isServerlessRuntime) {
      writeSseEvent(res, 'connected', {
        connected: true,
        mode: 'serverless',
        timestamp: Date.now(),
      });
      res.end();
      return;
    }

    publicSseClients.add(res);
    writeSseEvent(res, 'connected', {
      connected: true,
      mode: 'stream',
      timestamp: Date.now(),
    });

    req.on('close', () => {
      removeSseClient(res);
    });
  });

  // Authenticated Customer Real-Time Stream (scoped strictly to verified email)
  app.get(
    '/api/realtime/customer',
    requireCustomer,
    (req: CustomerRequest, res: Response) => {
      initSseResponse(res);
      if (isServerlessRuntime) {
        writeSseEvent(res, 'connected', {
          connected: true,
          mode: 'serverless',
          timestamp: Date.now(),
        });
        res.end();
        return;
      }

      customerSseClients.set(res, req.customerUser!.email.trim().toLowerCase());
      writeSseEvent(res, 'connected', {
        connected: true,
        mode: 'stream',
        timestamp: Date.now(),
      });

      req.on('close', () => {
        removeSseClient(res);
      });
    }
  );

  // Authenticated Admin Real-Time Stream
  app.get('/api/realtime/admin', requireAdmin, (req: AdminRequest, res: Response) => {
    initSseResponse(res);
    if (isServerlessRuntime) {
      writeSseEvent(res, 'connected', {
        connected: true,
        mode: 'serverless',
        timestamp: Date.now(),
      });
      res.end();
      return;
    }

    adminSseClients.add(res);
    writeSseEvent(res, 'connected', {
      connected: true,
      mode: 'stream',
      timestamp: Date.now(),
    });

    req.on('close', () => {
      removeSseClient(res);
    });
  });

  // Safe server-side health & Supabase connectivity check (no secrets or PII)
  app.get('/api/health', async (_req: Request, res: Response) => {
    const env = getSupabaseEnv();
    const client = createAvailabilityClient();

    const decodeJwtRole = (token: string | null): string | null => {
      if (!token) return null;
      if (token.startsWith('sb_secret_')) return 'sb_secret';
      if (token.startsWith('sb_publishable_')) return 'sb_publishable';
      const parts = token.split('.');
      if (parts.length !== 3) return 'unknown_format';
      try {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        return typeof payload?.role === 'string' ? payload.role : 'unknown_claim';
      } catch {
        return 'unreadable';
      }
    };

    const anonRole = decodeJwtRole(env.anonKey || null);
    const serviceRole = decodeJwtRole(env.serviceKey);

    if (!env.configured || !client) {
      res.json({
        ok: false,
        configured: env.configured,
        hasServiceRole: Boolean(env.serviceKey),
        keyRoles: { anonRole, serviceRole },
        realtime: realtimeState,
        tables: {},
      });
      return;
    }

    const tableNames = [
      'services',
      'business_hours',
      'blocked_dates',
      'business_settings',
      'appointments',
      'admin_users',
    ] as const;

    const checks = await Promise.all(
      tableNames.map(async (table) => {
        const { status, count, error } = await client
          .from(table)
          .select('*', { count: 'exact' })
          .limit(0);
        return [
          table,
          {
            ok: !error,
            status,
            count: error ? null : (count ?? 0),
            code: error?.code ?? null,
            error: error?.message ?? null,
            hint: error?.hint ?? null,
          },
        ] as const;
      })
    );

    const tables = Object.fromEntries(checks);
    const allTablesOk = checks.every(([, status]) => status.ok);

    res.json({
      ok: allTablesOk,
      configured: true,
      hasServiceRole: Boolean(env.serviceKey),
      keyRoles: { anonRole, serviceRole },
      realtime: realtimeState,
      tables,
    });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}
