import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectLocale,
  dictionaries,
  formatNumber,
  interpolate,
  messages,
  setLocale,
} from '../src/shared/i18n.js';

function collectKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    collectKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

afterEach(() => {
  setLocale('en');
  vi.unstubAllGlobals();
});

describe('translation catalog', () => {
  it('keeps English and Spanish in the same shape', () => {
    const enKeys = collectKeys(dictionaries.en).sort();
    const esKeys = collectKeys(dictionaries.es).sort();
    expect(esKeys).toEqual(enKeys);
  });

  it('marks a different active dictionary after setLocale', () => {
    setLocale('es');
    expect(messages().shop.tab).toBe('Tienda');
    setLocale('en');
    expect(messages().shop.tab).toBe('Shop');
  });

  it('localizes dynamic HUD architecture labels', () => {
    setLocale('en');
    expect(messages().hud.systemRam).toBe('System RAM');
    expect(messages().hud.clearedBanks).toBe('Cleared Banks');
    setLocale('es');
    expect(messages().hud.systemRam).toBe('Sistema RAM');
    expect(messages().hud.clearedBanks).toBe('Bancos limpios');
  });

  it('has debug tools strings in both languages', () => {
    setLocale('en');
    expect(messages().debug.title).toBe('DEBUG TOOLS');
    expect(messages().debug.cycles).toBe('+100K CPU CYCLES');
    expect(messages().debug.clearCell).toBe('CLEAR CELL');
    expect(messages().debug.completeChip).toBe('COMPLETE CHIP');
    expect(messages().debug.completeBank).toBe('COMPLETE BANK');
    expect(messages().debug.bank).toBe('+64 KB (1,024 CELLS)');
    expect(messages().debug.offline).toBe('SIMULATE 10M OFFLINE');
    expect(messages().debug.chips).toBe('+10 BIOS CHIPS');
    expect(messages().debug.complete).toBe('COMPLETE 640 KB');
    expect(messages().debug.mode).toBe('DEBUG MODE');
    setLocale('es');
    expect(messages().debug.title).toBe('HERRAMIENTAS DEBUG');
    expect(messages().debug.cycles).toBe('+100K CICLOS DE CPU');
    expect(messages().debug.clearCell).toBe('COMPLETAR CELDA');
    expect(messages().debug.completeChip).toBe('COMPLETAR CHIP');
    expect(messages().debug.completeBank).toBe('COMPLETAR BANCO');
    expect(messages().debug.bank).toBe('+64 KB (1.024 CELDAS)');
    expect(messages().debug.offline).toBe('SIMULAR 10M SIN CONEXIÓN');
    expect(messages().debug.chips).toBe('+10 BIOS CHIPS');
    expect(messages().debug.complete).toBe('COMPLETAR 640 KB');
    expect(messages().debug.mode).toBe('MODO DEBUG');
  });

  it('has victory modal strings in both languages', () => {
    setLocale('en');
    expect(messages().victory.kicker).toBe('SYSTEM COMPLETE');
    expect(messages().victory.title).toBe('640.0 / 640 KB CLEARED');
    expect(messages().victory.subtitle).toBe('SYSTEM MEMORY LIBERATED');
    expect(messages().victory.cells).toBe('CELLS CLEARED');
    expect(messages().victory.chips).toBe('BIOS CHIPS');
    expect(messages().victory.pendingNote).toBe('(+{pending})');
    expect(messages().victory.reboots).toBe('REBOOTS');
    expect(messages().victory.cycles).toBe('CPU CYCLES EARNED');
    expect(messages().victory.reboot).toBe('REBOOT SYSTEM');
    expect(messages().victory.titleScreen).toBe('TITLE SCREEN');
    expect(messages().victory.text.length).toBeGreaterThan(20);
    setLocale('es');
    expect(messages().victory.title).toBe('640,0 / 640 KB LIBERADOS');
    expect(messages().victory.kicker).toBe('SISTEMA COMPLETADO');
    expect(messages().victory.cells).toBe('CELDAS COMPLETADAS');
    expect(messages().victory.pendingNote).toBe('(+{pending})');
    expect(messages().victory.reboots).toBe('REINICIOS');
    expect(messages().victory.reboot).toBe('REBOOT DEL SISTEMA');
    expect(messages().victory.text.length).toBeGreaterThan(20);
  });

  it('has chip toast strings in both languages', () => {
    setLocale('en');
    expect(messages().chipToast.header).toBe('1 KB CLEARED');
    expect(messages().chipToast.title).toBe('B{bank} › CHIP {chip} VERIFIED');
    expect(messages().chipToast.bankChips).toBe('{chips} / {total} CHIPS');
    expect(messages().chipToast.bits).toBe('8,192 BITS');
    expect(messages().chipToast.next).toBe('→ B{bank} › C{chip}');
    setLocale('es');
    expect(messages().chipToast.header).toBe('1 KB LIBERADO');
    expect(messages().chipToast.title).toBe('B{bank} › CHIP {chip} VERIFICADO');
    expect(messages().chipToast.bankChips).toBe('{chips} / {total} CHIPS');
    expect(messages().chipToast.bits).toBe('8.192 BITS');
    expect(messages().chipToast.next).toBe('→ B{bank} › C{chip}');
  });

  it('has bank toast strings in both languages', () => {
    setLocale('en');
    expect(messages().bankToast.text).toBe('BANK {bank} CLEARED // 64 KB');
    setLocale('es');
    expect(messages().bankToast.text).toBe('BANCO {bank} COMPLETADO // 64 KB');
  });

  it('has help modal strings in both languages', () => {
    setLocale('en');
    expect(messages().help.title).toBe('How to Play');
    expect(messages().help.close).toBe('CLOSE');
    expect(messages().help.objectiveTitle).toBe('OBJECTIVE');
    expect(messages().help.architectureTitle).toBe('ARCHITECTURE');
    expect(messages().help.architecture).toContain('Bit to Cell, Chip and Bank');
    setLocale('es');
    expect(messages().help.title).toBe('Cómo jugar');
    expect(messages().help.close).toBe('CERRAR');
    expect(messages().help.architectureTitle).toBe('ARQUITECTURA');
    expect(messages().help.architecture).toContain('Bit a Celda, Chip y Banco');
    expect(messages().help.progressTitle).toBe('SIN CONEXIÓN Y REBOOT');
  });

  it('has single-cost architecture copy and localized achievement rewards', () => {
    setLocale('en');
    expect(messages().architecture.requirements.bank).toBe('Banks cleared: {cleared} / {required}');
    expect(messages().architecture.requirements.bank).not.toContain('Cycles');
    expect(messages().achievements.reward).toBe('+{reward} Cycles');
    setLocale('es');
    expect(messages().architecture.requirements.bank).toBe('Bancos liberados: {cleared} / {required}');
    expect(messages().architecture.requirements.bank).not.toContain('Ciclos');
    expect(messages().achievements.reward).toBe('+{reward} Ciclos');
  });

  it('uses short sidebar tab labels in both languages', () => {
    setLocale('en');
    expect(messages().shop.tab).toBe('Shop');
    expect(messages().achievements.tab).toBe('Awards');
    expect(messages().prestige.tab).toBe('System');
    setLocale('es');
    expect(messages().shop.tab).toBe('Tienda');
    expect(messages().achievements.tab).toBe('Logros');
    expect(messages().prestige.tab).toBe('Sistema');
  });
});

