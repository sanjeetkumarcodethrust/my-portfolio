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

let projectsPromise = null;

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

function patchProjects(data) {
  return data.map((project) => {
    if (project.title === 'Myzon - E-commerce App' && project.live_url?.includes('example.com')) {
      return { ...project, live_url: 'https://myzon-delta.vercel.app/' };
    }
    if (project.title?.toLowerCase().includes('haircut') || project.title?.toLowerCase().includes('salon')) {
      return {
        ...project,
        live_url: project.live_url?.includes('example.com') || !project.live_url ? 'https://hairbar.vercel.app/' : project.live_url,
        github_url: project.github_url?.includes('yourusername') || project.github_url?.includes('url-shortener') || !project.github_url
          ? 'https://github.com/sanjeetkumarcodethrust/Hair_cut_salon'
          : project.github_url,
        category: project.category === 'Backend' ? 'Full Stack' : project.category,
      };
    }
    return project;
  });
}

export async function fetchProjects() {
  if (!supabase) {
    return fallbackProjects;
  }

  if (!projectsPromise) {
    projectsPromise = (async () => {
      try {
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .order('featured_order', { ascending: true, nullsFirst: false });

        if (error) {
          console.warn('Could not load projects from Supabase. Using fallback projects:', error.message);
          return fallbackProjects;
        }

        if (!data?.length) {
          return fallbackProjects;
        }

        return patchProjects(data);
      } catch (err) {
        console.warn('Could not load projects from Supabase. Using fallback projects:', err.message);
        return fallbackProjects;
      }
    })();
  }

  return projectsPromise;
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
