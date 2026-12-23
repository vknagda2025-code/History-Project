import type { EraJump } from '../types';

export const MIN_YEAR = -1800;
export const MAX_YEAR = 1947;
export const INITIAL_YEAR = -1800;

export const ERA_JUMPS: EraJump[] = [
  { id: 'vedic', label: 'Vedic', year: -1500, subtitle: 'Early Vedic & Late Harappan' },
  { id: 'maurya', label: 'Maurya', year: -261, subtitle: 'Ashoka & Battle of Kalinga' },
  { id: 'gupta', label: 'Gupta', year: 400, subtitle: 'Classical Golden Age' },
  { id: 'chola', label: 'Chola', year: 1025, subtitle: 'Rajendra Chola Zenith' },
  { id: 'mughal', label: 'Mughal', year: 1556, subtitle: 'Accession of Akbar' },
  { id: 'maratha', label: 'Maratha', year: 1758, subtitle: 'Height of Peshwa Expansion' },
  { id: 'british', label: 'Raj', year: 1858, subtitle: 'British Crown Rule Begins' },
  { id: '1947', label: '1947', year: 1947, subtitle: 'Independence & Partition' },
];

export const TIMELINE_TICKS = [-1800, -1000, -322, 320, 750, 1206, 1526, 1947];

export const MOBILE_TIMELINE_TICKS = new Set([-1800, -322, 320, 1206, 1947]);

export function formatYear(year: number): string {
  if (year < 0) return `${Math.abs(year)} BCE`;
  if (year === 0) return '1 BCE';
  return `${year} CE`;
}

export function formatYearShort(year: number): string {
  if (year < 0) return `${Math.abs(year)} BCE`;
  if (year === 0) return '1 BCE';
  return String(year);
}

export function normalizeYear(year: number): number {
  const clamped = Math.min(MAX_YEAR, Math.max(MIN_YEAR, Math.round(year)));
  return clamped === 0 ? 1 : clamped;
}

export function stepYear(year: number, delta: number): number {
  let next = year + delta;
  if (year < 0 && next >= 0) next += 1;
  if (year > 0 && next <= 0) next -= 1;
  if (next === 0) next = delta >= 0 ? 1 : -1;
  return Math.min(MAX_YEAR, Math.max(MIN_YEAR, next));
}

export function getManualStepSize(year: number): number {
  if (year < -600) return 25;
  if (year < 1200) return 10;
  if (year < 1500) return 5;
  return 1;
}

export function getPlaybackStep(year: number, speed: number): number {
  if (year < -600) return 20 * speed;
  if (year < 1200) return 12 * speed;
  if (year < 1500) return 4 * speed;
  return 1 * speed;
}

export function isEventNearYear(eventYear: number, currentYear: number): boolean {
  const diff = Math.abs(eventYear - currentYear);
  if (currentYear < -600) return diff <= 75;
  if (currentYear < 1200) return diff <= 45;
  if (currentYear < 1500) return diff <= 15;
  return diff <= 3;
}

