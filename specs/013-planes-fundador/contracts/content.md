# Contrato de contenido — Planes (013)

Reemplaza en estos puntos a [009 contracts/content.md](../../009-planes-pricing/contracts/content.md):
convención de impuesto, aviso referencial y prueba de 14 días. El resto del contrato de la 009
sigue vigente.

Lo hace cumplir `specs/013-planes-fundador/planes-check.mjs` (sale con código 1 si hay algún FAIL).

## Invariantes

| # | Invariante | Origen |
|---|---|---|
| C1 | 3 planes, orden free → standard → premium; un solo recomendado y es standard | FR-018 |
| C2 | `monthlyPrice`: free 0, standard 11990, premium 21990; anual = 10 × mensual | FR-001, FR-002 |
| C3 | `price.tax` es "IVA incluido" (es) y "VAT included" (en) | FR-003 |
| C4 | Ningún texto de `planes` contiene "+ IVA", "+ VAT", "referencial" ni "reference" | FR-004, FR-005 |
| C5 | `PlansContent` no tiene `referenceNote` ni `trial` | FR-005, FR-016 |
| C6 | Free: `items[1]` es "Productos ilimitados" / "Unlimited products"; el último ítem es el de los 30 días; ninguno de los dos lleva `soon` | FR-006, FR-007 |
| C7 | El texto de Free (frase, ítems, "gratis para siempre", botón) no contiene "prueba" ni "trial" | FR-008 |
| C8 | `founder` es `true` solo en standard; `founder.badge` y `founder.line` no están vacíos en es y en | FR-009, FR-010 |
| C9 | `founderOffer({ ...standard, founder: false }, planes[l])` es `null`, y con `true` devuelve la insignia y la línea; `PlanCard.tsx` no contiene `content.founder` | FR-011 |
| C10 | Los textos Fundador no contienen "quedan", "restantes", "cupos", "spots left" ni "remaining" | FR-012 |
| C11 | Frase de Premium igual a la de FR-013; `premium.items[0]` es el de novedades, sin `soon` | FR-013, FR-014 |
| C12 | Mismo número de ítems y mismas marcas `soon` en es y en, para cada plan | FR-019 |
| C13 | "Varias empresas" / "companies" aparece una sola vez, en Premium y con `soon` | FR-018 |
| C15 | `email.labels.founder` y `email.yes` no están vacíos en es y en | FR-021 |
| C14 | Cada plan tiene nombre, frase, ≥ 1 ítem, límite en bodegas y texto de botón en ambos idiomas | FR-018 |

## Presentación (la cumple `PlanCard`, la verifican las pruebas e2e)

- Fila de insignias en el flujo de la tarjeta: "Recomendado" y, si `founderOffer` no es `null`, la
  insignia Fundador. Puede pasar a dos líneas, pero nunca tapa el `h3`.
- Línea Fundador inmediatamente después del bloque de precio, destacada (fondo, borde y peso).
- "Todo lo de {plan}" va antes del `ul`, fuera de él, con un peso de fuente mayor que el de los
  ítems.
- Precio pagado: `{monto}{/mes|/año} {price.tax}`, el mismo texto que `priceLabel()`.

## Sin cambios

La ruta `/api/plan-intent` ([009 contracts/routes.md](../../009-planes-pricing/contracts/routes.md))
y el evento `plan-cta` ([009 contracts/events.md](../../009-planes-pricing/contracts/events.md)) no
cambian: la ruta recibe los mismos campos. Lo que cambia es el texto del correo que arma
`buildIntentEmail`:

```text
Precio mostrado: $119.900/año IVA incluido
Oferta Fundador: sí        ← solo Standard con la oferta activa (FR-021)
```
