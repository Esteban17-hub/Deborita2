import {
  getSupabaseAdmin,
  hashPin,
  verifyPin,
  signSessionToken,
  verifySessionToken,
  parseBody,
  resolveCommitteeForUser,
  sendJson
} from './_supabaseAdmin.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const supabase = getSupabaseAdmin();
    const body = req.method === 'POST' ? await parseBody(req) : {};
    const action = body.action || req.query?.action || (req.method === 'GET' ? 'options' : '');

    // 1. OPCIONES PÚBLICAS PARA PANTALLA DE LOGIN (solo sedes y nombres de comités; nunca PINs)
    if (action === 'options') {
      const [{ data: congregations, error: congErr }, { data: users, error: usrErr }] = await Promise.all([
        supabase.from('congregations').select('id, name, city').order('name', { ascending: true }),
        supabase.from('users').select('id, congregationId, name, role, committeeId')
      ]);

      if (congErr) throw congErr;
      if (usrErr) throw usrErr;

      // Garantizar usuario SuperAdmin Maestro si no existe todavía
      const hasSuperAdmin = (users || []).some((u) => u.role === 'SUPERADMIN');
      if (!hasSuperAdmin) {
        await supabase.from('users').upsert({
          id: 'u-superadmin-master',
          congregationId: 'global',
          name: 'SuperAdmin',
          role: 'SUPERADMIN',
          pin: hashPin('54321'),
          createdAt: Date.now()
        });
      }

      const committeeUsers = (users || [])
        .filter((u) => u.role === 'COMITE')
        .map(({ id, congregationId, name, committeeId }) => ({ id, congregationId, name, committeeId }));

      return sendJson(res, 200, {
        congregations: congregations || [],
        committeeUsers
      });
    }

    // 2. INICIAR SESIÓN VALIDANDO PIN EN EL SERVIDOR
    if (req.method === 'POST' && action === 'login') {
      const { loginMode, congregationId, role, selectedUserId, pin } = body;

      if (!pin || !String(pin).trim()) {
        return sendJson(res, 400, { error: 'Por favor ingrese su PIN numérico.' });
      }

      const [{ data: users, error: usrErr }, { data: congregations, error: congErr }, { data: committees }] = await Promise.all([
        supabase.from('users').select('*'),
        supabase.from('congregations').select('id, name, city'),
        supabase.from('committees').select('id, congregationId, name, treasurer')
      ]);

      if (usrErr) throw usrErr;
      if (congErr) throw congErr;

      const safeUsers = users || [];
      const safeCongregations = congregations || [];
      const safeCommittees = committees || [];

      if (loginMode === 'superadmin') {
        const superUser = safeUsers.find((u) => u.role === 'SUPERADMIN');
        if (!superUser) {
          return sendJson(res, 404, { error: 'El usuario SuperAdmin aún no se ha inicializado en la base de datos.' });
        }
        if (!verifyPin(pin, superUser.pin)) {
          return sendJson(res, 401, { error: 'PIN de SuperAdmin incorrecto.' });
        }
        if (superUser.pin && superUser.pin.length < 64) {
          await supabase.from('users').update({ pin: hashPin(pin) }).eq('id', superUser.id);
        }

        const sessionUser = {
          userId: superUser.id,
          username: superUser.name || 'SuperAdmin',
          role: 'SUPERADMIN',
          congregationId: safeCongregations[0]?.id || 'global',
          congregation: 'Panel General',
          committeeId: null
        };
        const token = signSessionToken(sessionUser);
        return sendJson(res, 200, { token, user: sessionUser });
      }

      // Acceso Congregacional Regular
      let user = null;
      if (role === 'COMITE') {
        const congComUsers = safeUsers.filter((u) => u.congregationId === congregationId && u.role === 'COMITE');
        user = congComUsers.find((u) => u.id === selectedUserId) || congComUsers[0];
        if (!user) {
          return sendJson(res, 404, { error: 'No hay un usuario de comité creado para esta congregación.' });
        }
      } else {
        user = safeUsers.find((u) => u.congregationId === congregationId && u.role === role);
      }

      if (!user) {
        return sendJson(res, 404, { error: 'No se encontró un usuario con este rol para la congregación seleccionada.' });
      }

      if (!verifyPin(pin, user.pin)) {
        return sendJson(res, 401, { error: 'PIN incorrecto. Intente nuevamente.' });
      }

      // Migrar PIN legado en texto plano a SHA-256 automáticamente
      if (user.pin && user.pin.length < 64) {
        await supabase.from('users').update({ pin: hashPin(pin) }).eq('id', user.id);
      }

      const commId = resolveCommitteeForUser(user, safeCommittees);
      const selectedCong = safeCongregations.find((c) => c.id === congregationId);

      const sessionUser = {
        userId: user.id,
        username: user.name,
        role: user.role,
        congregationId,
        congregation: selectedCong ? selectedCong.name : 'Mi Congregación',
        committeeId: commId
      };
      const token = signSessionToken(sessionUser);

      return sendJson(res, 200, { token, user: sessionUser });
    }

    // 3. VERIFICAR SESIÓN ACTIVA GUARDADA EN LOCALSTORAGE
    if (action === 'verify') {
      const session = verifySessionToken(req);
      if (!session) {
        return sendJson(res, 401, { valid: false, error: 'Sesión expirada o inválida.' });
      }

      const [{ data: dbUser }, { data: congregations }, { data: committees }] = await Promise.all([
        supabase.from('users').select('id, congregationId, name, role, committeeId').eq('id', session.userId).maybeSingle(),
        supabase.from('congregations').select('id, name, city'),
        supabase.from('committees').select('id, congregationId, name, treasurer')
      ]);

      if (!dbUser) {
        return sendJson(res, 401, { valid: false, error: 'Usuario no encontrado.' });
      }

      const resolvedCommId = resolveCommitteeForUser(dbUser, committees || []);
      const activeCong = (congregations || []).find((c) => c.id === session.congregationId);
      const verifiedUser = {
        userId: dbUser.id,
        username: dbUser.name,
        role: dbUser.role,
        congregationId: dbUser.role === 'SUPERADMIN'
          ? (session.congregationId || congregations?.[0]?.id || 'global')
          : dbUser.congregationId,
        congregation: dbUser.role === 'SUPERADMIN'
          ? (activeCong?.name || session.congregation || 'Panel General')
          : (activeCong?.name || session.congregation || 'Mi Congregación'),
        committeeId: resolvedCommId
      };

      return sendJson(res, 200, { valid: true, user: verifiedUser });
    }

    return sendJson(res, 400, { error: 'Acción de autenticación no válida.' });
  } catch (err) {
    console.error('Error en /api/auth:', err);
    return sendJson(res, err.statusCode || 500, {
      error: err.message || 'Error interno de autenticación.',
      code: err.code || 'AUTH_ERROR'
    });
  }
}
