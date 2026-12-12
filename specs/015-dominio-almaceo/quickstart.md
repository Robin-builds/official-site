# Quickstart — validar el corte a almaceo.cl

## 1. Local (automático)

```powershell
# Sin servidor huérfano en :3100 construido con el código viejo (reuseExistingServer lo reutilizaría)
Get-NetTCPConnection -LocalPort 3100 -ErrorAction SilentlyContinue

# Sin NEXT_PUBLIC_SITE_URL en el entorno ni en .env*: la suite valida el respaldo
npx playwright test domain brand brand-scan traceability
```

Esperado: todo en verde. Qué mide cada test: [contracts/verification.md](contracts/verification.md).

Comprobación rápida del error de validación (FR-004):

```powershell
$env:NEXT_PUBLIC_SITE_URL = "almaceo.cl"; npm run build   # debe fallar nombrando la variable
Remove-Item Env:NEXT_PUBLIC_SITE_URL
```

## 2. Vista previa de la rama (antes del merge)

1. Push de la rama; Vercel crea la vista previa (sin la variable en Preview: usa el respaldo).
2. SC-008: `curl -sI <url de la vista previa>` no redirige a `almaceo.cl`.
3. En la vista previa, ver el código fuente de `/`: `canonical` y `og:url` en `https://almaceo.cl`.

## 3. Producción

1. Vercel → proyecto `storeflow-official-site` → Settings → Environment Variables:
   `NEXT_PUBLIC_SITE_URL = https://almaceo.cl`, solo **Production**
   (o `vercel env add NEXT_PUBLIC_SITE_URL production`).
2. Merge a `main` → deploy de producción (si la variable se cargó después del último deploy, hacer
   **Redeploy**: el valor se fija en el build).
3. Correr los `curl` de SC-006, SC-007 y SC-009 de [contracts/verification.md](contracts/verification.md).
4. `https://almaceo.cl/sitemap.xml` y `https://almaceo.cl/robots.txt` muestran `almaceo.cl`.
5. Lighthouse móvil de Inicio y Planes (SC-010).

## 4. Fuera del repo (manual)

1. Search Console → Agregar propiedad → **Dominio** → `almaceo.cl` → copiar el registro TXT.
2. Vercel → Domains → `almaceo.cl` → DNS Records → agregar `TXT @ <valor>`; volver a Search Console →
   Verificar.
3. Search Console → Sitemaps → enviar `https://almaceo.cl/sitemap.xml` (SC-011).
4. Si Umami filtra por dominio, cambiar el dominio del sitio a `almaceo.cl`.
