# Análisis de Balance y Tiempos por Capa — `v0.28.4`

## Rebalance `v0.28.4`

La simulación determinista con las constantes de `v0.28.4` produce los siguientes resultados de `0` Reboot:

| Perfil | Bit → Cell | Cell → Chip | Chip → Bank | Bank → 640 KB | Total |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Jugador humano realista | 7.95 min | 26.46 min | 13.69 min | 16.07 min | **64.16 min** |
| Bot Greedy Tier-Up | 3.15 min | 5.61 min | 23.35 min | 17.33 min | **49.44 min** |

Los rangos relajados aceptados para esta revisión son humano `60–90 min`, bot `30–75 min`, y tiers humanos Cell `20–30 min`, Chip `12–20 min`, Bank `12–20 min`; todos se cumplen. El diagnóstico principal es que el humano sigue concentrando 26.46 min en `Cell`, pero el ritmo ya está más repartido que en `v0.28.3` (43.08 min). `Chip` y `Bank` pasan de 9.41/7.60 min a 13.69/16.07 min.

### Comparativa de Prestigio `v0.28.4`

| Perfil | Reboot | Run 1 | Run 2 | Total | Diferencia vs 0 Reboot |
| :--- | :--- | ---: | ---: | ---: | ---: |
| Bot | 64 KB (8 Chips, 1.32×) | 8.75 min | 38.84 min | 47.59 min | -1.85 min |
| Bot | 128 KB (11 Chips, 1.44×) | 25.69 min | 38.34 min | 64.03 min | +14.59 min |
| Humano | 64 KB (8 Chips, 1.32×) | 34.17 min | 55.36 min | 89.53 min | +25.37 min |
| Humano | 128 KB (11 Chips, 1.44×) | 43.24 min | 54.68 min | 97.91 min | +33.75 min |

El umbral `64 KB` sigue siendo el mejor candidato para bot y humano, aunque en humano 1 Reboot todavía aumenta el tiempo total frente a `0` Reboot.

---

## Referencia anterior (`v0.28.3`)

Simulación determinista ejecutada con la física real de colisiones (`dt = 0.05 s`, sub-steps en lienzo `960 × 600`, rebotes en los 4 bordes y `stuckSeconds`), escudos (`Shield` + `Pins`), bits protegidos (`rollHealth`), mejoras de tienda (`UPGRADES`), logros (`ACHIEVEMENTS`, pagados una sola vez por partida) y multiplicador de Prestigio (`Prestige`), usando directamente las constantes de `src/config.ts` y los patrones de `src/data/patterns.json` (promedio de `3` semillas deterministas: `101`, `202`, `303`).

> **Cómo volver a ejecutar el simulador** (Node.js `>= 22.12` / `v24+`, sin dependencias externas):
> ```bash
> node scripts/simulate-balance.ts
> ```

---

## 1. Perfiles de simulación

1. **Bot óptimo (`Greedy Tier-Up`)**:
   - `0` clics manuales (`CLICK_DAMAGE` no usado).
   - Evalúa la tienda cada **`0.05 s`** comprando siempre la mejora asequible con mayor `ΔDPS / precio` en la arquitectura activa.
   - En cuanto cumple el requisito de unidades (`minChipsCleared` / `minBanksCleared`), detiene todo gasto y ahorra el `100 %` de los Cycles hasta alcanzar `unlockCost`, saltando de arquitectura en el primer instante posible.
   - En `Bank`, solo compra mejoras cuyo retorno estimado en Cycles supere su coste antes de completar los `640 KB`.

2. **Jugador humano realista**:
   - Sin paleta (pulsos rebotando en los 4 bordes del lienzo `960 × 600`).
   - **Clics manuales**: `~2.5 clics/s` durante los primeros `2.5 min` (`150 s`) en capa `Bit` (ayudando en escudos y bits iniciales), más ráfagas cortas de `~1.5 clics/s` durante `12 s` al estrenar cada nueva arquitectura (`Cell`, `Chip`, `Bank`) mientras solo hay `1` pulso base; después pasa a juego pasivo/idle.
   - **Compras en tienda**: evalúa cada **`22 s`** (rango `15–30 s`), comprando hasta `2` mejoras variadas y asequibles por visita dentro de un tope de confort por tier (cantidad, daño, velocidad, tamaño, `explosivePulse` y algo de `clickSize`/`clickBonus` al inicio) antes de ahorrar para el siguiente `unlockCost`.

