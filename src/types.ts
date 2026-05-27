export interface Track {
  id: string;
  name: string;
  location: string;
  lengthKm: number;
  recordLapTime: number; // in seconds
  recordHolderName: string;
}

export interface Driver {
  id: string;
  name: string;
  lastName: string;
  avatarColor: string; // HSL or hex color for avatar
}

export interface LapTime {
  lap: number;
  time: number; // in seconds
}

export interface RaceResult {
  position: number;
  kartNumber: string;
  driverId: string | null; // null if unassigned
  bestLap: number; // in seconds (e.g., 34.52)
  averageLap: number; // in seconds (e.g., 36.80)
  laps?: LapTime[]; // optional detailed laps
}

export interface Race {
  id: string;
  trackId: string;
  date: string; // YYYY-MM-DD
  name: string;
  results: RaceResult[];
}
