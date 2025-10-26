export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { DRIVERS } = env;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,PUT,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const json = (data, status = 200) => new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    });

    // GET /api/drivers?route=... | ?phone=...
    if (url.pathname === '/api/drivers' && request.method === 'GET') {
      const route = url.searchParams.get('route');
      const phone = url.searchParams.get('phone');

      if (route) {
        const routeKey = `route:${route}`;
        const driverId = await DRIVERS.get(routeKey);
        if (!driverId) return json(null);
        const data = await DRIVERS.get(`driver:${driverId}`);
        return json(data ? JSON.parse(data) : null);
      }

      if (phone) {
        // naive scan; for small demo scale this is fine
        const list = await DRIVERS.list({ prefix: 'driver:' });
        const normalizedPhone = phone.replace(/\s+/g, '');
        for (const k of list.keys) {
          const val = await DRIVERS.get(k.name);
          const obj = JSON.parse(val);
          const driverPhone = (obj.phone || '').replace(/\s+/g, '');
          if (
            driverPhone === normalizedPhone ||
            driverPhone === `+91${normalizedPhone}` ||
            driverPhone.replace('+91', '') === normalizedPhone.replace('+91', '')
          ) {
            return json(obj);
          }
        }
        return json(null);
      }

      return json({ ok: true });
    }

    // /api/drivers/:id
    const m = url.pathname.match(/^\/api\/drivers\/([^\/]+)$/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      if (request.method === 'GET') {
        const data = await DRIVERS.get(`driver:${id}`);
        return json(data ? JSON.parse(data) : null);
      }
      if (request.method === 'PUT') {
        const body = await request.json();
        await DRIVERS.put(`driver:${id}`, JSON.stringify(body));
        if (body.route) {
          await DRIVERS.put(`route:${body.route}`, id);
        }
        return json({ ok: true });
      }
    }

    return json({ error: 'Not found' }, 404);
  }
};