export function getPeriodLabel(year: number): { era: string; context: string } {
  if (year < -1500) {
    return {
      era: 'Late Harappan Age',
      context: 'Post-urban Indus & Gujarat settlements',
    };
  }
  if (year < -1000) {
    return {
      era: 'Early Vedic Period',
      context: 'Sapta Sindhu & Rigvedic tribes',
    };
  }
  if (year < -600) {
    return {
      era: 'Later Vedic Age',
      context: 'Kuru–Panchala & Gangetic kingdoms',
    };
  }
  if (year < -322) {
    return {
      era: 'Mahajanapada Era',
      context: 'Rise of Magadha, Buddhism & Jainism',
    };
  }
  if (year <= -185) {
    return {
      era: 'Maurya Empire',
      context: year <= -261 ? 'Age of Ashoka & Dhamma' : 'Chandragupta & Chanakya',
    };
  }
  if (year < 30) {
    return {
      era: 'Post-Mauryan Era',
      context: 'Shungas, Satavahanas & Sangam Tamil kingdoms',
    };
  }
  if (year < 320) {
    return {
      era: 'Silk Road & Classical South',
      context: 'Kushan, Satavahana & Sangam ages',
    };
  }
  if (year <= 550) {
    return {
      era: 'Gupta Golden Age',
      context: 'Classical Sanskrit, science & Ajanta art',
    };
  }
  if (year <= 749) {
    return {
      era: 'Harsha, Chalukyas & Pallavas',
      context: 'Kannauj, Badami & Mamallapuram era',
    };
  }
  if (year <= 1050) {
    return {
      era: 'Tripartite & Chola Zenith',
      context: 'Pratiharas, Palas, Rashtrakutas & Cholas',
    };
  }
  if (year < 1206) {
    return {
      era: 'Late Chola & Rajput Realms',
      context: 'Maritime Cholas, Mewar & northern kingdoms',
    };
  }
  if (year < 1336) {
    return {
      era: 'Delhi Sultanate Era',
      context: 'Mamluk, Khalji & early Tughlaq dynasties',
    };
  }
  if (year < 1526) {
    return {
      era: 'Vijayanagara & Sultanates',
      context: 'Bahmani, Mewar (Rana Kumbha) & Lodi Delhi',
    };
  }
  if (year < 1556) {
    return {
      era: 'Early Mughal Era',
      context: 'Babur, Humayun & Rana Sanga’s Mewar',
    };
  }
  if (year <= 1605) {
    return {
      era: 'Mughal Zenith',
      context: 'Akbar the Great & Maharana Pratap',
    };
  }
  if (year <= 1658) {
    return {
      era: 'Classical Mughal Age',
      context: 'Jahangir & Shah Jahan · Deccan contest',
    };
  }
  if (year <= 1673) {
    return {
      era: 'Late Mughal Expansion',
      context: 'Early reign of Aurangzeb Alamgir',
    };
  }
  if (year <= 1707) {
    return {
      era: 'Mughal–Maratha Wars',
      context: 'Imperial apex & rise of Swarajya',
    };
  }
  if (year <= 1756) {
    return {
      era: 'Rise of the Marathas',
      context: 'Peshwa expansion & Mughal fragmentation',
    };
  }
  if (year <= 1761) {
    return {
      era: 'Maratha Zenith & Plassey',
      context: 'Subcontinental turning point',
    };
  }
  if (year <= 1798) {
    return {
      era: 'Age of Transition',
      context: 'Maratha Confederacy & Company foothold',
    };
  }
  if (year <= 1817) {
    return {
      era: 'Company Expansion',
      context: 'Anglo-Mysore & Anglo-Maratha wars',
    };
  }
  if (year <= 1856) {
    return {
      era: 'Company Paramountcy',
      context: 'East India Company supremacy',
    };
  }
  if (year === 1857) {
    return {
      era: 'The Great Uprising',
      context: 'Indian Rebellion of 1857',
    };
  }
  if (year < 1930) {
    return {
      era: 'British Raj',
      context: 'Crown rule & princely states',
    };
  }
  if (year < 1947) {
    return {
      era: 'Independence Struggle',
      context: 'Civil Disobedience & Quit India',
    };
  }
  return {
    era: 'Independence & Partition',
    context: 'End of the Raj · 15 August 1947',
  };
}

export const TERRITORY_TYPE_LABELS: Record<string, string> = {
  civilization: 'Civilization / Culture',
  empire: 'Empire',
  confederacy: 'Confederacy',
  sultanate: 'Sultanate',
  kingdom: 'Kingdom',
  colonial: 'Colonial Rule',
};

export const EVENT_TYPE_LABELS: Record<string, string> = {
  battle: 'Battle',
  treaty: 'Treaty & Shift',
  founding: 'Founding / Milestone',
  uprising: 'Uprising',
  turning_point: 'Turning Point',
  independence: 'Independence',
};
