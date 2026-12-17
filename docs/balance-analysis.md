# Análisis de Balance y Tiempos por Capa — Estrategia "Greedy Tier-Up"

Simulación ejecutada con la lógica real de `src/config.ts`, `src/Grid.ts`, `src/TierGrid.ts`, `src/Pulse.ts`, `src/Shop.ts` y `src/Achievements.ts` (física de colisiones en tiempo real con `dt = 0.05s`, promedio de 5 semillas deterministas).

## Condiciones simuladas
- **Partida inicial estándar**: 0 clics manuales (`CLICK_DAMAGE` no usado) y 0 BIOS Chips (`cycleMultiplier = 1`).
- **Política "Greedy Tier-Up"**:
  - Mientras no se cumple el requisito de unidades limpiadas (`chipsCleared` / `banksCleared`) de la siguiente arquitectura, se compran mejoras de la capa actual maximizando `ΔDPS / precio`.
  - En cuanto se alcanza el requisito de unidades, se detiene todo gasto y se ahorra el 100 % de los Cycles hasta alcanzar `unlockCost`, comprando el salto de arquitectura en el primer segundo posible.
  - En la capa final (`Bank`), se compran mejoras solo si su retorno estimado en Cycles supera su coste antes de completar los 640 KB.

---

## 1. Resumen de tiempos por capa (Tabla principal)

> Referencia de escala: 1 Sector (Cell) = `512` bits (`~2,048` HP medios desde el sector 100); 1 Chip = `16` Cells (`~32,768` HP); 1 Bank = `64` Chips = `1,024` Cells (`~2,097,152` HP).

| Tramo | Requisito de unidades | Coste del salto (`unlockCost`) | Vida media del bloque vs. daño base del pulso | Sector / unidad al saltar | Tiempo del tramo | Tiempo total acumulado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. `Bit` → `Cell`** | `>= 1 Chip` (`16` Cells) | `15,000` Cycles (`unlockCycles: 12,000`) | `~1.34 HP/bit` (s1–16) vs. **`1` dmg** (`1.34` golpes/bit) | Sector `22` (`1.38` Chips) | **~3.7 min** | **~3.7 min** |
| **2. `Cell` → `Chip`** | `>= 1 Bank` (`1,024` Cells) | `1,500,000` Cycles (`unlockCycles: 1,200,000`) | `~2,048 HP/Cell` (s100+) vs. **`60` dmg** (`34.1` golpes/Cell) | Sector `1,234` (`1.20` Banks) | **~32.3 min** | **~36.0 min** |
| **3. `Chip` → `Bank`** | `>= 3 Banks` (`3,072` Cells) | `30,000,000` Cycles (`unlockCycles: 25,000,000`) | `~32,768 HP/Chip` vs. **`1,200` dmg** (`27.3` golpes/Chip) | Sector `10,201` (`9.96` Banks) | **~51.9 min** | **~87.9 min** |
| **4. `Bank` → Victoria (`640 KB`)** | `10` Banks totales (`B09`) | — | `~2,097,152 HP/Bank` vs. **`16,000` dmg** (`131.1` golpes/Bank) | Sector `10,240` (`10` Banks) | **~15.0 min** | **~102.9 min** (`1h 43m`) |

### Desglose de tiempo activo vs. ahorro en cada salto
- **Capa 1 (`Bit`)**: alcanza `1 Chip` en **~3.1 min** y ahorra **~0.6 min** adicionales hasta llegar a `15,000` Cycles (sector `22`).
- **Capa 2 (`Cell`)**: alcanza `1 Bank` en **~28.2 min** dentro de la capa (`32.0 min` acumulados) y ahorra **~4.0 min** extra hasta `1,500,000` Cycles (sector `1,234`).
- **Capa 3 (`Chip`)**: alcanza `3 Banks` en **~17.9 min** dentro de la capa (`53.9 min` acumulados), **pero pasa ~34.0 min ahorrando sin poder mejorar** hasta alcanzar `30,000,000` Cycles en el sector `~10,201` (Bank 9).
- **Capa 4 (`Bank`)**: entra cuando ya queda menos de medio Bank (`~39` sectores de `B09`), completándolo en **~15.0 min** con el pulso base (`16,000` dmg).

---

## 2. Datos técnicos usados (`src/config.ts`)

### Arquitecturas, bloques y pulsos base

