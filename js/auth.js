import { db } from './supabase.js';

export async function signIn(email, password) {
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Email atau password salah, atau koneksi terputus.');
  if (!(await requireAdmin())) {
    await signOut();
    throw new Error('Akun ini belum terdaftar sebagai admin.');
  }
}
export const signOut = () => db.auth.signOut();
export async function requireAdmin() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return false;
  const { data, error } = await db.rpc('is_admin');
  return !error && data === true;
}
