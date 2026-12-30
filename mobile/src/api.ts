import { API_URL } from './config';

type RequestOptions = RequestInit & { memberId?: string };

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as Record<string, string> | undefined) };
  if (options.memberId) headers['X-Member-ID'] = options.memberId;
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message ?? 'Something went wrong. Please try again.');
  return data as T;
}

export type User = { id: string; name: string; email?: string | null; mobile?: string | null; role?: string };
