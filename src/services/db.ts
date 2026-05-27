/**
 * Hybrid Database Service
 * Reads/writes to Firestore when Firebase is connected, falls back to localStorage.
 * Handles real-time listeners and one-time migration from local to cloud.
 */

import type { Driver, Track, Race, RaceResult } from '../types';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  type Unsubscribe,
  writeBatch,
} from 'firebase/firestore';
import { getFirestoreDB, isFirebaseConnected } from './firebase';

const STORAGE_KEYS = {
  DRIVERS: 'karting_drivers',
  TRACKS: 'karting_tracks',
  RACES: 'karting_races',
};

// ---------------------------------------------------------------------------
// Seed Data
// ---------------------------------------------------------------------------
const SEED_DRIVERS: Driver[] = [
  { id: 'd1', name: 'Carlos', lastName: 'Vallory', avatarColor: '#3b82f6' },
  { id: 'd2', name: 'Marcos', lastName: 'Gómez', avatarColor: '#10b981' },
  { id: 'd3', name: 'Sofía', lastName: 'Pérez', avatarColor: '#ec4899' },
  { id: 'd4', name: 'Diego', lastName: 'Benítez', avatarColor: '#f59e0b' },
  { id: 'd5', name: 'Clara', lastName: 'Rojas', avatarColor: '#8b5cf6' },
];

const SEED_TRACKS: Track[] = [
  {
    id: 't1',
    name: 'Kartódromo de Asunción (Aratirí)',
    location: 'Capiatá, Ruta 2',
    lengthKm: 0.85,
    recordLapTime: 31.42,
    recordHolderName: 'Carlos Vallory',
  },
  {
    id: 't2',
    name: 'Kartódromo Indoor Luque',
    location: 'Luque, Avenida Autopista',
    lengthKm: 0.45,
    recordLapTime: 21.15,
    recordHolderName: 'Sofía Pérez',
  },
];

const SEED_RACES: Race[] = [
  {
    id: 'r1',
    trackId: 't2',
    date: '2026-04-10',
    name: 'Desafío de Otoño - Amigos',
    results: [
      { position: 1, kartNumber: '12', driverId: 'd3', bestLap: 21.15, averageLap: 22.45 },
      { position: 2, kartNumber: '5', driverId: 'd1', bestLap: 21.80, averageLap: 22.95 },
      { position: 3, kartNumber: '9', driverId: 'd4', bestLap: 22.35, averageLap: 23.60 },
      { position: 4, kartNumber: '1', driverId: 'd2', bestLap: 23.10, averageLap: 24.40 },
    ],
  },
  {
    id: 'r2',
    trackId: 't1',
    date: '2026-05-15',
    name: 'GP de Velocidad Aratirí',
    results: [
      { position: 1, kartNumber: '88', driverId: 'd1', bestLap: 31.42, averageLap: 32.85 },
      { position: 2, kartNumber: '3', driverId: 'd3', bestLap: 32.10, averageLap: 33.40 },
      { position: 3, kartNumber: '7', driverId: 'd5', bestLap: 32.95, averageLap: 34.12 },
      { position: 4, kartNumber: '45', driverId: 'd4', bestLap: 33.50, averageLap: 35.05 },
      { position: 5, kartNumber: '22', driverId: 'd2', bestLap: 34.20, averageLap: 35.90 },
    ],
  },
];

// ---------------------------------------------------------------------------
// localStorage helpers
// ---------------------------------------------------------------------------
export const initializeDB = (): void => {
  if (!localStorage.getItem(STORAGE_KEYS.DRIVERS)) {
    localStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(SEED_DRIVERS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.TRACKS)) {
    localStorage.setItem(STORAGE_KEYS.TRACKS, JSON.stringify(SEED_TRACKS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.RACES)) {
    localStorage.setItem(STORAGE_KEYS.RACES, JSON.stringify(SEED_RACES));
  }
};

// ---------------------------------------------------------------------------
// Read helpers (local)
// ---------------------------------------------------------------------------
export const getDriversLocal = (): Driver[] => {
  initializeDB();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.DRIVERS) || '[]');
};

export const getTracksLocal = (): Track[] => {
  initializeDB();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.TRACKS) || '[]');
};

export const getRacesLocal = (): Race[] => {
  initializeDB();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.RACES) || '[]');
};

// ---------------------------------------------------------------------------
// Public read API — local only (for one-shot reads / fallback)
// ---------------------------------------------------------------------------
export const getDrivers = (): Driver[] => getDriversLocal();
export const getTracks = (): Track[] => getTracksLocal();
export const getRaces = (): Race[] => getRacesLocal();

