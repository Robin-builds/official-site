"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const INTERVAL_MS = 3000;
const LIMIT_MS = 120_000;

/**
 * Mientras el pago está en proceso, vuelve a pedir el estado al servidor cada 3 s durante 2 minutos
 * (FR-010). Pasado ese plazo deja de consultar y muestra el aviso de que llegará un correo. Sin
 * JavaScript queda el enlace "Actualizar" que pinta PaymentStatus.
 */
export function PaymentStatusRefresher({ later }: { later: string }) {
  const router = useRouter();
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(() => {
      if (Date.now() - started >= LIMIT_MS) {
        window.clearInterval(id);
        setExpired(true);
        return;
      }
      router.refresh();
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [router]);

  return (
    <p role="status" aria-live="polite" className="mt-4 text-fg-2">
      {expired ? later : null}
    </p>
  );
}
