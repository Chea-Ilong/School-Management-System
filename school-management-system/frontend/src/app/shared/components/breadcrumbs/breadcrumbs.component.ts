
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { SIDEBAR_GROUPS } from '../../../core/layout/sidebar/sidebar.config';

@Component({
  selector: 'app-breadcrumbs',
  standalone: true,
  imports: [RouterLink],
  template: `
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      @for (crumb of crumbs; track crumb.url; let last = $last) {
        @if (last) {
          <span class="breadcrumb-active" aria-current="page">{{ crumb.label }}</span>
        } @else {
          <a [routerLink]="crumb.url">{{ crumb.label }}</a>
        }
      }
    </nav>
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
    // The first segment of a role page is the role itself, whose page is its dashboard.
    const isRolePage = !!segments[0] && segments[0] in SIDEBAR_GROUPS;
    const nextCrumbs = [{ label: 'Dashboard', url: isRolePage ? `/${segments[0]}` : '/' }];

    segments.slice(isRolePage ? 1 : 0).forEach((segment, index, rest) => {
      const path = [...(isRolePage ? [segments[0]] : []), ...rest.slice(0, index + 1)];
      nextCrumbs.push({ label: this.formatSegment(segment), url: `/${path.join('/')}` });
    });

    this.crumbs = nextCrumbs;
  }

  private formatSegment(value: string): string {
    const words = value.replace(/-/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
}
