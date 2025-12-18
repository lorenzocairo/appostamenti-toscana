import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const supabaseService = inject(SupabaseService);
  const router = inject(Router);

  // Wait for session to be restored if needed
  let user = supabaseService.currentUser;
  if (!user) {
    // Give Supabase time to restore session on page load
    await new Promise(resolve => setTimeout(resolve, 500));
    user = supabaseService.currentUser;
  }

  // Not logged in
  if (!user) {
    router.navigate(['/login']);
    return false;
  }

  // Wait for profile to load if not already loaded
  let profile = supabaseService.currentProfile;
  if (!profile) {
    await new Promise(resolve => setTimeout(resolve, 500));
    profile = supabaseService.currentProfile;
  }

  // Profile not found
  if (!profile) {
    router.navigate(['/login']);
    return false;
  }

  // User not approved yet
  if (!profile.approved) {
    router.navigate(['/pending-approval']);
    return false;
  }

  return true;
};

export const adminGuard: CanActivateFn = async (route, state) => {
  const supabaseService = inject(SupabaseService);
  const router = inject(Router);

  // Wait for session to be restored if needed
  let user = supabaseService.currentUser;
  if (!user) {
    // Give Supabase time to restore session on page load
    await new Promise(resolve => setTimeout(resolve, 500));
    user = supabaseService.currentUser;
  }

  // Not logged in
  if (!user) {
    router.navigate(['/login']);
    return false;
  }

  // Wait for profile to load if not already loaded
  let profile = supabaseService.currentProfile;
  if (!profile) {
    await new Promise(resolve => setTimeout(resolve, 500));
    profile = supabaseService.currentProfile;
  }

  // Profile not found
  if (!profile) {
    router.navigate(['/login']);
    return false;
  }

  // User not approved or not admin
  if (!profile.approved || profile.role !== 'admin') {
    router.navigate(['/map']);
    return false;
  }

  return true;
};