---

## 2. Desglose temporal por capa (`Bit` → `Cell` → `Chip` → `Bank`)

> Referencia de escala: `1` Sector (`Cell`) = `512` bits (`~2,048` HP medios desde s100+); `1` Chip = `16` Cells (`~32,768` HP); `1` Bank = `64` Chips = `1,024` Cells (`~2,097,152` HP). Total: `640 KB` = `5,242,880` bits = `10,240` Cells (`10` Banks).

### A. Bot óptimo (`Greedy Tier-Up`, `0` BIOS Chips)

| Tramo | Requisito | `unlockCost` | Sector / KB al salir | Duración del tramo | Tiempo acumulado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. `Bit` → `Cell`** | `>= 1` Chip (`16` Cells) | `15,000` | Sector `21` (`1.3 KB`) | **3.15 min** | **3.15 min** |
| **2. `Cell` → `Chip`** | `>= 1` Bank (`1,024` Cells) | `900,000` | Sector `1,088` (`67.9 KB`) | **10.33 min** | **13.48 min** |
| **3. `Chip` → `Bank`** | `>= 3` Banks (`3,072` Cells) | `6,000,000` | Sector `4,443` (`275.8 KB`) | **13.92 min** | **27.40 min** |
| **4. `Bank` → Victoria (`640 KB`)** | `10` Banks (`B09`) | — | Sector `10,240` (`640.0 KB`) | **9.86 min** | **37.26 min** |

### B. Jugador humano realista (`0` BIOS Chips)

| Tramo | Requisito | `unlockCost` | Sector / KB al salir | Duración del tramo | Tiempo acumulado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. `Bit` → `Cell`** | `>= 1` Chip (`16` Cells) | `15,000` | Sector `17` (`1.0 KB`) | **7.95 min** | **7.95 min** |
| **2. `Cell` → `Chip`** | `>= 1` Bank (`1,024` Cells) | `900,000` | Sector `1,034` (`64.6 KB`) | **43.08 min** | **51.03 min** |
| **3. `Chip` → `Bank`** | `>= 3` Banks (`3,072` Cells) | `6,000,000` | Sector `3,301` (`205.1 KB`) | **9.41 min** | **60.44 min** |
| **4. `Bank` → Victoria (`640 KB`)** | `10` Banks (`B09`) | — | Sector `10,240` (`640.0 KB`) | **7.60 min** | **68.04 min** (`1h 08m`) |

- **Tramo final en `Bank`**: En ambos perfiles, al entrar en `Bank` quedan entre `~5.6` y `~6.8` Banks completos por limpiar (`364`–`435 KB`), completándose de forma fluida en **7.60–9.86 min** gracias al ajuste de precios de `bankPulse` y a la corrección de vida parcial en `src/TierGrid.ts`.

---

## 3. Comparativa de Prestigio (`Reboot`)

Fórmula actual en `src/Prestige.ts`: desbloqueo en `>= 64 KB` (`sector > 1024`), `pendingChips = floor(sqrt(floor(ramKb)))` y multiplicador permanente `1 + points × 0.04` (`+4 %` de Cycles por BIOS Chip). Los logros ya desbloqueados no vuelven a pagar recompensa en el segundo run.

### Bot óptimo (`Greedy Tier-Up`)

| Estrategia | BIOS Chips | Multiplicador | Run 1 | Run 2 | Tiempo total | Diferencia vs `0` Reboot |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Run sin Reboot (`0 → 640 KB`)** | `0` | `1.00×` | `37.26 min` | — | **37.26 min** | — |
| **1 Reboot @ `64 KB`** *(óptimo relativo)* | `8` | `1.32×` | `13.10 min` | `32.93 min` | **46.03 min** | `+8.77 min` |
| **1 Reboot @ `128 KB`** | `11` | `1.44×` | `20.34 min` | `30.69 min` | **51.03 min** | `+13.77 min` |
| **1 Reboot @ `192 KB`** | `13` | `1.52×` | `24.10 min` | `31.25 min` | **55.35 min** | `+18.09 min` |
| **1 Reboot @ `256 KB`** | `16` | `1.64×` | `27.08 min` | `28.42 min` | **55.50 min** | `+18.23 min` |

