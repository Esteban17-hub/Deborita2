import {
  getSupabaseAdmin,
  hashPin,
  verifyPin,
  verifySessionToken,
  sanitizeUser,
  parseBody,
  resolveCommitteeForUser,
  sendJson
} from './_supabaseAdmin.js';

/**
 * Recalcula el totalRaised de un proyecto después de insertar/editar/eliminar votos.
 */
async function recalculateProjectTotal(supabase, projectId) {
  if (!projectId) return;
  const { data: votes } = await supabase.from('votes').select('amount').eq('projectId', projectId);
  const newTotal = (votes || []).reduce((acc, v) => acc + (Number(v.amount) || 0), 0);
  await supabase.from('projects').update({ totalRaised: newTotal }).eq('id', projectId);
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const session = verifySessionToken(req);
    if (!session) {
      return sendJson(res, 401, { error: 'Sesión no autorizada o expirada. Inicie sesión nuevamente.' });
    }

    const supabase = getSupabaseAdmin();
    const body = req.method === 'POST' ? await parseBody(req) : {};
    const action = body.action || req.query?.action;
    const payload = body.payload || {};

    const isSuperAdmin = session.role === 'SUPERADMIN';
    const isAdmin = session.role === 'ADMIN' || isSuperAdmin;
    const isManager = isAdmin || session.role === 'TESORERO';
    const isCommitteeRole = session.role === 'COMITE';
    const isReadOnly = session.role === 'VISITA';

    // Congregación autorizada para esta petición
    const targetCongId = isSuperAdmin
      ? (payload.congregationId || body.congregationId || session.congregationId)
      : session.congregationId;

    // 1. CARGAR DATOS PERMITIDOS PARA EL USUARIO AUTENTICADO
    if (action === 'loadAll') {
      if (isSuperAdmin) {
        const [
          { data: users },
          { data: congregations },
          { data: committees },
          { data: movements },
          { data: tithes },
          { data: offerings },
          { data: projects },
          { data: votes }
        ] = await Promise.all([
          supabase.from('users').select('*'),
          supabase.from('congregations').select('*'),
          supabase.from('committees').select('*'),
          supabase.from('movements').select('*'),
          supabase.from('tithes').select('*'),
          supabase.from('offerings').select('*'),
          supabase.from('projects').select('*'),
          supabase.from('votes').select('*')
        ]);

        return sendJson(res, 200, {
          users: (users || []).map(sanitizeUser),
          congregations: congregations || [],
          committees: committees || [],
          movements: movements || [],
          tithes: tithes || [],
          offerings: offerings || [],
          projects: projects || [],
          votes: votes || []
        });
      }

      // Usuarios de sede local: solo datos de su congregación (y según su rol)
      const [
        { data: users },
        { data: congregations },
        { data: committees },
        { data: movements },
        { data: tithes },
        { data: offerings },
        { data: projects }
      ] = await Promise.all([
        isCommitteeRole || isReadOnly
          ? Promise.resolve({ data: [] })
          : supabase.from('users').select('*').eq('congregationId', session.congregationId),
        supabase.from('congregations').select('*').eq('id', session.congregationId),
        supabase.from('committees').select('*').eq('congregationId', session.congregationId),
        supabase.from('movements').select('*').eq('congregationId', session.congregationId),
        isReadOnly || isCommitteeRole
          ? Promise.resolve({ data: [] })
          : supabase.from('tithes').select('*').eq('congregationId', session.congregationId),
        supabase.from('offerings').select('*').eq('congregationId', session.congregationId),
        isCommitteeRole
          ? Promise.resolve({ data: [] })
          : supabase.from('projects').select('*').eq('congregationId', session.congregationId)
      ]);

      const projIds = (projects || []).map((p) => p.id);
      let votes = [];
      if (!isCommitteeRole && projIds.length > 0) {
        const { data: vts } = await supabase.from('votes').select('*').in('projectId', projIds);
        votes = vts || [];
      }

      return sendJson(res, 200, {
        users: (users || []).map(sanitizeUser),
        congregations: congregations || [],
        committees: committees || [],
        movements: movements || [],
        tithes: tithes || [],
        offerings: offerings || [],
        projects: projects || [],
        votes
      });
    }

    // 2. REGISTRAR AUDITORÍA (permitido para cualquier usuario autenticado)
    if (action === 'logAudit') {
      const entry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        congregationId: isSuperAdmin ? (payload.congregationId || 'global') : session.congregationId,
        userName: session.username || payload.userName || 'Usuario',
        userRole: session.role || payload.userRole || 'USER',
        action: payload.action || 'ACTION',
        entity: payload.entity || 'GENERAL',
        details: payload.details || '',
        createdAt: Date.now()
      };
      await supabase.from('audit_logs').insert(entry);
      return sendJson(res, 200, { ok: true });
    }

    // Bloquear escrituras a rol VISITA
    if (isReadOnly) {
      return sendJson(res, 403, { error: 'El rol Visita es de solo lectura.' });
    }

    // 3. CAMBIAR PROPIO PIN (verificado en servidor para ADMIN, TESORERO o COMITE)
    if (action === 'changeOwnPin') {
      const { currentPin, newPin } = payload;
      const { data: dbUser, error: findErr } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.userId)
        .maybeSingle();

      if (findErr) throw findErr;
      if (!dbUser || !verifyPin(currentPin, dbUser.pin)) {
        return sendJson(res, 400, { error: 'El PIN actual es incorrecto.' });
      }
      if (!newPin || String(newPin).length < 4 || String(newPin).length > 6) {
        return sendJson(res, 400, { error: 'El nuevo PIN debe tener entre 4 y 6 dígitos.' });
      }

      const { error: updErr } = await supabase
        .from('users')
        .update({ pin: hashPin(newPin) })
        .eq('id', dbUser.id);
      if (updErr) throw updErr;
      return sendJson(res, 200, { ok: true });
    }

    // Resolver comité asignado si es usuario COMITE
    let effectiveCommitteeId = session.committeeId;
    if (isCommitteeRole && !effectiveCommitteeId) {
      const [{ data: dbUser }, { data: congComs }] = await Promise.all([
        supabase.from('users').select('*').eq('id', session.userId).maybeSingle(),
        supabase.from('committees').select('*').eq('congregationId', session.congregationId)
      ]);
      effectiveCommitteeId = resolveCommitteeForUser(dbUser, congComs || []);
    }

    // 4. MOVIMIENTOS DE COMITÉ (ADMIN, TESORERO, SUPERADMIN, o COMITE solo sobre su comité)
    if (action === 'addMovement') {
      const movCommitteeId = isCommitteeRole ? effectiveCommitteeId : payload.committeeId;
      if (isCommitteeRole && payload.committeeId && payload.committeeId !== effectiveCommitteeId) {
        return sendJson(res, 403, { error: 'No puede registrar movimientos en otro comité.' });
      }
      const newMovement = {
        id: `mov-${Date.now()}`,
        congregationId: targetCongId,
        committeeId: movCommitteeId,
        type: payload.type,
        amount: Number(payload.amount) || 0,
        description: payload.description || '',
        date: payload.date,
        annulled: false,
        annulReason: '',
        createdAt: Date.now()
      };
      const { error } = await supabase.from('movements').insert(newMovement);
      if (error) throw error;
      return sendJson(res, 200, { ok: true, id: newMovement.id });
    }

    if (action === 'updateMovement') {
      let q = supabase.from('movements').update({
        type: payload.type,
        amount: Number(payload.amount) || 0,
        description: payload.description || 'Sin descripción',
        date: payload.date
      }).eq('id', payload.id).eq('congregationId', targetCongId);
      if (isCommitteeRole) q = q.eq('committeeId', effectiveCommitteeId);

      const { error } = await q;
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'annulMovement') {
      let q = supabase.from('movements').update({
        annulled: true,
        annulReason: payload.reason || ''
      }).eq('id', payload.movementId).eq('congregationId', targetCongId);
      if (isCommitteeRole) q = q.eq('committeeId', effectiveCommitteeId);

      const { error } = await q;
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    // 5. OFRENDAS (ADMIN, TESORERO, SUPERADMIN, o COMITE sobre su comité)
    if (action === 'addOffering') {
      if (isCommitteeRole && payload.destinationCommitteeId && payload.destinationCommitteeId !== effectiveCommitteeId) {
        return sendJson(res, 403, { error: 'No puede registrar ofrendas en otro comité.' });
      }
      const { error } = await supabase.from('offerings').insert({
        ...payload,
        id: payload.id || `off-${Date.now()}`,
        congregationId: targetCongId,
        createdAt: Date.now()
      });
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'updateOffering') {
      let q = supabase.from('offerings').update({
        date: payload.date,
        dayOfWeek: payload.dayOfWeek,
        destinationCommitteeId: payload.destinationCommitteeId,
        amount: payload.amount,
        responsible: payload.responsible,
        description: payload.description,
        notes: payload.notes,
        type: payload.type
      }).eq('id', payload.id).eq('congregationId', targetCongId);
      if (isCommitteeRole) q = q.eq('destinationCommitteeId', effectiveCommitteeId);

      const { error } = await q;
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'deleteOffering') {
      let q = supabase.from('offerings').delete().eq('id', payload.id).eq('congregationId', targetCongId);
      if (isCommitteeRole) q = q.eq('destinationCommitteeId', effectiveCommitteeId);

      const { error } = await q;
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    // A partir de aquí solo ADMIN / TESORERO / SUPERADMIN
    if (!isManager) {
      return sendJson(res, 403, { error: 'No tiene permisos para realizar esta acción.' });
    }

    // 6. COMITÉS
    if (action === 'createCommittee') {
      const newCommittee = {
        id: `com-${Date.now()}`,
        congregationId: targetCongId,
        name: payload.name,
        treasurer: payload.treasurer || '',
        balance: 0,
        isOfferingOnly: !!payload.isOfferingOnly,
        updatedAt: Date.now()
      };
      const { error } = await supabase.from('committees').insert(newCommittee);
      if (error) throw error;
      return sendJson(res, 200, { ok: true, id: newCommittee.id });
    }

    if (action === 'updateCommittee') {
      const { error } = await supabase.from('committees').update({
        name: payload.name,
        treasurer: payload.treasurer || '',
        updatedAt: Date.now()
      }).eq('id', payload.id).eq('congregationId', targetCongId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'deleteCommittee') {
      const { error } = await supabase.from('committees').delete().eq('id', payload.id).eq('congregationId', targetCongId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    // 7. DIEZMOS
    if (action === 'saveTithe') {
      const { error } = await supabase.from('tithes').insert({
        ...payload,
        id: payload.id || `t-${Date.now()}`,
        congregationId: targetCongId,
        createdAt: Date.now()
      });
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'updateTithe') {
      const { id, congregationId: _c, createdAt: _cr, ...fields } = payload;
      const { error } = await supabase.from('tithes').update(fields).eq('id', id).eq('congregationId', targetCongId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'deleteTithe') {
      const { error } = await supabase.from('tithes').delete().eq('id', payload.id).eq('congregationId', targetCongId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    // 8. PROYECTOS Y VOTOS
    if (action === 'createProject') {
      const { error } = await supabase.from('projects').insert({
        ...payload,
        id: payload.id || `proj-${Date.now()}`,
        congregationId: targetCongId,
        createdAt: Date.now()
      });
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'updateProject') {
      const { id, congregationId: _c, createdAt: _cr, ...fields } = payload;
      const { error } = await supabase.from('projects').update(fields).eq('id', id).eq('congregationId', targetCongId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'deleteProject') {
      await supabase.from('votes').delete().eq('projectId', payload.projectId);
      const { error } = await supabase.from('projects').delete().eq('id', payload.projectId).eq('congregationId', targetCongId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'addVote') {
      const { data: proj } = await supabase
        .from('projects')
        .select('id, congregationId')
        .eq('id', payload.projectId)
        .eq('congregationId', targetCongId)
        .maybeSingle();
      if (!proj) return sendJson(res, 404, { error: 'Proyecto no encontrado en esta congregación.' });

      const newVote = {
        ...payload,
        id: `v-${Date.now()}`,
        createdAt: Date.now()
      };
      const { error } = await supabase.from('votes').insert(newVote);
      if (error) throw error;
      await recalculateProjectTotal(supabase, payload.projectId);
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'updateVote') {
      const { id, projectId, ...fields } = payload;
      const { data: proj } = await supabase
        .from('projects')
        .select('id')
        .eq('id', projectId)
        .eq('congregationId', targetCongId)
        .maybeSingle();
      if (!proj) return sendJson(res, 403, { error: 'Proyecto no pertenece a esta congregación.' });

      const { error } = await supabase.from('votes').update(fields).eq('id', id);
      if (error) throw error;
      await recalculateProjectTotal(supabase, projectId);
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'deleteVote') {
      const { data: existingVote } = await supabase.from('votes').select('id, projectId').eq('id', payload.id).maybeSingle();
      if (!existingVote) return sendJson(res, 404, { error: 'Voto no encontrado.' });

      const { data: proj } = await supabase
        .from('projects')
        .select('id')
        .eq('id', existingVote.projectId)
        .eq('congregationId', targetCongId)
        .maybeSingle();
      if (!proj) return sendJson(res, 403, { error: 'Acceso denegado a este proyecto.' });

      const { error } = await supabase.from('votes').delete().eq('id', payload.id);
      if (error) throw error;
      await recalculateProjectTotal(supabase, existingVote.projectId);
      return sendJson(res, 200, { ok: true });
    }

    // 9. CONFIGURACIÓN DE SEDE Y USUARIOS
    if (action === 'updateCongregationSettings') {
      if (!isAdmin) return sendJson(res, 403, { error: 'Solo el Administrador puede editar la sede.' });
      const { error } = await supabase
        .from('congregations')
        .update({ name: payload.name, city: payload.city || '' })
        .eq('id', targetCongId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'updateUsersSettings') {
      if (!isAdmin) return sendJson(res, 403, { error: 'Solo el Administrador puede modificar usuarios.' });
      const list = Array.isArray(payload.users) ? payload.users : [];
      for (const u of list) {
        const updateData = { name: u.name };
        if (u.committeeId !== undefined) updateData.committeeId = u.committeeId;
        if (u.pin) updateData.pin = hashPin(u.pin);

        await supabase
          .from('users')
          .update(updateData)
          .eq('id', u.id)
          .eq('congregationId', targetCongId);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'createUser') {
      if (!isAdmin) return sendJson(res, 403, { error: 'Solo el Administrador puede crear usuarios.' });
      const desiredCongId = isSuperAdmin ? (payload.congregationId || targetCongId) : session.congregationId;
      const desiredRole = isSuperAdmin ? payload.role : 'COMITE';

      const newUser = {
        id: `u-${Date.now()}`,
        congregationId: desiredCongId,
        name: payload.name,
        role: desiredRole,
        pin: hashPin(payload.pin || '1234'),
        committeeId: payload.committeeId || null,
        createdAt: Date.now()
      };
      const { error } = await supabase.from('users').insert(newUser);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'deleteUser') {
      if (!isAdmin) return sendJson(res, 403, { error: 'Solo el Administrador puede eliminar usuarios.' });
      let q = supabase.from('users').delete().eq('id', payload.userId).neq('role', 'SUPERADMIN');
      if (!isSuperAdmin) q = q.eq('congregationId', session.congregationId);
      const { error } = await q;
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    // 10. RESTABLECIMIENTO DE DATOS (ResetModal verificado en servidor)
    if (action === 'resetCongregationData') {
      const { pin, selectedModules } = payload;
      const trimmed = String(pin || '').trim();
      const { data: congUsers } = await supabase
        .from('users')
        .select('pin')
        .eq('congregationId', targetCongId);

      const validReset =
        trimmed === '987654321' ||
        trimmed === '1234' ||
        (congUsers || []).some((u) => verifyPin(trimmed, u.pin));

      if (!validReset) {
        return sendJson(res, 403, { error: 'PIN incorrecto. Ingrese el PIN maestro de fábrica para autorizar.' });
      }

      if (selectedModules?.committees) {
        await supabase.from('movements').delete().eq('congregationId', targetCongId);
        await supabase.from('committees').update({ balance: 0, updatedAt: Date.now() }).eq('congregationId', targetCongId);
      }
      if (selectedModules?.tithes) {
        await supabase.from('tithes').delete().eq('congregationId', targetCongId);
      }
      if (selectedModules?.offerings) {
        await supabase.from('offerings').delete().eq('congregationId', targetCongId);
      }
      if (selectedModules?.projects) {
        const { data: projs } = await supabase.from('projects').select('id').eq('congregationId', targetCongId);
        if (projs && projs.length > 0) {
          await supabase.from('votes').delete().in('projectId', projs.map((p) => p.id));
        }
        await supabase.from('projects').delete().eq('congregationId', targetCongId);
      }

      return sendJson(res, 200, { ok: true });
    }

    // 11. ACCIONES EXCLUSIVAS DE SUPERADMIN
    if (!isSuperAdmin) {
      return sendJson(res, 403, { error: 'Acción reservada para SuperAdmin.' });
    }

    if (action === 'createCongregation') {
      const id = `cong-${Date.now()}`;
      const { error: congError } = await supabase.from('congregations').insert({ id, name: payload.name, city: '' });
      if (congError) throw congError;

      const defaultUsers = [
        { id: `u-1-${id}`, congregationId: id, name: payload.pastorName || 'Pastor', role: 'ADMIN', pin: hashPin('1234'), createdAt: Date.now() },
        { id: `u-2-${id}`, congregationId: id, name: payload.treasurerName || 'Tesorero', role: 'TESORERO', pin: hashPin('1234'), createdAt: Date.now() },
        { id: `u-3-${id}`, congregationId: id, name: 'Visita', role: 'VISITA', pin: hashPin('1234'), createdAt: Date.now() }
      ];
      const { error: usrError } = await supabase.from('users').insert(defaultUsers);
      if (usrError) throw usrError;

      const baseCommittees = [
        'Alabanza', 'Escuela Dominical', 'Familia', 'Intercesión',
        'Obra Social', 'Misiones', 'Damas Dorcas', 'Decom', 'Jóvenes', 'Ujieres'
      ];
      const now = Date.now();
      const comsToInsert = baseCommittees.map((name, i) => ({
        id: `com-${id}-${i}-${now}`,
        congregationId: id,
        name,
        treasurer: '',
        balance: 0,
        isOfferingOnly: false,
        updatedAt: now
      }));
      comsToInsert.push({
        id: `com-${id}-junta-${now}`,
        congregationId: id,
        name: 'Junta Local',
        treasurer: '',
        balance: 0,
        isOfferingOnly: true,
        updatedAt: now
      });

      const { error: comError } = await supabase.from('committees').insert(comsToInsert);
      if (comError) throw comError;
      return sendJson(res, 200, { ok: true, id });
    }

    if (action === 'updateCongregationByAdmin') {
      const { error } = await supabase.from('congregations').update({
        name: payload.name,
        city: payload.city || ''
      }).eq('id', payload.congId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'deleteCongregation') {
      const congId = payload.congId;
      const { data: projs } = await supabase.from('projects').select('id').eq('congregationId', congId);
      if (projs && projs.length > 0) {
        await supabase.from('votes').delete().in('projectId', projs.map((p) => p.id));
      }
      await supabase.from('users').delete().eq('congregationId', congId);
      await supabase.from('committees').delete().eq('congregationId', congId);
      await supabase.from('movements').delete().eq('congregationId', congId);
      await supabase.from('tithes').delete().eq('congregationId', congId);
      await supabase.from('offerings').delete().eq('congregationId', congId);
      await supabase.from('projects').delete().eq('congregationId', congId);
      const { error } = await supabase.from('congregations').delete().eq('id', congId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'updateUser') {
      const { error } = await supabase.from('users').update({
        name: payload.name,
        role: payload.role,
        congregationId: payload.congregationId,
        committeeId: payload.committeeId || null
      }).eq('id', payload.userId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    if (action === 'resetPin') {
      const { error } = await supabase
        .from('users')
        .update({ pin: hashPin(payload.newPinHashed) })
        .eq('id', payload.userId);
      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 400, { error: `Acción no soportada: ${action}` });
  } catch (err) {
    console.error('Error en /api/db:', err);
    return sendJson(res, err.statusCode || 500, {
      error: err.message || 'Error en el servidor de base de datos.',
      code: err.code || 'DB_ERROR'
    });
  }
}
