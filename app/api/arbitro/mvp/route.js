import { createServiceDb, errorRespuesta } from "../../../lib/entrenador";

export const dynamic = "force-dynamic";

async function arbitroOAdministrador(request, db) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  const { data: usuarioAuth, error: errorAuth } = await db.auth.getUser(token);
  if (errorAuth || !usuarioAuth.user?.email) return false;
  const { data: usuario, error } = await db.from("usuarios")
    .select("id")
    .ilike("email", usuarioAuth.user.email)
    .in("rol", ["arbitro", "admin"])
    .eq("activo", true)
    .maybeSingle();
  if (error) throw new Error(`No se pudo validar el usuario: ${error.message}`);
  return Boolean(usuario);
}

export async function POST(request) {
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "Solicitud no válida." }, { status: 400 });
  }

  const partidoId = String(cuerpo?.partidoId || "");
  const mvpLocalId = String(cuerpo?.mvpLocalId || "");
  const mvpVisitanteId = String(cuerpo?.mvpVisitanteId || "");
  if (!/^\d+$/.test(partidoId)) {
    return Response.json({ error: "Selecciona un partido válido." }, { status: 400 });
  }
  if (mvpLocalId && !/^\d+$/.test(mvpLocalId)) {
    return Response.json({ error: "Selecciona un MVP local válido." }, { status: 400 });
  }
  if (mvpVisitanteId && !/^\d+$/.test(mvpVisitanteId)) {
    return Response.json({ error: "Selecciona un MVP visitante válido." }, { status: 400 });
  }

  try {
    const db = createServiceDb();
    if (!(await arbitroOAdministrador(request, db))) {
      return Response.json({ error: "Se requiere una cuenta de árbitro o administrador." }, { status: 403 });
    }

    const { data: partido, error: errorPartido } = await db.from("partidos")
      .select("id,local_id,visitante_id")
      .eq("id", partidoId)
      .maybeSingle();
    if (errorPartido) throw new Error(`No se pudo cargar el partido: ${errorPartido.message}`);
    if (!partido) return Response.json({ error: "El partido no existe." }, { status: 404 });

    const selecciones = [
      { equipoVotanteId: partido.visitante_id, equipoJugadorId: partido.local_id, jugadorId: mvpLocalId },
      { equipoVotanteId: partido.local_id, equipoJugadorId: partido.visitante_id, jugadorId: mvpVisitanteId },
    ];

    for (const seleccion of selecciones) {
      if (!seleccion.jugadorId) {
        const { error } = await db.from("mvp")
          .delete()
          .eq("partido_id", partidoId)
          .eq("equipo_votante_id", seleccion.equipoVotanteId);
        if (error) throw new Error(`No se pudo quitar el MVP: ${error.message}`);
        continue;
      }
      const { data: alineado, error: errorAlineado } = await db.from("alineacion_acta")
        .select("jugador_id")
        .eq("partido_id", partidoId)
        .eq("equipo_id", seleccion.equipoJugadorId)
        .eq("jugador_id", seleccion.jugadorId)
        .eq("entrenador", false)
        .maybeSingle();
      if (errorAlineado) throw new Error(`No se pudo validar el MVP: ${errorAlineado.message}`);
      if (!alineado) return Response.json({ error: "El MVP seleccionado no pertenece a la alineación de su equipo." }, { status: 400 });

      const { error } = await db.from("mvp").upsert({
        partido_id: partidoId,
        equipo_votante_id: seleccion.equipoVotanteId,
        jugador_id: seleccion.jugadorId,
      }, { onConflict: "partido_id,equipo_votante_id" });
      if (error) throw new Error(`No se pudo guardar el MVP: ${error.message}`);
    }

    return Response.json({ ok: true });
  } catch (error) {
    return errorRespuesta(error);
  }
}
