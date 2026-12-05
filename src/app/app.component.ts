import { DOCUMENT } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavComponent } from './nav/nav.component';
import { FooterComponent } from './footer/footer.component';
import { DataService } from './services/data/data.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavComponent, FooterComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private dataService = inject(DataService);
  private document = inject(DOCUMENT);
  title = 'Ahmed_Abdeltwab_website';

  ngOnInit(): void {
    this.dataService.currentData.subscribe((data) => {
      this.updateFavicon(data?.logo);
    });
    this.dataService.loadData().subscribe({
      error: (err) => console.error('Failed to load portfolio data:', err)
    });
  }

  private updateFavicon(logo?: string | null): void {
    if (!logo) return;
    const iconHref = this.formatIconUrl(logo, 64);
    const appleHref = this.formatIconUrl(logo, 180);

    const iconEl = this.document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconEl && iconHref && iconEl.href !== iconHref) {
      if (iconHref.includes('f_png')) {
        iconEl.type = 'image/png';
      } else {
        iconEl.removeAttribute('type');
      }
      iconEl.href = iconHref;
    }

    const appleEl = this.document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (appleEl && appleHref && appleEl.href !== appleHref) {
      appleEl.href = appleHref;
    }
  }

  private formatIconUrl(logo: string, size: number): string {
    if (logo.includes('res.cloudinary.com') && logo.includes('/image/upload/')) {
      return logo.replace(/\/image\/upload\/([^/]*\/)?/, `/image/upload/f_png,q_auto,w_${size},c_limit/`);
    }
    if (/^(https?:)?\/\//i.test(logo) || logo.startsWith('data:') || logo.startsWith('blob:')) {
      return logo;
    }
    return environment.staticURL + logo.replace(/^\/+/, '');
  }
}
