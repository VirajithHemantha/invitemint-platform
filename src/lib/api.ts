// Talks to the Google Apps Script backend (apps-script/Code.gs).
// GET for public reads, POST with text/plain JSON for writes (avoids CORS preflight).

import type { CustomerPrivate, CustomerRow, DeepPartial, InvitationConfig, Wish } from './types';

const API_URL: string = import.meta.env.VITE_API_URL ?? '';

export const apiConfigured = () => Boolean(API_URL) && !API_URL.includes('XXXX');

interface ApiResult { ok: boolean; error?: string; [key: string]: unknown }

async function get<T extends ApiResult>(params: Record<string, string>): Promise<T> {
  if (!apiConfigured()) throw new Error('VITE_API_URL is not set');
  const res = await fetch(`${API_URL}?${new URLSearchParams(params)}`);
  const data = (await res.json()) as T;
  if (!data.ok) throw new Error(data.error || 'Request failed');
  return data;
}

async function post<T extends ApiResult>(body: Record<string, unknown>): Promise<T> {
  if (!apiConfigured()) throw new Error('VITE_API_URL is not set');
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T;
  if (!data.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ---------- Public (guests) ----------

export async function fetchInvitation(slug: string) {
  const r = await get<ApiResult & { config: DeepPartial<InvitationConfig> }>({ action: 'config', slug });
  return r.config;
}

export async function fetchWishes(slug: string) {
  const r = await get<ApiResult & { wishes: Wish[] }>({ action: 'wishes', slug });
  return r.wishes;
}

export function sendRsvp(slug: string, data: { name: string; attendance: string; guests: string; dietary: string }) {
  return post({ action: 'rsvp', slug, ...data });
}

export function sendWish(slug: string, data: { name: string; message: string }) {
  return post({ action: 'wish', slug, ...data });
}

// ---------- Admin ----------

const PW_KEY = 'invitemint-admin-pw';
export const adminPassword = {
  get: () => { try { return localStorage.getItem(PW_KEY) ?? ''; } catch { return ''; } },
  set: (pw: string) => { try { localStorage.setItem(PW_KEY, pw); } catch { /* private mode */ } },
  clear: () => { try { localStorage.removeItem(PW_KEY); } catch { /* private mode */ } },
};

const admin = <T extends ApiResult>(action: string, extra: Record<string, unknown> = {}) =>
  post<T>({ action, password: adminPassword.get(), ...extra });

export async function adminList() {
  const r = await admin<ApiResult & { customers: CustomerRow[] }>('admin.list');
  return r.customers;
}

export async function adminGet(slug: string) {
  const r = await admin<ApiResult & { config: DeepPartial<InvitationConfig>; private: CustomerPrivate }>('admin.get', { slug });
  return { config: r.config, private: r.private };
}

export async function adminSave(config: InvitationConfig, customerEmail: string, isNew: boolean, originalSlug?: string) {
  return admin<ApiResult & { slug: string; sheetUrl: string; warning?: string }>('admin.save', {
    config, customerEmail, isNew, originalSlug,
  });
}

export async function adminUpload(slug: string, file: { name: string; mimeType: string; base64: string }) {
  const r = await admin<ApiResult & { url: string }>('admin.upload', { slug, ...file });
  return r.url;
}
