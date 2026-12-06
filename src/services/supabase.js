import { createClient } from '@supabase/supabase-js';
import localResume from '../assets/Sanjeet_Kumar_Resume.pdf';
import { fallbackProjects } from '../data/portfolio';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

function isValidHttpUrl(value) {
  if (!value) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const hasSupabaseCredentials = Boolean(isValidHttpUrl(supabaseUrl) && supabaseAnonKey);

if (!hasSupabaseCredentials && import.meta.env.PROD) {
  console.warn('Supabase credentials are missing in the production environment. Falling back to local data.');
}

export const supabase = hasSupabaseCredentials
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

export async function submitContact(payload) {
  if (!supabase) {
    throw new Error('Supabase environment variables are missing.');
  }

  try {
    const { error } = await supabase.from('contacts').insert(payload);

    if (error) {
      throw error;
    }
  } catch (err) {
    if (err?.message?.toLowerCase().includes('failed to fetch')) {
      throw new Error('Unable to reach the contact service right now. Please try emailing directly.');
    }
    throw err;
  }
}

export async function fetchProjects() {
  return fallbackProjects;
}

export function getResumeUrl() {
  return localResume;
}

export function getSupabaseResumeUrl() {
  if (!supabase) {
    return '';
  }

  const bucket = import.meta.env.VITE_SUPABASE_RESUME_BUCKET;
  const path = import.meta.env.VITE_SUPABASE_RESUME_PATH;

  if (!bucket || !path) {
    return '';
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
