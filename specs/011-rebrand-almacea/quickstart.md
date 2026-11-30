# Quickstart — validar el rebrand

## Automático

```bash
npm run lint
npm run build
npm run test:e2e           # incluye brand.spec.ts, brand-scan.spec.ts y traceability
npx playwright test brand  # solo los de esta spec
```

Resultado esperado: todo en verde. Si falla `brand-scan`, el mensaje lista `archivo:línea` con la
grafía vieja.

## Manual

1. **SC-008**: abrir `/contacto` y escanear los QR (es y, cuando se publique, en) con el celular.
   WhatsApp debe abrir con "…Almacea".
2. **SC-004 visual**: en el encabezado y el pie, tema claro y oscuro, revisar que "ALMA" se vea en cian
   y "CEA" en naranja, y que bajo 400 px quede solo el ícono.
3. **SC-009** (tras el deploy): pegar la URL de inicio en opengraph.xyz y revisar el título
   "Almacea · …" y la imagen con ALMA·CEA. WhatsApp guarda en caché las vistas previas viejas.
4. **SC-010**: Lighthouse móvil en `/` y `/planes`. SEO no debe bajar respecto de la spec 010
   (ver `specs/010-refinamiento-conversion/`).
5. **SC-011** (tras el deploy): enviar el formulario de Contacto y revisar que el remitente diga
   "Almacea sitio".
