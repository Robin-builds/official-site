# Quickstart — validar el rebrand a Almaceo

## Automático

```bash
npm run lint
npm run build
npm run test:e2e           # incluye brand.spec.ts, brand-scan.spec.ts y traceability
npx playwright test brand  # solo los de marca
```

Resultado esperado: todo en verde. Si falla `brand-scan`, el mensaje lista `archivo:línea` con la
marca vieja. Si falla SC-007 o SC-008, alguien cambió el dominio o la URL de Play, que esta spec no
debe tocar.

Comprobación rápida equivalente al grep del handoff (debe mostrar solo las tres excepciones):

```bash
grep -rniE "almacea|store ?flow|stock ?flow" src public tests README.md package.json
```

## Manual

1. **SC-004 visual**: en el encabezado y el pie, tema claro y oscuro, revisar que "ALMA" se vea en cian
   y "CEO" en naranja, y que bajo 400 px quede solo el ícono.
2. **SC-009**: abrir `/contacto` y escanear el QR con el celular (y el de inglés cuando se publique).
   WhatsApp debe abrir con "…Almaceo".
3. **SC-010** (tras el deploy): pegar la URL de inicio en opengraph.xyz y revisar el título
   "Almaceo · …" y la imagen con "ALMACEO". WhatsApp guarda en caché las vistas previas viejas.
4. **SC-011** (tras el deploy): enviar el formulario de Contacto y revisar que el remitente diga
   "Almaceo sitio".
5. **SC-013**: Lighthouse móvil en `/` y `/planes`. SEO no debe bajar respecto de la última medición
   registrada (la 011 la dejó pendiente, así que se compara con `specs/010-refinamiento-conversion/`).
