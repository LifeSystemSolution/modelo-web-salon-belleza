# LifeGlam · Demo de sistema para salones de belleza

Demo de **LifeSystem Solutions** para salones de belleza en Perú. Tiene tres partes:

| Página | Para quién | Qué muestra |
|---|---|---|
| `index.html` | Dueña del salón que evalúa el sistema | Problema, cómo funciona (capturas reales), simulador del mejor horario, **planes Básico / Control / Completo y "Arme su plan"**, calculadora de sillas vacías, accesos por rol |
| `web.html` | Clientas del salón | Web pública del salón ficticio **LifeGlam Salón**: servicios con precios del catálogo, **reserva en línea con horarios libres reales**, galería, WhatsApp y botón **"Ingresar al sistema"** |
| `app.html` | Personal del salón | Sistema interno por rol, con los módulos del plan elegido |

Salón, estilistas, clientas, teléfonos y RUC son **ficticios**. Demo en vivo: https://lifesystemsolution.github.io/modelo-web-salon-belleza/

## Accesos por rol

| Enlace | Rol |
|---|---|
| `app.html?demo=recepcion` | **Recepción** (Carmen): agenda, cobro, clientas, recordatorios, caja, servicios |
| `app.html?demo=estilista` | **Estilista** (Valeria): mi día, agenda, clientas con fórmula de color y alergias, su comisión |
| `app.html?demo=duena` | **Dueña** (Gabriela): tablero, agenda, comisiones, reportes, clientas, recordatorios, productos, servicios, caja, ajustes |
| `app.html` | Pantalla para elegir rol |

Plan: `&plan=basico`, `&plan=control` o `&plan=completo` (por defecto). A medida: `&plan=custom&mods=agenda,cobro,clientes,comisiones`. Los módulos fuera del plan aparecen con candado. El rol estilista necesita el módulo "Mi día" (plan Control o superior).

## Enlaces para presentar

- Agendar con el mejor horario (clienta y servicio de ejemplo): `app.html?demo=recepcion#/agenda?nueva=1&ejemplo=1`
- Clientas a las que les toca volver: `app.html?demo=recepcion#/recordatorios?t=reactivar`
- Reservar como clienta: `web.html#reservar` (la cita aparece luego en la agenda de recepción)
- Botón **Simular cita**: registra una cita nueva en la agenda de hoy.

## Módulos y planes

| Módulo | Básico | Control | Completo |
|---|:-:|:-:|:-:|
| Agenda por estilista (sin cruces, estados, mover, no vino) | ✓ | ✓ | ✓ |
| Cobro con propina, descuento y boleta | ✓ | ✓ | ✓ |
| Clientas con historial, fórmula de color y alergias | ✓ | ✓ | ✓ |
| Servicios y precios | ✓ | ✓ | ✓ |
| Caja diaria con arqueo | ✓ | ✓ | ✓ |
| Mejor horario sugerido (puntaje 0–100) | | ✓ | ✓ |
| Mi día para cada estilista | | ✓ | ✓ |
| Comisiones con liquidación imprimible | | ✓ | ✓ |
| Productos y stock | | ✓ | ✓ |
| Tablero de la dueña | | ✓ | ✓ |
| Recordatorios y reactivación por WhatsApp | | | ✓ |
| Reserva desde la web | | | ✓ |
| Reportes de ganancia (CSV) | | | ✓ |

Atajos: `/` buscar, `N` nueva cita, `Esc` cerrar, `?` ayuda.

## Lógica central

### Mejor horario (0 a 100, por horario posible)
Para el servicio pedido el sistema recorre cada estilista que lo hace, en pasos de 15 minutos dentro de su horario, sin cruzarse con otras citas. Cada horario libre suma:

| Factor | Peso | Cómo suma |
|---|---|---|
| Hora pedida | 30 | Todo el peso si coincide; baja hasta 0 a 3 horas de diferencia |
| Especialista | 25 | Su estilista de siempre suma todo; si no, según el nivel en ese servicio |
| Encaje | 25 | Penaliza dejar huecos muertos de menos de 30 minutos antes o después |
| Carga | 20 | Prefiere a la estilista con menos minutos ocupados ese día |

Se muestran los mejores sin repetir estilista en la misma hora. Los pesos se editan en **Ajustes** con vista previa en vivo.

### Comisiones
`Comisión = venta de servicios × % de la categoría + venta de productos × % de productos`. Por defecto: Corte 40%, Color 35%, Tratamiento 35%, Peinado 40%, Uñas 45%, Cejas 40%, productos 10%. Se calculan sobre lo cobrado (antes de propina, que va completa a la estilista).

### Reactivación
Cada servicio tiene su ciclo de retoque (por ejemplo, tinte de raíz cada 35 días). Para cada clienta se compara los días desde la última vez con el ciclo; si ya pasó, aparece en **Recordatorios → Reactivar**, ordenada por atraso, con el mensaje de WhatsApp listo y un horario libre sugerido. No aparece si ya tiene una cita futura.

### Ganancia (Reportes)
`Ventas − comisiones − insumos por servicio − costo de productos vendidos − gasto fijo diario`.

## Qué está simulado

Envío de boletas a SUNAT, mensajes de WhatsApp y cobro con tarjeta. Se avisa en cada pantalla.

## Datos de ejemplo

- 18 servicios y 6 productos con precios de Lima, 4 estilistas, 160 clientas con historial.
- 30 días de citas y ventas (domingos y feriados cerrado), agenda de hoy y de los próximos 7 días.
- **Hoy empieza en 0** en caja: las citas de hoy están confirmadas, no cobradas.
- Semilla fija, fechas calculadas desde hoy. Se guardan en `localStorage` (`lifeglam-datos`) con versión de esquema y se regeneran si cambia el esquema o el día. **Ajustes → Reiniciar datos de ejemplo**.

## Estructura

```
index.html      Planes (landing)        css/landing.css  js/landing.js
web.html        Web pública del salón   css/web.css      js/web.js
app.html        Sistema interno         css/app.css
css/base.css    Marca LifeSystem, modo oscuro, botones
js/icons.js     Íconos e ilustraciones SVG
js/motor.js     Horario, mejor horario, choques, comisiones, reactivación
js/planes.js    Planes y módulos
js/seed.js      Datos de ejemplo
js/store.js     localStorage con versión de esquema
js/ui.js        Formatos, panel, modal, gráficos, CSV, impresión
js/agenda.js cobro.js caja.js gestion.js ajustes.js
js/app.js       Arranque: plan, rol, router por hash, tema, atajos
img/capturas/   Capturas reales (Chrome headless, 1440×900)
assets/img/     Fotos de la web pública
```

## Ver en local

```
python -m http.server 8776
```

Abrir http://localhost:8776/. Al cambiar un CSS o JS, sube el número `?v=N` en `index.html`, `web.html` y `app.html`.

---
Desarrollado por LifeSystem Solutions · WhatsApp 957 111 471
