// Every user-facing string lives here. config.ts keeps only data.
// `en` is the base schema; `es` must match it key for key (TypeScript
// reports any missing or unknown key), so no text can be left untranslated.

export type Locale = 'en' | 'es';

const en = {
  meta: {
    title: '640K Enough',
    version: 'v{version}',
  },
  canvas: {
    sectorAria: 'Memory sector. Click a bit to break it.',
  },
  header: {
    tagline: '"640K ought to be enough for anybody." Free every bit.',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
  },
  language: {
    group: 'Language',
    en: 'EN',
    es: 'ES',
    enAria: 'Switch to English',
    esAria: 'Switch to Spanish',
  },
  hud: {
    region: 'Game status',
    currentChip: 'Current Chip',
    currentBank: 'Current Bank',
    location: 'Location',
    ramCleared: 'RAM cleared',
    cpuCycles: 'CPU Cycles',
    chipProgressAria: 'Current chip progress',
    bankProgressAria: 'Current bank progress',
    openMapAria: 'Open memory map',
    shortPath: 'B{bank} › C{chip} › CELL {cell}',
    locationIndex: 'Cell {cell} / {total}',
    ramValue: '{used} / 640 KB',
  },
  shop: {
    tab: 'Shop',
    title: 'Shop',
    pricesNote: 'Prices in CPU Cycles.',
    savedNote: 'Your game is saved automatically.',
    reset: 'Reset game',
    resetConfirm: 'Click again to erase all',
    level: 'Lv {level}',
    max: 'MAX',
    groups: {
      general: 'General',
      normal: 'Normal',
      blast: 'Blast',
      piercing: 'Piercing',
    },
  },
  achievements: {
    tab: 'Awards',
    title: 'Achievements',
    note: 'Unlocked achievements pay CPU Cycles automatically.',
    sidebarAria: 'Sidebar',
    unlocked: 'Unlocked',
    locked: 'Locked',
    toastKicker: 'Achievement unlocked',
    toastReward: '+{reward} CPU Cycles',
    categories: {
      memory: 'Memory Milestones',
      shields: 'Shields & Pins',
      pulses: 'Pulses & Upgrades',
      cycles: 'CPU Cycles',
    },
    items: {
      firstBit: { name: 'First Bit', description: 'Destroy your first bit.' },
      firstByte: { name: 'First Byte', description: 'Destroy 8 bits in total.' },
      cellCleared: { name: 'Cell Cleared', description: 'Clear your first Cell (64 Bytes).' },
      kilobyteClub: { name: 'Kilobyte Club', description: 'Clear your first Chip (1 KB).' },
      memoryBank: { name: 'Memory Bank', description: 'Clear your first Bank (64 KB).' },
      halfwayThere: { name: 'Halfway There', description: 'Reach 320 KB of cleared memory.' },
      enoughForAnybody: { name: 'Enough For Anybody', description: 'Clear the entire 640 KB System.' },
      looseScrew: { name: 'Loose Screw', description: 'Knock off your first Pin from a Shield.' },
      unscrewed: { name: 'Unscrewed', description: 'Break your first full Shield plate.' },
      heavyDuty: { name: 'Heavy Duty', description: 'Break 25 Shield plates.' },
      demolitionExpert: { name: 'Demolition Expert', description: 'Break 100 Shield plates.' },
      secondPulse: { name: 'Second Pulse', description: 'Buy your second pulse in the Shop.' },
      swarm: { name: 'Swarm', description: 'Have 10 pulses bouncing at the same time.' },
      overclocked: { name: 'Overclocked', description: 'Have 50 pulses bouncing at the same time.' },
      fullSpec: { name: 'Full Spec', description: 'Buy at least one of every upgrade.' },
      pocketChange: { name: 'Pocket Change', description: 'Earn 1,000 total CPU Cycles.' },
      processorPower: { name: 'Processor Power', description: 'Earn 50,000 total CPU Cycles.' },
      megaHertz: { name: 'Mega Hertz', description: 'Earn 1,000,000 total CPU Cycles.' },
      gigaHertz: { name: 'Giga Hertz', description: 'Earn 10,000,000 total CPU Cycles.' },
    },
  },
  upgrades: {
    extraPulse: { name: 'Extra Pulse', description: 'One more pulse' },
    explosivePulse: { name: 'Blast Pulse', description: 'Unlocks blast pulses' },
    clickSize: { name: 'Click Size', description: 'Bigger click' },
    clickBonus: { name: 'Click Bonus', description: '+1 per click bit' },
    normalPulseDamage: { name: 'Normal Damage', description: '+1 normal pulse damage' },
    normalPulseSpeed: { name: 'Normal Speed', description: '+10% normal pulse speed' },
    normalPulseSize: { name: 'Normal Size', description: '+1 normal pulse size' },
    explosivePulseDamage: { name: 'Blast Damage', description: '+1 blast pulse damage' },
    explosivePulseSpeed: { name: 'Blast Speed', description: '+10% blast pulse speed' },
    explosivePulseSize: { name: 'Blast Size', description: '+1 blast pulse size' },
    piercingPulseDamage: { name: 'Piercing Damage', description: '+1 piercing pulse damage' },
    piercingPulseSpeed: { name: 'Piercing Speed', description: '+10% piercing pulse speed' },
    piercingPulseSize: { name: 'Piercing Size', description: '+1 piercing pulse size' },
  },
  temporaries: {
    title: 'Temporaries',
    note: 'Lasts until the current Cell is cleared.',
    autoBuy: 'Auto-buy',
    piercingPulse: { name: 'Piercing Pulse', description: 'One piercing pulse for this Cell' },
  },
  tips: {
    label: 'TIP',
    close: 'Close',
    closeAria: 'Close tip',
    bits: "Click bits to break them manually. Green '1's give 3x more CPU Cycles than '0's.",
    shield: 'Steel Shields block pulses. Hit them to knock off all Pins, then hit once more to drop the plate.',
    protected: 'Bits with steel frames take multiple hits (one pip per hit) and pay multiplied rewards.',
    map: 'Click the LOCATION card in the top HUD to open the 640K RAM Map and inspect your progress.',
  },
  map: {
    title: '640K RAM Map',
    breadcrumbsAria: 'Memory map location',
    close: 'Close',
    hint: 'Left-click to zoom in. Right-click to zoom out. Click the active Cell to return to play.',
    system: 'System',
    banks: 'Banks',
    chips: 'Chips',
    cells: 'Cells',
    bankLabel: 'Bank {n}',
    chipLabel: 'Chip {n}',
    cellLabel: 'Cell {n}',
    systemAria: 'System view: {total} Cells',
    activeCellAria: 'Active Cell. Return to play.',
    youAreHere: 'YOU ARE HERE',
    stats: '{destroyed} / 512 bits cleared in this Cell · Cell {cell} of {total}',
  },
  intro: {
    title: 'System Intro',
    start: 'START SYSTEM',
    avatarAria: 'Pixel portrait of an 80s engineer',
    text: "In 1981, 64 KB was standard, and 640 KB felt like magic. The rumor says: '640K ought to be enough for anybody.' Well, it wasn't. Prove them wrong and wipe every last bit of this 640 KB memory!",
  },
  help: {
    openAria: 'Open help',
    title: 'How to Play',
    close: 'CLOSE',
    objectiveTitle: 'OBJECTIVE',
    objective: 'Clear all 640 KB of memory across 10,240 sectors.',
    bitsTitle: 'BITS',
    bits: "Click bits to break them. '0' pays 1 CPU Cycle and '1' pays 3. Protected bits have armor and need several hits. Shields block pulses: break their Pins to drop the plate.",
    pulsesTitle: 'PULSES',
    pulses: 'Your pulses bounce on their own. Buy more in the Shop. Blast pulses hit a 3x3 area, and temporary Piercing pulses pass through bits. You can also click bits yourself.',
    progressTitle: 'OFFLINE & REBOOT',
    progress: 'Progress continues while you are away. Clear 64 KB to Reboot and earn BIOS Chips: each one adds +4% CPU Cycles forever.',
    extras: 'The LOCATION card opens the 640K RAM Map. Achievements live in the sidebar.',
  },
  title: {
    badge: 'EST. 1981 // 640 KB',
    heading: '640K ENOUGH',
    subtitle: '"Ought to be enough for anybody."',
    bestRecord: 'BEST RECORD',
    furthestSector: 'FURTHEST SECTOR',
    continue: 'CONTINUE GAME',
    newGame: 'NEW GAME',
    newGameConfirm: 'Click again to erase all',
    createdBy: 'Created by',
    github: 'Star on GitHub',
    logoAria: 'Darellanodev logo',
    emptyLocation: 'B00 › C00 › CELL 00',
    recordRam: '{ram} / {total} KB ({percent}%)',
  },
  offline: {
    kicker: 'SYSTEM LOG',
    title: 'WHILE YOU WERE OUT',
    elapsed: 'TIME AWAY',
    maxReached: 'max time reached',
    bits: 'BITS CLEARED',
    sectors: 'SECTORS CLEARED',
    cycles: 'CPU CYCLES EARNED',
    collect: 'COLLECT',
  },
  prestige: {
    tab: 'System',
    title: 'System',
    note: 'Reboot this run to earn BIOS Chips. Each chip adds +4% CPU Cycles forever.',
    locked: 'Locked. Clear Bank 00 (64 KB) to unlock Reboot.',
    progress: '{ram} / {total} KB',
    pending: 'BIOS CHIPS NOW',
    chips: 'BIOS CHIPS',
    reboots: 'REBOOTS',
    multiplier: 'CYCLE BONUS',
    reboot: 'REBOOT',
    dialogTitle: 'REBOOT SYSTEM?',
    resetsHeading: 'The run resets:',
    resetSector: 'Back to sector 1',
    resetCycles: 'CPU Cycles to 0',
    resetShop: 'All shop upgrades to level 0',
    resetTemporary: 'Temporary and blast pulses removed',
    resetPiercing: 'Piercing locked, auto-buy off',
    keepHeading: 'You keep:',
    keepChips: 'BIOS Chips and your cycle bonus',
    keepAchievements: 'Achievements and counters',
    keepBest: 'Best record, tips and settings',
    earnNow: 'CHIPS EARNED NOW',
    total: 'TOTAL CHIPS',
    newMultiplier: 'NEW CYCLE BONUS',
    cancel: 'CANCEL',
    confirm: 'REBOOT',
  },
  debug: {
    mode: 'DEBUG MODE',
    title: 'DEBUG TOOLS',
    cycles: '+100K CPU CYCLES',
    clearCell: 'CLEAR CELL',
    bank: '+64 KB (1,024 SECTORS)',
    offline: 'SIMULATE 10M OFFLINE',
    chips: '+10 BIOS CHIPS',
  },
};