describe('accessible labels', () => {
  it('provides English and Spanish labels for dialog controls and sound state', () => {
    setLocale('en');
    const en = messages();
    expect(en.header.soundOnAria).toBe('Sound on. Mute sound.');
    expect(en.header.soundOffAria).toBe('Sound off. Turn sound on.');
    expect(en.map.closeAria).toBe('Close memory map');
    expect(en.intro.startAria).toBe('Start the game');
    expect(en.help.closeAria).toBe('Close help');
    expect(en.offline.collectAria).toBe('Collect offline progress');
    expect(en.prestige.cancelAria).toBe('Cancel reboot');
    expect(en.prestige.confirmAria).toBe('Confirm reboot');
    expect(en.victory.rebootAria).toBe('Reboot the system');
    expect(en.victory.titleScreenAria).toBe('Return to title screen');

    setLocale('es');
    const es = messages();
    expect(es.header.soundOnAria).toBe('Sonido activado. Silenciar sonido.');
    expect(es.header.soundOffAria).toBe('Sonido desactivado. Activar sonido.');
    expect(es.map.closeAria).toBe('Cerrar mapa de memoria');
    expect(es.intro.startAria).toBe('Empezar la partida');
    expect(es.help.closeAria).toBe('Cerrar ayuda');
    expect(es.offline.collectAria).toBe('Recoger progreso sin conexión');
    expect(es.prestige.cancelAria).toBe('Cancelar reinicio');
    expect(es.prestige.confirmAria).toBe('Confirmar reinicio');
    expect(es.victory.rebootAria).toBe('Reiniciar el sistema');
    expect(es.victory.titleScreenAria).toBe('Volver a la pantalla de título');
  });
});

describe('interpolate', () => {
  it('replaces placeholders', () => {
    expect(interpolate('B{bank} › C{chip} › CELL {cell}', { bank: '00', chip: '01', cell: '02' })).toBe(
      'B00 › C01 › CELL 02',
    );
  });

  it('keeps word order from the template', () => {
    expect(interpolate('Cell {cell} / {total}', { total: '10', cell: '1' })).toBe('Cell 1 / 10');
  });

  it('leaves unknown placeholders untouched', () => {
    expect(interpolate('Hi {name}', {})).toBe('Hi {name}');
  });
});

describe('detectLocale', () => {
  it('picks Spanish when the browser language starts with es', () => {
    vi.stubGlobal('navigator', { language: 'es-ES' });
    expect(detectLocale()).toBe('es');
  });

  it('picks English for other languages', () => {
    vi.stubGlobal('navigator', { language: 'en-US' });
    expect(detectLocale()).toBe('en');
  });
});

describe('formatNumber', () => {
  it('groups thousands per locale', () => {
    setLocale('en');
    expect(formatNumber(10240)).toBe('10,240');
    setLocale('es');
    expect(formatNumber(10240)).toBe('10.240');
  });

  it('uses the locale decimal separator', () => {
    setLocale('en');
    expect(formatNumber(56.2, 1)).toBe('56.2');
    setLocale('es');
    expect(formatNumber(56.2, 1)).toBe('56,2');
  });
});
