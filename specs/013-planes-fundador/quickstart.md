# Quickstart — validar la 013

## Requisitos

- Node ≥ 22.18 (el verificador importa `.ts` sin compilar).
- Dependencias instaladas (`npm install` ya hecho; esta spec no agrega ninguna).
- Rama `013-planes-fundador`.

## 0. Línea base de axe (antes de tocar el código)

Con el código de `main`, correr el test SC-008 de axe (research R10) y anotar las violaciones que
haya en `#planes`. Si no hay ninguna, SC-008 exige cero.

## 1. Contenido

```powershell
node specs/013-planes-fundador/planes-check.mjs
```

Esperado: todas las líneas `PASS` y al final `Todo PASS` (invariantes de
[contracts/content.md](contracts/content.md)).

Prueba de la bandera Fundador: el verificador ya cubre la bandera apagada (C9). Para verlo en
pantalla, cambiar `founder: true` a `false` en Standard, correr `npm run dev` y abrir `/planes`:
deben desaparecer juntas la insignia y la línea, sin espacio vacío. Volver a `true`.

## 2. Pruebas automáticas

```powershell
npx playwright test tests/e2e/planes.spec.ts tests/e2e/traceability.spec.ts
npm run test:e2e
```

Esperado: todo en verde. La suite levanta `next build && next start` en el puerto 3100, así que
el build limpio forma parte de SC-010. El detalle de cada SC está en
[contracts/verification.md](contracts/verification.md).

## 3. Revisión manual

En `npm run dev`, o mejor en la vista previa de Vercel:

| Qué | Dónde | Esperado |
|---|---|---|
| SC-011 copy | `/planes`, `/en/plans`, FAQ Precio en ambos idiomas | El owner aprueba los textos de la tabla de FR-019 y que nada afirme algo que no sea vigente (Principio I) |
| SC-012 Fundador | `/planes` a 1440 px y a 360 px, temas claro y oscuro | La línea Fundador se distingue del resto de la tarjeta; las dos insignias se leen sin esfuerzo; a 360 px pueden ir en dos líneas sin tapar "Standard" |
| Sin JavaScript | `/planes` con JS desactivado | Precios mensuales con "IVA incluido"; insignias y línea Fundador visibles; los botones pagados siguen yendo a WhatsApp |
| Formulario real | Vista previa, Standard anual y Premium mensual | El correo de Standard dice "Precio mostrado: $119.900/año IVA incluido" y "Oferta Fundador: sí"; el de Premium no trae la línea Fundador |

## 4. Vista previa de la rama, antes del merge

- Lighthouse móvil en `/planes`: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95 (Principio VI;
  pendiente desde la spec 010).
- Formulario real (tabla de §3), si la vista previa tiene las variables de Resend. Si no, hacerlo en
  producción justo después del merge.

## 5. Después del merge

- Buscar "referencial" en la vista previa al compartir `/planes` (la descripción puede quedar en
  caché un tiempo en las redes sociales).
