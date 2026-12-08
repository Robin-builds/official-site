# Data model — 013

No hay base de datos. El "modelo" son los tipos y constantes de `src/content/planes.ts`, más dos
textos en `src/content/preguntas.ts` y `src/content/site.ts`. Aquí solo va lo que cambia respecto de
la spec 009 ([009 data-model](../009-planes-pricing/data-model.md)).

## Plan (`plans`, `src/content/planes.ts`)

| Campo | Antes | Después | Regla |
|---|---|---|---|
| `monthlyPrice` | CLP sin IVA, 0 / 9990 / 19990 | CLP **con IVA incluido**, 0 / 11990 / 21990 | FR-001, FR-002. Anual = 10 × mensual (`priceFor`) |
| `founder` | — | `boolean`: `true` solo en `standard` | FR-009 a FR-011. Única bandera de la oferta |

Sin cambios: `id`, `name`, `warehouses`, `recommended` (solo standard), `includesFrom` y el orden
free → standard → premium (FR-018).

Precios resultantes:

| Plan | Mensual | Anual |
|---|---|---|
| Free | $0 | $0 |
| Standard | $11.990 | $119.900 |
| Premium | $21.990 | $219.900 |

## PlansContent (`planes.es` / `planes.en`)

| Campo | Cambio | es | en |
|---|---|---|---|
| `price.tax` | valor | IVA incluido | VAT included |
| `founder.badge` | nuevo | Fundador · primeros 100 | Founder · first 100 |
| `founder.line` | nuevo | Los primeros 100 suscriptores obtienen Premium al precio de Standard, para siempre, mientras mantengan su suscripción activa. | The first 100 subscribers get Premium at the Standard price, forever, as long as their subscription stays active. |
| `referenceNote` | **se elimina** | — | — |
| `trial` | **se elimina** | — | — |
| `email.labels.founder` | nuevo | Oferta Fundador | Founder offer |
| `email.yes` | nuevo | sí | yes |
| `plans.free.items[1]` | texto (reemplaza "Productos") | Productos ilimitados | Unlimited products |
| `plans.free.items[último]` | nuevo, sin `soon` | Los primeros 30 días con todo lo de Standard | Your first 30 days with everything in Standard |
| `plans.premium.tagline` | texto | Para negocios grandes: muchas bodegas, mucho inventario y un equipo que controlar. | For large businesses: many warehouses, lots of inventory and a team to manage. |
| `plans.premium.items[0]` | nuevo, sin `soon` | Recibe primero todas las novedades, antes que Standard | Get every new feature first, before Standard |

Listas resultantes (es):

- **Free**: 1 usuario · Productos ilimitados · Movimientos: entradas, salidas y ajustes · Alertas de
  stock mínimo · Funciona sin internet · Los primeros 30 días con todo lo de Standard
- **Standard**: *(encabezado)* Todo lo de Free · Usuarios con roles (Administrador y Operador) ·
  Panel web · Reportes y exportar a Excel
- **Premium**: *(encabezado)* Todo lo de Standard · Recibe primero todas las novedades, antes que
  Standard · Varias empresas en una cuenta *(Próximamente)* · Atención prioritaria

## Oferta Fundador (derivada)

`founderOffer(plan, content)` en `src/lib/pricing.ts` es la única puerta a la oferta:

```text
plan.founder === true  → { badge: content.founder.badge, line: content.founder.line }
plan.founder === false → null
```

Estados: **activa** (`standard.founder = true`) → se ven la insignia y la línea en mensual y anual.
**Apagada** (`false`) → no se ve ninguna de las dos y la tarjeta queda solo con "Recomendado". El
owner la apaga a mano cuando se completan los 100 (supuesto S-3). No hay contador.

El correo al owner (`buildIntentEmail`) usa la misma función: con la oferta activa y plan Standard
agrega "Oferta Fundador: sí" después del precio; en otro caso no agrega la línea (FR-021).

## Otros textos

| Archivo | Clave | es | en |
|---|---|---|---|
| `src/content/preguntas.ts` | grupo `precio` / `pricing`, `answer` | Puedes empezar gratis, para siempre. Los planes pagados ya están disponibles: mira sus precios en Planes. | You can start free, forever. Paid plans are available now: see their prices in Plans. |
| `src/content/site.ts` | página `plans`, `description` | Free, Standard y Premium: qué incluye cada plan de Almaceo y sus precios. Empieza gratis, para siempre. | Free, Standard and Premium: what each Almaceo plan includes and its prices. Start free, forever. |

## Validaciones (las hace cumplir el verificador, ver [contracts/content.md](contracts/content.md))

- Free no dice "prueba" ni "trial" (FR-008).
- Mismos ítems y mismas marcas `soon` en es y en (FR-019).
- Los textos Fundador no contienen cifras de cupos restantes (FR-012).
- Ningún texto de Planes contiene "+ IVA", "+ VAT", "referencial" ni "reference".