// ---------------------------------------------------------------------------
// Write helpers
// ---------------------------------------------------------------------------
export const addDriver = (name: string, lastName: string): Driver => {
  const drivers = getDriversLocal();
  const colors = ['#3b82f6', '#10b981', '#ec4899', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#14b8a6'];
  const newDriver: Driver = {
    id: 'd_' + Date.now(),
    name,
    lastName,
    avatarColor: colors[Math.floor(Math.random() * colors.length)],
  };
  drivers.push(newDriver);
  localStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(drivers));

  // Mirror to Firestore if connected
  if (isFirebaseConnected()) {
    const db = getFirestoreDB()!;
    setDoc(doc(db, 'drivers', newDriver.id), newDriver).catch(console.error);
  }

  return newDriver;
};

export const addTrack = (name: string, location: string, lengthKm: number): Track => {
  const tracks = getTracksLocal();
  const newTrack: Track = {
    id: 't_' + Date.now(),
    name,
    location,
    lengthKm,
    recordLapTime: 999.9,
    recordHolderName: '',
  };
  tracks.push(newTrack);
  localStorage.setItem(STORAGE_KEYS.TRACKS, JSON.stringify(tracks));

  if (isFirebaseConnected()) {
    const db = getFirestoreDB()!;
    setDoc(doc(db, 'tracks', newTrack.id), newTrack).catch(console.error);
  }

  return newTrack;
};

export const addRace = (name: string, trackId: string, date: string, results: RaceResult[]): Race => {
  const races = getRacesLocal();
  const newRace: Race = { id: 'r_' + Date.now(), name, trackId, date, results };
  races.push(newRace);
  localStorage.setItem(STORAGE_KEYS.RACES, JSON.stringify(races));
  updateTrackRecordsLocal(trackId, results);

  if (isFirebaseConnected()) {
    const db = getFirestoreDB()!;
    // Store results as a sub-field (Firestore doesn't support arrays of objects with nested arrays cleanly otherwise)
    setDoc(doc(db, 'races', newRace.id), { ...newRace, results }).catch(console.error);
    syncTrackRecordToCloud(trackId);
  }

  return newRace;
};

export const deleteRace = (raceId: string): void => {
  const races = getRacesLocal().filter(r => r.id !== raceId);
  localStorage.setItem(STORAGE_KEYS.RACES, JSON.stringify(races));

  if (isFirebaseConnected()) {
    const db = getFirestoreDB()!;
    deleteDoc(doc(db, 'races', raceId)).catch(console.error);
  }
};

export const updateRaceResultDriver = (raceId: string, kartNumber: string, driverId: string | null): Race => {
  const races = getRacesLocal();
  const idx = races.findIndex(r => r.id === raceId);
  if (idx !== -1) {
    races[idx].results = races[idx].results.map(res =>
      res.kartNumber === kartNumber ? { ...res, driverId } : res
    );
    localStorage.setItem(STORAGE_KEYS.RACES, JSON.stringify(races));
    updateTrackRecordsLocal(races[idx].trackId, races[idx].results);

    if (isFirebaseConnected()) {
      const db = getFirestoreDB()!;
      setDoc(doc(db, 'races', raceId), races[idx]).catch(console.error);
      syncTrackRecordToCloud(races[idx].trackId);
    }
  }
  return races[idx];
};

// ---------------------------------------------------------------------------
// Track record helpers
// ---------------------------------------------------------------------------
const updateTrackRecordsLocal = (trackId: string, results: RaceResult[]): void => {
  const tracks = getTracksLocal();
  const idx = tracks.findIndex(t => t.id === trackId);
  if (idx === -1) return;

  const drivers = getDriversLocal();
  let updated = false;

  results.forEach(res => {
    if (res.driverId && res.bestLap < tracks[idx].recordLapTime) {
      const driver = drivers.find(d => d.id === res.driverId);
      if (driver) {
        tracks[idx].recordLapTime = res.bestLap;
        tracks[idx].recordHolderName = `${driver.name} ${driver.lastName}`;
        updated = true;
      }
    }
  });

  if (updated) localStorage.setItem(STORAGE_KEYS.TRACKS, JSON.stringify(tracks));
};

const syncTrackRecordToCloud = (trackId: string): void => {
  const db = getFirestoreDB();
  if (!db) return;
  const tracks = getTracksLocal();
  const track = tracks.find(t => t.id === trackId);
  if (track) setDoc(doc(db, 'tracks', track.id), track).catch(console.error);
};

// ---------------------------------------------------------------------------
// Firestore real-time listeners
// ---------------------------------------------------------------------------

/**
 * Subscribes to all three Firestore collections in real-time.
 * Returns an unsubscribe function that cancels all listeners.
 * On each update, merges the cloud data into localStorage and calls the callback.
 */
