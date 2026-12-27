import { toRows, type RowSeed } from './rows';

// Two roots (E1, A1), dotted lines (E6 and E9), a vacancy (E7) and an assistant (E2).
const seeds: RowSeed[] = [
  { id: 'E1', manager: null, name: 'Avery Stone', title: 'Chief Executive', department: 'Leadership' },
  { id: 'E2', manager: 'E1', name: 'Robin Vale', title: 'Executive Assistant', department: 'Leadership', type: 'assistant' },
  { id: 'E3', manager: 'E1', name: 'Mira Okafor', title: 'VP Engineering', department: 'Engineering' },
  { id: 'E4', manager: 'E1', name: 'Jonas Berg', title: 'VP Operations', department: 'Operations' },
  { id: 'E5', manager: 'E3', name: 'Priya Nair', title: 'Platform Lead', department: 'Engineering' },
  { id: 'E6', manager: 'E3', name: 'Diego Ramos', title: 'Product Designer', department: 'Design', dotted: 'E4' },
  { id: 'E7', manager: 'E3', name: 'Open position', title: 'Engineering Manager', department: 'Engineering', type: 'vacant' },
  { id: 'E8', manager: 'E5', name: 'Lena Fischer', title: 'Software Engineer', department: 'Engineering' },
  { id: 'E9', manager: 'E5', name: 'Tariq Haddad', title: 'Data Analyst', department: 'Engineering', dotted: 'E4,A1' },
  { id: 'E10', manager: 'E4', name: 'Hana Sato', title: 'Office Manager', department: 'Operations' },
  { id: 'A1', manager: null, name: 'Nadia Petrov', title: 'Board Advisor', department: 'Advisory' },
  { id: 'A2', manager: 'A1', name: 'Samuel Adeyemi', title: 'Audit Analyst', department: 'Advisory' },
];

export const sampleRows = toRows(seeds);
