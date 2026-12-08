/// <reference types="astro/client" />
import type { SupabaseClient } from '@supabase/supabase-js';

export interface SessionUser {
  id: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
  githubLogin?: string;
}

declare global {
  namespace App {
    interface Locals {
      user: SessionUser | null;
      supabase?: SupabaseClient;
    }
  }
}

export {};
