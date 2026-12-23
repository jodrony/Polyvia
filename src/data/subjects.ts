export type SubjectId = 'drawing' | 'materials' | 'som' | 'mfg1' | 'thermal';

export interface Subject {
  id: SubjectId;
  code: string;
  name: string;
  shortName: string;
  aliases: string[];
  tintBgVar: string;
  tintFgVar: string;
  stream: 'DME';
  semester: 3;
}

export const SUBJECTS: Subject[] = [
  {
    id: 'drawing',
    code: 'MEPC201',
    name: 'Mechanical Engineering Drawing',
    shortName: 'Drawing',
    aliases: ['drawing', 'eng drawing', 'med', 'mepc201', '201', 'cad', 'machine drawing'],
    tintBgVar: 'var(--tint-drawing-bg)',
    tintFgVar: 'var(--tint-drawing-fg)',
    stream: 'DME',
    semester: 3,
  },
  {
    id: 'materials',
    code: 'MEPC203',
    name: 'Material Science & Engineering',
    shortName: 'Materials',
    aliases: ['materials', 'material', 'mse', 'metallurgy', 'mepc203', '203', 'mat'],
    tintBgVar: 'var(--tint-materials-bg)',
    tintFgVar: 'var(--tint-materials-fg)',
    stream: 'DME',
    semester: 3,
  },
  {
    id: 'som',
    code: 'MEPC205',
    name: 'Strength of Materials',
    shortName: 'SOM',
    aliases: ['som', 'strength', 'stress', 'strain', 'mechanics', 'mepc205', '205', 'mos'],
    tintBgVar: 'var(--tint-som-bg)',
    tintFgVar: 'var(--tint-som-fg)',
    stream: 'DME',
    semester: 3,
  },
  {
    id: 'mfg1',
    code: 'MEPC207',
    name: 'Manufacturing Process I',
    shortName: 'Mfg-I',
    aliases: ['mfg', 'mfg1', 'mfg-i', 'manufacturing', 'workshop', 'mp1', 'mepc207', '207', 'lathe', 'machining'],
    tintBgVar: 'var(--tint-mfg1-bg)',
    tintFgVar: 'var(--tint-mfg1-fg)',
    stream: 'DME',
    semester: 3,
  },
  {
    id: 'thermal',
    code: 'MEPC209',
    name: 'Thermal Engineering I',
    shortName: 'Thermal',
    aliases: ['thermal', 'thermo', 'thermodynamics', 'te1', 'mepc209', '209', 'heat', 'steam'],
    tintBgVar: 'var(--tint-thermal-bg)',
    tintFgVar: 'var(--tint-thermal-fg)',
    stream: 'DME',
    semester: 3,
  },
];

export const SUBJECT_BY_ID: Record<SubjectId, Subject> = SUBJECTS.reduce(
  (acc, subject) => {
    acc[subject.id] = subject;
    return acc;
  },
  {} as Record<SubjectId, Subject>,
);