export const subscribeToCloud = (
  onUpdate: (data: { drivers: Driver[]; tracks: Track[]; races: Race[] }) => void
): Unsubscribe => {
  const db = getFirestoreDB();
  if (!db) return () => {};

  let latestDrivers: Driver[] = getDriversLocal();
  let latestTracks: Track[] = getTracksLocal();
  let latestRaces: Race[] = getRacesLocal();

  const emit = () => onUpdate({ drivers: latestDrivers, tracks: latestTracks, races: latestRaces });

  const unsub1 = onSnapshot(collection(db, 'drivers'), snap => {
    latestDrivers = snap.docs.map(d => d.data() as Driver);
    localStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(latestDrivers));
    emit();
  });

  const unsub2 = onSnapshot(collection(db, 'tracks'), snap => {
    latestTracks = snap.docs.map(d => d.data() as Track);
    localStorage.setItem(STORAGE_KEYS.TRACKS, JSON.stringify(latestTracks));
    emit();
  });

  const unsub3 = onSnapshot(collection(db, 'races'), snap => {
    latestRaces = snap.docs.map(d => d.data() as Race);
    localStorage.setItem(STORAGE_KEYS.RACES, JSON.stringify(latestRaces));
    emit();
  });

  return () => { unsub1(); unsub2(); unsub3(); };
};

// ---------------------------------------------------------------------------
// Migration: local → Firestore (one-time on first connect)
// ---------------------------------------------------------------------------
export const migrateLocalToCloud = async (): Promise<void> => {
  const db = getFirestoreDB();
  if (!db) return;

  const batch = writeBatch(db);

  getDriversLocal().forEach(d => batch.set(doc(db, 'drivers', d.id), d));
  getTracksLocal().forEach(t => batch.set(doc(db, 'tracks', t.id), t));
  getRacesLocal().forEach(r => batch.set(doc(db, 'races', r.id), r));

  await batch.commit();
};

/**
 * Fetches all documents once (used after migration to populate localStorage).
 */
export const fetchCloudDataOnce = async (): Promise<void> => {
  const db = getFirestoreDB();
  if (!db) return;

  const [driversSnap, tracksSnap, racesSnap] = await Promise.all([
    getDocs(collection(db, 'drivers')),
    getDocs(collection(db, 'tracks')),
    getDocs(collection(db, 'races')),
  ]);

  const drivers = driversSnap.docs.map(d => d.data() as Driver);
  const tracks = tracksSnap.docs.map(d => d.data() as Track);
  const races = racesSnap.docs.map(d => d.data() as Race);

  if (drivers.length) localStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(drivers));
  if (tracks.length) localStorage.setItem(STORAGE_KEYS.TRACKS, JSON.stringify(tracks));
  if (races.length) localStorage.setItem(STORAGE_KEYS.RACES, JSON.stringify(races));
};

// ---------------------------------------------------------------------------
// Share / Import (URL-based P2P sync)
// ---------------------------------------------------------------------------
export const serializeRaceForSharing = (race: Race, allDrivers: Driver[]): string => {
  const involvedIds = new Set(race.results.map(r => r.driverId).filter(Boolean));
  const minified = {
    n: race.name,
    t: race.trackId,
    d: race.date,
    r: race.results.map(res => ({ p: res.position, k: res.kartNumber, d: res.driverId, b: res.bestLap, a: res.averageLap })),
    drv: allDrivers.filter(d => involvedIds.has(d.id)).map(d => ({ id: d.id, n: d.name, l: d.lastName, c: d.avatarColor })),
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(minified))));
};

export const importSerializedRace = (serialized: string): Race | null => {
  try {
    const decoded = JSON.parse(decodeURIComponent(escape(atob(serialized))));
    const localDrivers = getDriversLocal();
    const driverIdMap: Record<string, string> = {};

    decoded.drv.forEach((d: { id: string; n: string; l: string; c: string }) => {
      let match = localDrivers.find(ld => ld.name.toLowerCase() === d.n.toLowerCase() && ld.lastName.toLowerCase() === d.l.toLowerCase());
      if (!match) match = addDriver(d.n, d.l);
      driverIdMap[d.id] = match.id;
    });

    const results: RaceResult[] = decoded.r.map((res: { p: number; k: string; d: string | null; b: number; a: number }) => ({
      position: res.p, kartNumber: res.k,
      driverId: res.d ? (driverIdMap[res.d] || null) : null,
      bestLap: res.b, averageLap: res.a,
    }));

    const duplicate = getRacesLocal().find(r => r.date === decoded.d && r.trackId === decoded.t && r.name === decoded.n);
    if (duplicate) return duplicate;

    return addRace(decoded.n, decoded.t, decoded.d, results);
  } catch (e) {
    console.error('Failed to import race', e);
    return null;
  }
};
