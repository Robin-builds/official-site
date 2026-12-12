# Almaceo · sitio oficial

Sitio estático y bilingüe de Almaceo (Next.js 16, App Router, Tailwind 4). Español en la raíz
(`/funcionalidades`) e inglés bajo `/en` (`/en/features`). Especificación: `specs/005-official-site/`.

## Comandos

```bash
npm run dev     # desarrollo en http://localhost:3000
npm run build   # typecheck + prerender; todas las rutas deben salir estáticas (○ / ●)
npm run lint
```

## Dónde está cada cosa

- `src/content/`: **todo el texto y las URLs**, cada módulo como `{ es, en }` tipado (si falta una
  traducción, el build falla).
  - `site.ts`: `URLS` (única fuente de enlaces externos), interruptor de idiomas, registro de
    páginas (`pages`, alimenta menú, pie, selector de idioma, sitemap y metadata) y textos comunes.
  - Un módulo por página: `inicio.ts`, `funcionalidades.ts`, `negocios.ts`, `preguntas.ts`,
    `descargar.ts`, `partner.ts`, `privacidad.ts`, `ayuda.ts`; guías en `guias.ts`; capturas y su
    texto alternativo en `capturas.ts`.
- `src/app/(es)/` y `src/app/(en)/en/`: un layout raíz por idioma (`<html lang>` correcto). Cada
  `page.tsx` es una línea que llama a su vista de `src/components/pages/` con el idioma.
- `src/app/global-not-found.tsx`: 404 bilingüe para direcciones que no existen.
- `src/lib/`: ayudas de idioma y direcciones (`i18n.ts`), metadata con hreflang (`metadata.ts`) e
  imagen para compartir (`og.tsx`).

## Interruptores

- `languages.en.published` (`src/content/site.ts`): mientras sea `false`, toda dirección `/en/...`
  responde "no encontrada" y el sitio no muestra selector ES/EN ni hreflang en inglés. Solo se
  pasa a `true` tras la revisión del owner del texto en inglés. Para revisarlo en local, cámbialo
  sin commitear y corre `npm run build && npm run start`.
- `privacidad.{es,en}.text` (`src/content/privacidad.ts`): con `null`, la página de privacidad de
  ese idioma no existe y el pie enlaza a `URLS.privacyPolicy`.
- `ready` de cada guía (`src/content/guias.ts`) y `published` de cada página (`site.ts`).

## Dirección del sitio

- El sitio vive en **https://almaceo.cl** (sin `www`; `www.almaceo.cl` redirige desde el dashboard de
  Vercel). Spec: `specs/015-dominio-almaceo/`.
- `URLS.site` sale de la variable `NEXT_PUBLIC_SITE_URL` (cargada solo en Production). Sin la variable
  vale `https://almaceo.cl`; con un valor que no sea un origen `https://` el build falla. Canonical,
  `og:url`, hreflang, `sitemap.xml` y `robots.txt` la leen.
- El valor se fija al construir: si se cambia la variable en Vercel, hay que hacer **Redeploy**.
- La dirección vieja que Vercel asignó al proyecto redirige con 308 a `https://almaceo.cl`, con la
  misma ruta y query, por la regla `redirects` de `vercel.json`. Las vistas previas no se redirigen.

## Cobro de suscripción (Fintoc)

Spec: `specs/014-cobro-suscripcion/`. Rutas de servidor: `/api/checkout` (crea el pago en Fintoc) y
`/api/fintoc/webhook` (recibe los avisos y los registra en el esquema `billing` de Supabase, cuyas
migraciones viven en el repo de la app). Variables en Vercel, sin valores en el repo:

| Variable | Para qué | Preview | Production |
|---|---|---|---|
| `FINTOC_SECRET_KEY` | Crear el pago y cancelar suscripciones | clave de modo test | clave live |
| `FINTOC_WEBHOOK_SECRET` | Verificar la firma de los avisos | secreto del endpoint test | secreto del endpoint live |
| `SUPABASE_URL` | Base de billing | Almaceo-sandbox | Almaceo |
| `SUPABASE_SERVICE_ROLE_KEY` | Escribir en billing (solo servidor) | Almaceo-sandbox | Almaceo |
| `RESEND_API_KEY` | Enviar correos (también el de Contacto) | sí | sí |
| `CONTACT_TO_EMAIL` | Correos al owner (también el de Contacto) | sí | sí |
| `BILLING_FROM_EMAIL` | Remitente de los correos de cobro (opcional; sin ella, `onboarding@resend.dev`) | opcional | dirección de `almaceo.cl` |

- Las vistas previas tienen protección de Vercel: la URL del webhook de modo test debe llevar
  `?x-vercel-protection-bypass=CÓDIGO` (sin `<` ni `>`), o Vercel responde 401.
- En una vista previa, el pago vuelve a esa misma vista previa (`VERCEL_BRANCH_URL`, variable de
  sistema de Vercel).
- Solo para pruebas e2e: `FINTOC_API_BASE` (servidor simulado) y `NEXT_PUBLIC_BILLING_TEST_DISABLE`
  (apaga combinaciones plan:periodo). No se definen en Vercel.

## Capturas

Capturas reales en `public/screens/`. Variantes opcionales por convención: `x-oscuro.png` (tema
oscuro), `x-en.png` y `x-oscuro-en.png` (app en inglés). Si una variante no existe, se usa la base.
