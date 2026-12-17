# Quickstart — validar la 016

Qué mide cada paso: [contracts/verification.md](contracts/verification.md). Valores y reglas:
[data-model.md](data-model.md).

## 0. Requisito previo (fuera de este repo)

El paso 1 de la spec hermana `005-dominio-almaceo` está publicado: el dashboard responde bajo `/dashboard`.

```bash
curl -sI "<origen del dashboard>/dashboard"          # 200, o redirección dentro de /dashboard
curl -sI "<origen del dashboard>/dashboard-static/"  # no 5xx
```

Si responde 404, no se mergea esta spec: el panel quedaría caído para todos los usuarios.

## 1. Local, pruebas automáticas

```bash
# Puertos de los builds de prueba libres (si no, Playwright reutiliza un build viejo)
netstat -ano | grep -E ":(3100|3101|3199) "   # sin resultados
npm run build
npm run test:e2e -- dashboard.spec.ts traceability.spec.ts footer.spec.ts domain.spec.ts
npm run test:e2e                              # SC-008: suite completa
```

Esperado: 0 fallas.

## 2. Local, a mano (opcional para revisar el reenvío)

```bash
E2E_DASHBOARD_ORIGIN=http://localhost:3199 npm run build && npm run start -- -p 3105
node tests/e2e/support/billing-mock-server.mjs     # en otra terminal
curl -s "http://localhost:3105/dashboard/x?y=1" -H "Cookie: a=1"   # eco con path, query y cookie
curl -sI http://localhost:3105/dashboardx                         # 404 del sitio
```

## 3. Vista previa de la rama

- "Ingresar" apunta a `https://almaceo.cl/dashboard` (la vista previa usa la dirección canónica).
- `<vista previa>/dashboard` muestra el login del panel con la dirección de la vista previa en la barra.

## 4. Producción (tras el merge)

SC-007 según el contrato: recorrido completo en ventana privada, en español e inglés, y `curl -sI
https://almaceo.cl/dashboard`. Si falla por cookies, redirecciones o Supabase Auth, el arreglo va en la
spec hermana (research R8).
