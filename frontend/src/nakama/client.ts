/// <reference types="vite/client" />
import { Client, Session, Socket } from '@heroiclabs/nakama-js';

// ── Configuration ────────────────────────────────────────────────────────────
const NAKAMA_HOST = import.meta.env.VITE_NAKAMA_HOST || 'localhost';
const NAKAMA_PORT = import.meta.env.VITE_NAKAMA_PORT || '7350';
const NAKAMA_USE_SSL = import.meta.env.VITE_NAKAMA_SSL === 'true';
const SERVER_KEY = import.meta.env.VITE_NAKAMA_SERVER_KEY || 'defaultkey';

// ── Singleton client ─────────────────────────────────────────────────────────
let _client: Client | null = null;
let _session: Session | null = null;
let _socket: Socket | null = null;

export function getClient(): Client {
  if (!_client) {
    _client = new Client(SERVER_KEY, NAKAMA_HOST, NAKAMA_PORT, NAKAMA_USE_SSL, 10000);
  }
  return _client;
}

export function getSession(): Session | null {
  return _session;
}

export function setSession(s: Session) {
  _session = s;
}

export function getSocket(): Socket | null {
  return _socket;
}

/**
 * Authenticates the player with a device identifier and custom username.
 * Uses `customAuthenticate` (no account required — device-based auth).
 */
export async function authenticate(username: string): Promise<Session> {
  const client = getClient();
  // Use a stable device ID stored in localStorage so the same player
  // gets the same account across refreshes
  let deviceId = localStorage.getItem('ttt_device_id');
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem('ttt_device_id', deviceId);
  }

  const session = await client.authenticateDevice(deviceId, true, username);
  // Update display name
  await client.updateAccount(session, { display_name: username, username });
  _session = session;
  return session;
}

/**
 * Opens a WebSocket connection to Nakama for real-time messaging.
 */
export async function connectSocket(session: Session): Promise<Socket> {
  const client = getClient();
  const socket = client.createSocket(NAKAMA_USE_SSL, false);
  await socket.connect(session, true);
  _socket = socket;
  return socket;
}

export async function disconnectSocket() {
  if (_socket) {
    _socket.disconnect(true);
    _socket = null;
  }
}

/**
 * Find or create a match via the find_match RPC.
 */
export async function findMatch(mode: 'classic' | 'timed'): Promise<string> {
  const client = getClient();
  const session = _session!;
  const resp = await client.rpc(session, 'find_match', { mode });
  const data = (resp.payload ?? {}) as { matchId?: string };
  if (!data.matchId) throw new Error('No matchId returned from find_match RPC');
  return data.matchId;
}

/**
 * Fetch the top-10 leaderboard.
 */
export async function fetchLeaderboard() {
  const client = getClient();
  const session = _session!;
  const resp = await client.rpc(session, 'get_leaderboard', {});
  return (resp.payload ?? { entries: [] }) as { entries?: unknown[] };
}
