import { createClient } from '@supabase/supabase-js';

const STORAGE_KEY_URL = 'kad_supabase_url';
const STORAGE_KEY_KEY = 'kad_supabase_anon_key';
let activeClient = null;
let activeClientConfig = '';

function getClientConfigKey(url, key) {
  return `${url}\n${key}`;
}

export function getSupabaseConfig() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  const storedUrl = localStorage.getItem(STORAGE_KEY_URL) || '';
  const storedKey = localStorage.getItem(STORAGE_KEY_KEY) || '';

  return {
    url: storedUrl || envUrl,
    anonKey: storedKey || envKey,
    isConfigured: Boolean((storedUrl || envUrl) && (storedKey || envKey))
  };
}

export function saveSupabaseConfig(url, anonKey) {
  if (url) localStorage.setItem(STORAGE_KEY_URL, url.trim());
  else localStorage.removeItem(STORAGE_KEY_URL);

  if (anonKey) localStorage.setItem(STORAGE_KEY_KEY, anonKey.trim());
  else localStorage.removeItem(STORAGE_KEY_KEY);
}

export function createSupabaseInstance(url, key) {
  if (!url || !key) return null;
  const configKey = getClientConfigKey(url, key);
  if (activeClient && activeClientConfig === configKey) return activeClient;

  try {
    activeClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
    activeClientConfig = configKey;
    return activeClient;
  } catch (err) {
    console.error('Failed to create Supabase client:', err);
    return null;
  }
}

export function getActiveSupabaseClient() {
  const config = getSupabaseConfig();
  if (!config.isConfigured) return null;
  return createSupabaseInstance(config.url, config.anonKey);
}

export async function testSupabaseConnection(url, anonKey) {
  try {
    const client = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: `kad_connection_test_${Date.now()}`
      }
    });
    // Simple ping query
    const { data, error } = await client.from('inventory_categories').select('count', { count: 'exact', head: true });
    if (error && error.code !== 'PGRST116') {
      // If table doesn't exist yet, we still know authentication succeeded if error is relation does not exist
      if (error.message && error.message.includes('relation "public.inventory_categories" does not exist')) {
        return {
          success: true,
          authenticated: true,
          tablesNeedCreation: true,
          message: 'Connected to Supabase! Tables need to be created using the provided SQL schema.'
        };
      }
      return { success: false, message: error.message };
    }
    return { success: true, authenticated: true, tablesNeedCreation: false, message: 'Successfully connected and verified database tables!' };
  } catch (err) {
    return { success: false, message: err.message || 'Connection failed' };
  }
}
