import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from './header/header.component';
import { SupabaseService } from './services/supabase.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, HeaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private router = inject(Router);
  private supabaseService = inject(SupabaseService);

  showHeader = false;

  ngOnInit(): void {
    // Subscribe to user changes to update header visibility
    this.supabaseService.user$.subscribe(() => {
      this.updateHeaderVisibility();
    });

    // Update header visibility on route changes
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateHeaderVisibility();
      });

    // Initial check
    this.updateHeaderVisibility();
  }

  private updateHeaderVisibility(): void {
    const currentUrl = this.router.url;
    const publicRoutes = ['/login', '/register', '/pending-approval', '/forgot-password', '/reset-password'];

    // Show header only if user is logged in and not on public routes
    this.showHeader = this.supabaseService.currentUser !== null &&
                      !publicRoutes.some(route => currentUrl.startsWith(route));
  }
}
