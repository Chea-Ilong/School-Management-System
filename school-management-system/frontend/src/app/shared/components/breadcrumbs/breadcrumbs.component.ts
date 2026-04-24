
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Subscription, filter } from 'rxjs';

@Component({
  selector: 'app-breadcrumbs',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (crumbs.length > 1) {
      <nav class="breadcrumbs">
        @for (crumb of crumbs; track crumb.url; let last = $last) {
          <a [routerLink]="crumb.url" [class.breadcrumb-active]="last">
            {{ crumb.label }}
          </a>
        }
      </nav>
    }
  `
})
export class BreadcrumbsComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private subscription?: Subscription;

  crumbs: { label: string; url: string }[] = [];

  ngOnInit(): void {
    this.rebuildCrumbs();
    this.subscription = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.rebuildCrumbs());
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  private rebuildCrumbs(): void {
    const segments = this.router.url.split('?')[0].split('/').filter(Boolean);
    const nextCrumbs = [{ label: 'Home', url: '/' }];

    segments.forEach((segment, index) => {
      const url = `/${segments.slice(0, index + 1).join('/')}`;
      nextCrumbs.push({ label: this.formatSegment(segment), url });
    });

    this.crumbs = nextCrumbs;
  }

  private formatSegment(value: string): string {
    return value
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}