| Capa | Tablero | Unidades por tablero | Sectores por unidad | HP medio / bloque (s100+) | Recompensa media / bloque | Pulso base (`damage` / `speed` / `radius`) | Salto (`unlockCycles` / `unlockCost`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`bit`** | `32 × 24` | `512` bits | `1` (parcial) | `4.0` HP (`1` en s1–2) | `8.0` Cycles (`2 × HP`) | `1` dmg / `420` px/s / `6` px | — |
| **`cell`** | `4 × 4` | `16` Cells | `1` | `2,048` HP | `4,096` Cycles | `60` dmg / `320` px/s / `14` px | `12,000` / `15,000` |
| **`chip`** | `8 × 8` | `64` Chips | `16` | `32,768` HP | `65,536` Cycles | `1,200` dmg / `300` px/s / `16` px | `1,200,000` / `1,500,000` |
| **`bank`** | `5 × 2` | `10` Banks | `1,024` | `2,097,152` HP | `4,194,304` Cycles | `16,000` dmg / `280` px/s / `18` px | `25,000,000` / `30,000,000` |

> **Escudos**: `Bit` tiene `70 %` de probabilidad de 1 escudo por sector (~11 Pins de media). `Cell` y `Chip` tienen `70 %` de probabilidad de 1 escudo por tablero (`1×1` a `2×2` unidades, `1–4` Pins + 1 golpe de caída). `Bank` no tiene escudos (`shield: null`).

### Mejoras de la tienda por capa (`UPGRADES`)

| Capa | Mejora | Precio base | `growth` | Nivel máx. | Efecto por nivel |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`bit`** | `extraPulse` | `50` | `1.22` | `49` | `+1` Pulso Normal |
| **`bit`** | `normalPulseDamage` | `120` | `2.00` | `∞` | `+1` daño |
| **`bit`** | `normalPulseSpeed` | `80` | `1.90` | `15` | `+10 %` velocidad |
| **`bit`** | `normalPulseSize` | `150` | `4.30` | `6` | `+1` px radio (máx. `12`) |
| **`bit`** | `explosivePulse` | `600` | `3.20` | `5` | `+1` Blast Pulse (`3×3` al romper) |
| **`cell`** | `extraCellPulse` | `2,000` | `2.20` | `9` | `+1` Cell Pulse |
| **`cell`** | `cellPulseDamage` | `800` | `2.10` | `∞` | `+10` daño |
| **`cell`** | `cellPulseSpeed` | `600` | `1.95` | `15` | `+10 %` velocidad |
| **`cell`** | `cellPulseSize` | `900` | `4.60` | `6` | `+2` px radio (máx. `26`) |
| **`chip`** | `extraChipPulse` | `250,000` | `2.20` | `9` | `+1` Chip Pulse |
| **`chip`** | `chipPulseDamage` | `100,000` | `2.10` | `∞` | `+200` daño |
| **`chip`** | `chipPulseSpeed` | `80,000` | `1.95` | `15` | `+10 %` velocidad |
| **`chip`** | `chipPulseSize` | `120,000` | `4.60` | `6` | `+2` px radio (máx. `30`) |
| **`bank`** | `extraBankPulse` | `5,000,000` | `2.20` | `9` | `+1` Bank Pulse |
| **`bank`** | `bankPulseDamage` | `2,000,000` | `2.10` | `∞` | `+2,500` daño |
| **`bank`** | `bankPulseSpeed` | `1,500,000` | `1.95` | `15` | `+10 %` velocidad |
| **`bank`** | `bankPulseSize` | `2,500,000` | `4.60` | `6` | `+2` px radio (máx. `34`) |

---

## 3. Diagnóstico de cuellos de botella

1. **Salto `Chip → Bank` desproporcionado (`unlockCost: 30,000,000`) — Cuello de botella crítico**:
   - Cada Bank completo genera `~4,194,304` Cycles. Exigir `30,000,000` Cycles obliga al jugador a generar **7.15 Bancos completos de ingresos** (más lo gastado en mejoras de `Chip`).
   - En la práctica, tras cumplir `banksCleared >= 3` en el sector `3,073`, el jugador queda atrapado **~34 minutos ahorrando sin comprar nada** mientras limpia los Bancos 3 al 9 en vista `Chip`.
   - Cuando por fin desbloquea la arquitectura `Bank`, **el 99.6 % de la memoria ya está limpia** y la capa `Bank` queda reducida a rematar unos pocos sectores de `B09`.

2. **Capa `Cell` lenta por bajo daño base (`60`) y salto caro (`1,500,000`)**:
   - Al entrar en `Cell`, un pulso base hace `60` de daño frente a Cells de `2,048` HP (`34.1` golpes por Cell), y `cellPulseDamage` solo suma `+10` (`+16.7 %` inicial, frente al `+100 %` de `normalPulseDamage`).
   - Limpiar `1,008` Cells de Bank 0 y ahorrar `1.5M` Cycles consume **~32.3 minutos** (casi un tercio de toda la partida en una sola capa).

3. **Vida completa en `B09` parcial al entrar en `Bank` (detalle de `TierGrid.ts`)**:
   - En `TierGrid.ts`, `new TierBlock(..., stats.maxHealth, ...)` asigna `this.health = maxHealth` en lugar de `stats.health`.
   - Al entrar en `Bank` en el sector `~10,201`, `B09` solo tiene `~39` sectores activos (`~123k` Cycles de recompensa), pero conserva `~2.10M` HP de un Banco entero. Con 1 solo `Bank` pulse (`16,000` dmg, ~`7,620` DPS reales sobre 1 único bloque en pantalla), destruirlo toma **~15 minutos**.

---

## 4. Propuesta de ajuste en `src/config.ts` (Aplicado en v0.28.3)

> **Estado**: Ajustes aplicados en `src/config.ts` (y descripciones en `src/i18n.ts`), junto con la corrección de vida parcial en `src/TierGrid.ts`, en la versión `0.28.3`.

Objetivo: que una primera partida óptima ("Greedy Tier-Up") dure **entre 30 y 60 minutos (~40 min)**, con progresión fluida en las 4 capas y entrando en `Bank` con **~6 Bancos completos por delante** (`B04`–`B09`).

| Constante en `src/config.ts` | Valor actual | Valor propuesto | Motivo |
| :--- | :--- | :--- | :--- |
| `CELL_ARCHITECTURE.pulse.damage` | `60` | `150` | Reduce golpes por Cell de `34.1` a `13.7` |
| `CELL_ARCHITECTURE.pulse.speed` | `320` | `360` | Agiliza el ritmo en tablero `4×4` |
| `CELL_ARCHITECTURE.damagePerLevel` | `10` | `30` | Daño por nivel significativo (`+20 %` inicial) |
| `CHIP_ARCHITECTURE.unlockCycles` | `1,200,000` | `750,000` | Desbloqueo visible antes de `1M` |
| `CHIP_ARCHITECTURE.unlockCost` | `1,500,000` | `900,000` | Evita ahorro extra tras limpiar Bank 0 |
| `CHIP_ARCHITECTURE.pulse.damage` | `1,200` | `1,800` | Reduce golpes por Chip de `27.3` a `18.2` |
| `CHIP_ARCHITECTURE.pulse.speed` | `300` | `340` | Mejor cadencia en tablero `8×8` |
| `CHIP_ARCHITECTURE.damagePerLevel` | `200` | `350` | Escala mejor con `chipPulseDamage` |
| `BANK_ARCHITECTURE.unlockCycles` | `25,000,000` | `4,800,000` | Acorde a los ingresos reales de 2 Bancos (`~8.4M`) |
| `BANK_ARCHITECTURE.unlockCost` | `30,000,000` | `6,000,000` | Permite saltar a `Bank` en Bank 4 (`~6` Bancos restantes) |
| `BANK_ARCHITECTURE.pulse.damage` | `16,000` | `24,000` | Reduce golpes por Bank de `131` a `87` |
| `BANK_ARCHITECTURE.pulse.speed` | `280` | `320` | Menos tiempo muerto entre rebotes |
| `BANK_ARCHITECTURE.damagePerLevel` | `2,500` | `4,500` | Mejora el retorno de `bankPulseDamage` |
| `extraBankPulse.basePrice` | `5,000,000` | `2,500,000` | Comprable tras gastar `6M` en el salto a `Bank` |
| `bankPulseDamage.basePrice` | `2,000,000` | `1,200,000` | Comprable tras el primer Bank en capa `Bank` |
| `bankPulseSpeed.basePrice` | `1,500,000` | `900,000` | Escala acorde a `bankPulseDamage` |
| `bankPulseSize.basePrice` | `2,500,000` | `1,400,000` | Escala acorde al resto de mejoras `Bank` |

### Resultado proyectado con la simulación (3 semillas)

| Tramo | Sector de salto | Tiempo del tramo | Tiempo acumulado |
| :--- | :--- | :--- | :--- |
| **1. `Bit` → `Cell`** | `22` | **~3.5 min** | **~3.5 min** |
| **2. `Cell` → `Chip`** | `1,088` (`1.06` Banks) | **~10.0 min** | **~13.6 min** |
| **3. `Chip` → `Bank`** | `4,341` (`4.24` Banks) | **~13.1 min** | **~26.6 min** |
| **4. `Bank` → Victoria (`640 KB`)** | `10,240` (`10` Banks) | **~13.1 min** | **~39.7 min** |
