import type { EraJump } from '../types';

export const MIN_YEAR = -500;
export const MAX_YEAR = 1949;
export const INITIAL_YEAR = 1520;

export const ERA_JUMPS: EraJump[] = [
  { id: 'ancient', label: 'Sibi', year: -200, subtitle: 'Madhyamika (Nagari) Republic' },
  { id: 'guhila', label: 'Guhila', year: 734, subtitle: 'Bapa Rawal & Chittorgarh' },
  { id: 'kumbha', label: 'Kumbha', year: 1458, subtitle: 'Kumbhalgarh & Founding of Jodhpur' },
  { id: 'sanga', label: 'Sanga', year: 1520, subtitle: 'Mewar Apex & Rajput Confederacy' },
  { id: 'pratap', label: 'Pratap', year: 1576, subtitle: 'Battle of Haldighati' },
  { id: 'treaty-1615', label: '1615', year: 1615, subtitle: 'Treaty of Gogunda & Restoration' },
  { id: 'jaipur', label: 'Jaipur', year: 1727, subtitle: 'Sawai Jai Singh II Founds Jaipur' },
  { id: '1949', label: '1949', year: 1949, subtitle: 'Integration of Greater Rajasthan' },
];

export const TIMELINE_TICKS = [-500, 1, 566, 734, 1156, 1326, 1526, 1727, 1949];

export const MOBILE_TIMELINE_TICKS = new Set([-500, 566, 1156, 1526, 1949]);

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
  if (year < 550) return 20;
  if (year < 1200) return 10;
  if (year < 1450) return 5;
  return 1;
}

export function getPlaybackStep(year: number, speed: number): number {
  if (year < 550) return 15 * speed;
  if (year < 1200) return 10 * speed;
  if (year < 1450) return 4 * speed;
  return 1 * speed;
}

export function isEventNearYear(eventYear: number, currentYear: number): boolean {
  const diff = Math.abs(eventYear - currentYear);
  if (currentYear < 550) return diff <= 55;
  if (currentYear < 1200) return diff <= 35;
  if (currentYear < 1450) return diff <= 15;
  return diff <= 4;
}

export function getPeriodLabel(year: number): { era: string; context: string } {
  if (year < -150) {
    return {
      era: 'Ancient Janapadas',
      context: 'Sibi (Madhyamika), Matsya & early republics',
    };
  }
  if (year < 320) {
    return {
      era: 'Post-Mauryan Frontier',
      context: 'Early republics & Western Kshatrapa borderlands',
    };
  }
  if (year < 566) {
    return {
      era: 'Gupta & Classical Era',
      context: 'Imperial frontier & early Aravalli polities',
    };
  }
  if (year < 734) {
    return {
      era: 'Early Guhila Era',
      context: 'Nagda, Samoli & Bhomat inscriptions',
    };
  }
  if (year < 1150) {
    return {
      era: 'Early Medieval Rajputana',
      context: 'Guhilas of Mewar, Chauhans & Pratiharas',
    };
  }
  if (year < 1303) {
    return {
      era: 'Age of the Kingdoms',
      context: 'Mewar, Jaisalmer, Amber, Vagad & Marwar',
    };
  }
  if (year < 1326) {
    return {
      era: 'Khalji & Sonigara Chittor',
      context: 'Alauddin Khalji, Khizr Khan & Maldeo Sonigara',
    };
  }
  if (year < 1433) {
    return {
      era: 'Sisodia Restoration',
      context: 'Hammir, Kheta, Lakha, Mokal & Mandore',
    };
  }
  if (year < 1509) {
    return {
      era: 'Kumbha, Jodha & Bika',
      context: 'Kumbhalgarh, Jodhpur, Bikaner & Sirohi',
    };
  }
  if (year < 1529) {
    return {
      era: 'Maharana Sanga Peak',
      context: 'Rajput confederacy & Battle of Khanwa',
    };
  }
  if (year < 1586) {
    return {
      era: 'Mewar Resistance',
      context: 'Udai Singh II, Udaipur, Haldighati & Dewair',
    };
  }
  if (year < 1615) {
    return {
      era: 'Chavand & Amar Singh I',
      context: 'Recovery of Mewar & Mughal campaigns',
    };
  }
  if (year < 1727) {
    return {
      era: 'Post-Treaty Rajputana',
      context: 'Treaty of 1615, Kota creation & autonomous states',
    };
  }
  if (year < 1818) {
    return {
      era: 'Jaipur & 18th c. Shifts',
      context: 'Sawai Jai Singh II & Maratha pressures',
    };
  }
  if (year < 1947) {
    return {
      era: 'Rajputana Princely States',
      context: 'Treaties of 1818 & British Rajputana Agency',
    };
  }
  if (year < 1949) {
    return {
      era: 'Independence & Accession',
      context: 'Phased unions leading to Rajasthan',
    };
  }
  return {
    era: 'Greater Rajasthan',
    context: 'Rajputana states integrated · 30 March 1949',
  };
}

export const TERRITORY_TYPE_LABELS: Record<string, string> = {
  civilization: 'Civilization / Culture',
  empire: 'Context Empire',
  confederacy: 'Context Confederacy',
  sultanate: 'Context Sultanate',
  kingdom: 'Rajputana Kingdom',
  colonial: 'Colonial Context',
};

export const EVENT_TYPE_LABELS: Record<string, string> = {
  battle: 'Battle',
  treaty: 'Treaty & Shift',
  founding: 'Founding / Milestone',
  uprising: 'Uprising',
  turning_point: 'Turning Point',
  independence: 'Integration / Independence',
};
