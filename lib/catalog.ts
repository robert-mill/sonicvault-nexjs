export interface AudioClip {
  id: string;
  title: string;
  category: 'Music Loops' | 'Sound FX' | 'Ambient' | 'UI & Tech';
  bpm: number | null;
  duration: string;
  standardPrice: number;
  commercialPrice: number;
  waveform: number[];
  // Server-only Google Drive File ID (stripped before sending to browser)
  driveFileId: string;
  fileName: string;
}

export const CATALOG: AudioClip[] = [
  {
    id: 'neon-drift',
    title: 'Neon Drift Synthwave Loop',
    category: 'Music Loops',
    bpm: 118,
    duration: '0:16',
    standardPrice: 9.0,
    commercialPrice: 24.0,
    waveform: [25, 45, 70, 90, 60, 85, 95, 50, 40, 75, 88, 62, 80, 92, 55, 35, 68, 84, 72, 48],
    driveFileId: '1A2B3C_PRIVATE_GOOGLE_DRIVE_ID_01',
    fileName: 'Neon_Drift_Synthwave_Master_24bit.wav',
  },
  {
    id: 'cyber-impact',
    title: 'Sub-Drop Cyber Impact',
    category: 'Sound FX',
    bpm: null,
    duration: '0:04',
    standardPrice: 4.0,
    commercialPrice: 12.0,
    waveform: [98, 92, 80, 65, 52, 44, 38, 30, 25, 22, 18, 15, 12, 10, 8, 6, 5, 4, 3, 2],
    driveFileId: '1A2B3C_PRIVATE_GOOGLE_DRIVE_ID_02',
    fileName: 'Sub_Drop_Cyber_Impact_Master.wav',
  },
  {
    id: 'rain-tokyo',
    title: 'Midnight Rain in Shinjuku',
    category: 'Ambient',
    bpm: 75,
    duration: '0:30',
    standardPrice: 7.0,
    commercialPrice: 19.0,
    waveform: [30, 35, 32, 40, 38, 42, 36, 34, 39, 44, 41, 35, 33, 37, 40, 36, 32, 35, 31, 28],
    driveFileId: '1A2B3C_PRIVATE_GOOGLE_DRIVE_ID_03',
    fileName: 'Midnight_Rain_Shinjuku_Stereo.wav',
  },
  {
    id: 'glass-chime',
    title: 'Hologram UI Confirm Chime',
    category: 'UI & Tech',
    bpm: null,
    duration: '0:02',
    standardPrice: 3.0,
    commercialPrice: 9.0,
    waveform: [15, 85, 60, 95, 45, 30, 20, 12, 8, 5, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1],
    driveFileId: '1A2B3C_PRIVATE_GOOGLE_DRIVE_ID_04',
    fileName: 'Hologram_UI_Confirm_Chime.wav',
  },
];

export function getPublicCatalog() {
  // Strip private driveFileId before sending to frontend
  return CATALOG.map(({ driveFileId, ...publicFields }) => publicFields);
}