### Jugador humano realista

| Estrategia | BIOS Chips | Multiplicador | Run 1 | Run 2 | Tiempo total | Diferencia vs `0` Reboot |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Run sin Reboot (`0 → 640 KB`)** | `0` | `1.00×` | `68.04 min` | — | **68.04 min** | — |
| **1 Reboot @ `64 KB`** *(óptimo relativo)* | `8` | `1.32×` | `50.76 min` | `63.02 min` | **113.78 min** | `+45.74 min` |
| **1 Reboot @ `128 KB`** | `11` | `1.44×` | `56.93 min` | `62.87 min` | **119.80 min** | `+51.75 min` |
| **1 Reboot @ `192 KB`** | `13` | `1.52×` | `60.33 min` | `62.87 min` | **123.20 min** | `+55.16 min` |
| **1 Reboot @ `256 KB`** | `16` | `1.64×` | `63.03 min` | `62.24 min` | **125.27 min** | `+57.23 min` |

- **Conclusión de Prestigio**: En `v0.28.3`, hacer **1 Reboot intermedio nunca reduce el tiempo total** hasta `640 KB` en la primera partida (el mejor candidato es `64 KB` / `8` Chips, pero añade `+8.77 min` al bot y `+45.74 min` al jugador humano). El motivo es doble: un `+32 %` a `+64 %` en Cycles no recorta suficientes minutos del Run 2 como para amortizar el Run 1, y los logros ya cobrados no se repiten. `Reboot` funciona bien como sistema de **rejugabilidad post-victoria** (tras `640 KB` otorga `25` Chips = `2.00×`), no como paso intermedio obligatorio.

---

## 4. Diagnóstico hacia `v1.0.0`

### Tabla resumen comparativa (`0` Reboot)

| Capa | Bot óptimo (`Greedy Tier-Up`) | Jugador humano realista | Diagnóstico de ritmo (`<2 min` o `>15–20 min`) |
| :--- | :--- | :--- | :--- |
| **`Bit` → `Cell`** | `3.15 min` | `7.95 min` | Saludable (`2–8 min`) |
| **`Cell` → `Chip`** | `10.33 min` | **43.08 min** | **Cuello de botella en humano (`>20 min`)** |
| **`Chip` → `Bank`** | `13.92 min` | `9.41 min` | Saludable (`9–14 min`) |
| **`Bank` → `640 KB`** | `9.86 min` | `7.60 min` | Saludable (`7–10 min`) |
| **Total (`640 KB`)** | **37.26 min** | **68.04 min** (`1h 08m`) | **Cumple el objetivo de `60–90 min`** |

### Hallazgos clave para `v1.0.0`
1. **El objetivo global de `60–90 minutos` se cumple**: Una partida humana realista sin Reboot termina en **~68 min** (`1h 08m`), mientras que una ruta óptima tarda **~37 min** (frente a los `102.9 min` de la versión anterior). Ninguna capa se pasa demasiado rápido (`<2 min`).
2. **Único cuello de botella detectado — Capa `Cell` en perfil humano (`43.08 min`, `63 %` del run)**:
   - Aunque el bot atraviesa `Cell` en `10.33 min` optimizando `extraCellPulse` y `cellPulseDamage`, un jugador humano que compra de forma variada cada `~22 s` (gastando también en `cellPulseSize` / `cellPulseSpeed` antes de multiplicar pulsos) tarda demasiado en limpiar las `1,008` Cells de `Bank 00` y acumular `900,000` Cycles.
   - *Palanca recomendada si se quiere repartir mejor ese tiempo hacia `v1.0.0`*: subir ligeramente el daño base o `damagePerLevel` de `CELL_ARCHITECTURE` (p. ej. `damage: 180`–`200` o `extraCellPulse.basePrice: 1,500`) y, si se desea mantener el total en `~65–70 min`, compensar subiendo ligeramente `BANK_ARCHITECTURE.unlockCost` (p. ej. `7.5M`–`8M`) para trasladar ~10–15 min de `Cell` hacia `Chip`/`Bank`.
