"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

const enlaces = [
  { href: "/arbitro", texto: "Actas" },
  { href: "/arbitro/partidos", texto: "Crear partidos / Actas", admin: true },
  { href: "/arbitro/comite", texto: "Crear Comité", admin: true },
  { href: "/arbitro/log", texto: "Log", admin: true },
  { href: "/arbitro/gestion-pin", texto: "Gestión de PIN", admin: true },
  { href: "/arbitro/sin-ficha", texto: "Sin Ficha" },
];

export default function NavegacionArbitro() {
  const ruta = usePathname()?.replace(/\/+$/, "") || "/";
  const [rol, setRol] = useState(null);

  useEffect(() => {
    let vigente = true;
    async function cargarRol(sesion) {
      if (vigente) setRol(null);
      if (!sesion?.user?.email) {
        return;
      }
      const { data } = await supabase.from("usuarios")
        .select("rol")
        .ilike("email", sesion.user.email)
        .eq("activo", true)
        .maybeSingle();
      if (vigente) setRol(data?.rol || null);
    }

    supabase.auth.getSession().then(({ data }) => cargarRol(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      cargarRol(sesion);
    });
    return () => {
      vigente = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <nav className="site-nav navegacion-arbitro" aria-label="Navegación de árbitros">
      {enlaces.filter((enlace) => !enlace.admin || rol === "admin").map(({ href, texto }) => {
        const activa = ruta === href;
        return (
          <a
            className={activa ? "activa" : ""}
            href={href}
            aria-current={activa ? "page" : undefined}
            key={href}
          >
            {texto}
          </a>
        );
      })}
    </nav>
  );
}
