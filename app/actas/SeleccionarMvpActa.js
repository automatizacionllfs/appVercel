"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

export default function SeleccionarMvpActa({
  partidoId,
  local,
  visitante,
  alineacionLocal = [],
  alineacionVisitante = [],
  mvpLocal,
  mvpVisitante,
}) {
  const [sesion, setSesion] = useState(undefined);
  const [puedeEditar, setPuedeEditar] = useState(false);
  const [mvpLocalId, setMvpLocalId] = useState(String(mvpLocal?.id || ""));
  const [mvpVisitanteId, setMvpVisitanteId] = useState(String(mvpVisitante?.id || ""));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error: errorSesion }) => {
      if (errorSesion) {
        setError(`No se pudo consultar la sesión: ${errorSesion.message}`);
        return;
      }
      setSesion(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => setSesion(nuevaSesion));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let vigente = true;
    setPuedeEditar(false);
    setError("");
    if (!sesion?.access_token) return () => { vigente = false; };

    supabase.from("usuarios")
      .select("id")
      .ilike("email", sesion.user.email)
      .in("rol", ["arbitro", "admin"])
      .eq("activo", true)
      .maybeSingle()
      .then(({ data: usuario, error: errorUsuario }) => {
        if (!vigente) return;
        if (errorUsuario) {
          setError(`No se pudo comprobar el acceso de árbitro: ${errorUsuario.message}`);
          return;
        }
        setPuedeEditar(Boolean(usuario));
      });

    return () => { vigente = false; };
  }, [sesion]);

  useEffect(() => {
    setMvpLocalId(String(mvpLocal?.id || ""));
  }, [mvpLocal]);

  useEffect(() => {
    setMvpVisitanteId(String(mvpVisitante?.id || ""));
  }, [mvpVisitante]);

  async function guardar(evento) {
    evento.preventDefault();
    setGuardando(true);
    setError("");
    setMensaje("");
    try {
      const respuesta = await fetch("/api/arbitro/mvp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${sesion.access_token}`,
        },
        body: JSON.stringify({
          partidoId,
          mvpLocalId,
          mvpVisitanteId,
        }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.error || "No se pudieron guardar los MVP.");
      setMensaje("MVP del partido guardados.");
      window.location.reload();
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : "No se pudieron guardar los MVP.");
    } finally {
      setGuardando(false);
    }
  }

  if (!puedeEditar) return null;

  const jugadoresLocal = alineacionLocal.filter((jugador) => !jugador.entrenador && jugador.jugador_id);
  const jugadoresVisitante = alineacionVisitante.filter((jugador) => !jugador.entrenador && jugador.jugador_id);

  return (
    <section className="acta-seleccion-mvp" aria-labelledby="acta-seleccion-mvp-titulo">
      <h2 id="acta-seleccion-mvp-titulo">Añadir MVP del partido</h2>
      <form onSubmit={guardar}>
        <label>
          MVP de {local?.nombre || "equipo local"}
          <select
            value={mvpLocalId}
            onChange={(evento) => setMvpLocalId(evento.target.value)}
          >
            <option value="">Sin MVP seleccionado</option>
            {jugadoresLocal.map((jugador) => (
              <option key={jugador.jugador_id} value={jugador.jugador_id}>
                {jugador.nombre}{jugador.dorsal == null ? "" : ` · #${jugador.dorsal}`}
              </option>
            ))}
          </select>
        </label>
        <label>
          MVP de {visitante?.nombre || "equipo visitante"}
          <select
            value={mvpVisitanteId}
            onChange={(evento) => setMvpVisitanteId(evento.target.value)}
          >
            <option value="">Sin MVP seleccionado</option>
            {jugadoresVisitante.map((jugador) => (
              <option key={jugador.jugador_id} value={jugador.jugador_id}>
                {jugador.nombre}{jugador.dorsal == null ? "" : ` · #${jugador.dorsal}`}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="primario" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar MVP"}
        </button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {mensaje && <p className="acta-seleccion-mvp-mensaje" role="status">{mensaje}</p>}
    </section>
  );
}