export type Messages = typeof en;

const es: Messages = {
  meta: {
    title: '640K Enough',
    version: 'v{version}',
  },
  canvas: {
    sectorAria: 'Sector de memoria. Haz clic en un bit para romperlo.',
  },
  header: {
    tagline: '«640K deberían ser suficientes para cualquiera.» Libera cada bit.',
    soundOn: 'Sonido: Sí',
    soundOff: 'Sonido: No',
  },
  language: {
    group: 'Idioma',
    en: 'EN',
    es: 'ES',
    enAria: 'Cambiar a inglés',
    esAria: 'Cambiar a español',
  },
  hud: {
    region: 'Estado de la partida',
    currentChip: 'Chip actual',
    currentBank: 'Banco actual',
    location: 'Ubicación',
    ramCleared: 'RAM liberada',
    cpuCycles: 'Ciclos de CPU',
    chipProgressAria: 'Progreso del chip actual',
    bankProgressAria: 'Progreso del banco actual',
    openMapAria: 'Abrir mapa de memoria',
    shortPath: 'B{bank} › C{chip} › CELDA {cell}',
    locationIndex: 'Celda {cell} / {total}',
    ramValue: '{used} / 640 KB',
  },
  shop: {
    tab: 'Tienda',
    title: 'Tienda',
    pricesNote: 'Precios en Ciclos de CPU.',
    savedNote: 'Tu partida se guarda sola.',
    reset: 'Reiniciar partida',
    resetConfirm: 'Haz clic otra vez para borrarlo todo',
    level: 'Nv {level}',
    max: 'MAX',
    groups: {
      general: 'General',
      normal: 'Normal',
      blast: 'Explosivo',
      piercing: 'Perforante',
    },
  },
  achievements: {
    tab: 'Logros',
    title: 'Logros',
    note: 'Los logros desbloqueados pagan Ciclos de CPU automáticamente.',
    sidebarAria: 'Barra lateral',
    unlocked: 'Desbloqueado',
    locked: 'Bloqueado',
    toastKicker: 'Logro desbloqueado',
    toastReward: '+{reward} Ciclos de CPU',
    categories: {
      memory: 'Hitos de memoria',
      shields: 'Escudos y Pines',
      pulses: 'Pulsos y mejoras',
      cycles: 'Ciclos de CPU',
    },
    items: {
      firstBit: { name: 'Primer Bit', description: 'Destruye tu primer bit.' },
      firstByte: { name: 'Primer Byte', description: 'Destruye 8 bits en total.' },
      cellCleared: { name: 'Celda liberada', description: 'Libera tu primera Celda (64 Bytes).' },
      kilobyteClub: { name: 'Club del Kilobyte', description: 'Libera tu primer Chip (1 KB).' },
      memoryBank: { name: 'Banco de memoria', description: 'Libera tu primer Banco (64 KB).' },
      halfwayThere: { name: 'A mitad de camino', description: 'Alcanza 320 KB de memoria liberada.' },
      enoughForAnybody: { name: 'Suficiente para cualquiera', description: 'Libera el Sistema de 640 KB completo.' },
      looseScrew: { name: 'Tornillo flojo', description: 'Suelta tu primer Pin de un Escudo.' },
      unscrewed: { name: 'Desatornillado', description: 'Rompe tu primera placa de Escudo completa.' },
      heavyDuty: { name: 'Trabajo pesado', description: 'Rompe 25 placas de Escudo.' },
      demolitionExpert: { name: 'Experto en demolición', description: 'Rompe 100 placas de Escudo.' },
      secondPulse: { name: 'Segundo Pulso', description: 'Compra tu segundo pulso en la Tienda.' },
      swarm: { name: 'Enjambre', description: 'Ten 10 pulsos rebotando a la vez.' },
      overclocked: { name: 'Overclock', description: 'Ten 50 pulsos rebotando a la vez.' },
      fullSpec: { name: 'Equipo completo', description: 'Compra al menos una mejora de cada tipo.' },
      pocketChange: { name: 'Suelto', description: 'Gana 1.000 Ciclos de CPU en total.' },
      processorPower: { name: 'Potencia del procesador', description: 'Gana 50.000 Ciclos de CPU en total.' },
      megaHertz: { name: 'Mega Hertz', description: 'Gana 1.000.000 Ciclos de CPU en total.' },
      gigaHertz: { name: 'Giga Hertz', description: 'Gana 10.000.000 Ciclos de CPU en total.' },
    },
  },
  upgrades: {
    extraPulse: { name: 'Pulso extra', description: 'Un pulso más' },
    explosivePulse: { name: 'Pulso explosivo', description: 'Desbloquea pulsos explosivos' },
    clickSize: { name: 'Tamaño del clic', description: 'Clic más grande' },
    clickBonus: { name: 'Bono de clic', description: '+1 por bit clicado' },
    normalPulseDamage: { name: 'Daño normal', description: '+1 de daño del pulso normal' },
    normalPulseSpeed: { name: 'Velocidad normal', description: '+10% de velocidad del pulso normal' },
    normalPulseSize: { name: 'Tamaño normal', description: '+1 de tamaño del pulso normal' },
    explosivePulseDamage: { name: 'Daño explosivo', description: '+1 de daño del pulso explosivo' },
    explosivePulseSpeed: { name: 'Velocidad explosiva', description: '+10% de velocidad del pulso explosivo' },
    explosivePulseSize: { name: 'Tamaño explosivo', description: '+1 de tamaño del pulso explosivo' },
    piercingPulseDamage: { name: 'Daño perforante', description: '+1 de daño del pulso perforante' },
    piercingPulseSpeed: { name: 'Velocidad perforante', description: '+10% de velocidad del pulso perforante' },
    piercingPulseSize: { name: 'Tamaño perforante', description: '+1 de tamaño del pulso perforante' },
  },
  temporaries: {
    title: 'Temporales',
    note: 'Dura hasta que se libere la Celda actual.',
    autoBuy: 'Auto-comprar',
    piercingPulse: { name: 'Pulso perforante', description: 'Un pulso perforante para esta Celda' },
  },
  tips: {
    label: 'CONSEJO',
    close: 'Cerrar',
    closeAria: 'Cerrar consejo',
    bits: 'Haz clic en los bits para romperlos a mano. Los «1» verdes dan 3 veces más Ciclos de CPU que los «0».',
    shield: 'Los Escudos de acero bloquean los pulsos. Golpéalos para soltar todos los Pines y vuelve a golpear para tirar la placa.',
    protected: 'Los bits con marco de acero aguantan varios golpes (una marca por golpe) y pagan recompensas multiplicadas.',
    map: 'Haz clic en la tarjeta UBICACIÓN del HUD superior para abrir el Mapa de RAM de 640K y revisar tu progreso.',
  },
  map: {
    title: 'Mapa de RAM de 640K',
    breadcrumbsAria: 'Ubicación en el mapa de memoria',
    close: 'Cerrar',
    hint: 'Clic izquierdo para acercar. Clic derecho para alejar. Haz clic en la Celda activa para volver al juego.',
    system: 'Sistema',
    banks: 'Bancos',
    chips: 'Chips',
    cells: 'Celdas',
    bankLabel: 'BANCO {n}',
    chipLabel: 'CHIP {n}',
    cellLabel: 'CELDA {n}',
    systemAria: 'Vista del sistema: {total} Celdas',
    activeCellAria: 'Celda activa. Vuelve al juego.',
    youAreHere: 'ESTÁS AQUÍ',
    stats: '{destroyed} / 512 bits liberados en esta Celda · Celda {cell} de {total}',
  },
  intro: {
    title: 'Introducción del sistema',
    start: 'INICIAR SISTEMA',
    avatarAria: 'Retrato pixelado de un ingeniero de los 80',
    text: 'En 1981, 64 KB era lo normal y 640 KB parecía magia. Dicen que alguien dijo: «640K deberían ser suficientes para cualquiera». Pues no lo fueron. ¡Demuéstrales que se equivocaban y borra hasta el último bit de esta memoria de 640 KB!',
  },
  help: {
    openAria: 'Abrir ayuda',
    title: 'Cómo jugar',
    close: 'CERRAR',
    objectiveTitle: 'OBJETIVO',
    objective: 'Libera los 640 KB de memoria en 10.240 sectores.',
    bitsTitle: 'BITS',
    bits: 'Haz clic en los bits para romperlos. Los «0» pagan 1 Ciclo de CPU y los «1» pagan 3. Los bits protegidos tienen armadura y aguantan varios golpes. Los Escudos bloquean los pulsos: rompe sus Pines para tirar la placa.',
    pulsesTitle: 'PULSOS',
    pulses: 'Tus pulsos rebotan solos. Compra más en la Tienda. Los explosivos golpean un área de 3x3 y los perforantes temporales atraviesan los bits. También puedes hacer clic en los bits.',
    progressTitle: 'SIN CONEXIÓN Y REBOOT',
    progress: 'El progreso sigue mientras no estás. Completa 64 KB para reiniciar y ganar BIOS Chips: cada uno suma +4% de Ciclos de CPU para siempre.',
    extras: 'La tarjeta UBICACIÓN abre el Mapa de RAM de 640K. Los logros están en la barra lateral.',
  },
  title: {
    badge: 'EST. 1981 // 640 KB',
    heading: '640K ENOUGH',
    subtitle: '«Debería ser suficiente para cualquiera.»',
    bestRecord: 'MEJOR RÉCORD',
    furthestSector: 'SECTOR MÁS LEJANO',
    continue: 'CONTINUAR PARTIDA',
    newGame: 'NUEVA PARTIDA',
    newGameConfirm: 'Haz clic otra vez para borrarlo todo',
    createdBy: 'Creado por',
    github: 'Estrella en GitHub',
    logoAria: 'Logotipo de Darellanodev',
    emptyLocation: 'B00 › C00 › CELDA 00',
    recordRam: '{ram} / {total} KB ({percent}%)',
  },
  offline: {
    kicker: 'REGISTRO DEL SISTEMA',
    title: 'MIENTRAS NO ESTABAS',
    elapsed: 'TIEMPO AUSENTE',
    maxReached: 'tiempo máximo alcanzado',
    bits: 'BITS BORRADOS',
    sectors: 'SECTORES COMPLETADOS',
    cycles: 'CICLOS DE CPU GANADOS',
    collect: 'RECOGER',
  },
  prestige: {
    tab: 'Sistema',
    title: 'Sistema',
    note: 'Reinicia esta partida para ganar BIOS Chips. Cada chip suma +4% de ciclos de CPU para siempre.',
    locked: 'Bloqueado. Completa el Banco 00 (64 KB) para desbloquear el reinicio.',
    progress: '{ram} / {total} KB',
    pending: 'BIOS CHIPS AHORA',
    chips: 'BIOS CHIPS',
    reboots: 'REINICIOS',
    multiplier: 'BONUS DE CICLOS',
    reboot: 'REBOOT DEL SISTEMA',
    dialogTitle: '¿REBOOT DEL SISTEMA?',
    resetsHeading: 'La partida se reinicia:',
    resetSector: 'Vuelta al sector 1',
    resetCycles: 'Ciclos de CPU a 0',
    resetShop: 'Mejoras de la tienda a nivel 0',
    resetTemporary: 'Pulsos temporales y de explosión eliminados',
    resetPiercing: 'Perforante bloqueado, compra automática desactivada',
    keepHeading: 'Conservas:',
    keepChips: 'BIOS Chips y tu bonus de ciclos',
    keepAchievements: 'Logros y contadores',
    keepBest: 'Mejor récord, consejos y ajustes',
    earnNow: 'CHIPS GANADOS AHORA',
    total: 'CHIPS TOTALES',
    newMultiplier: 'NUEVO BONUS DE CICLOS',
    cancel: 'CANCELAR',
    confirm: 'REBOOT DEL SISTEMA',
  },
  debug: {
    mode: 'MODO DEBUG',
    title: 'HERRAMIENTAS DEBUG',
    cycles: '+100K CICLOS DE CPU',
    clearCell: 'COMPLETAR CELDA',
    bank: '+64 KB (1.024 SECTORES)',
    offline: 'SIMULAR 10M SIN CONEXIÓN',
    chips: '+10 BIOS CHIPS',
  },
};

export const dictionaries: Record<Locale, Messages> = { en, es };

let activeLocale: Locale = 'en';

export function getLocale(): Locale {
  return activeLocale;
}

export function setLocale(locale: Locale): void {
  activeLocale = locale;
}

export function detectLocale(): Locale {
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
  }
  return 'en';
}

export function messages(): Messages {
  return dictionaries[activeLocale];
}

// Fills results like `{n}` or `{total}` in a template.
export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value === undefined ? match : String(value);
  });
}

const numberFormats = new Map<string, Intl.NumberFormat>();

// Groups numbers the way the active language does (10,240 vs 10.240).
export function formatNumber(value: number, fractionDigits = 0): string {
  const key = `${activeLocale}:${fractionDigits}`;
  let formatter = numberFormats.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(activeLocale === 'es' ? 'es-ES' : 'en-US', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    numberFormats.set(key, formatter);
  }
  return formatter.format(value);
}
