import { Component, Input, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICONS, IconName } from './icons';

@Component({
  selector: 'app-icon',
  standalone: true,
  host: { class: 'app-icon', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" [innerHTML]="paths"></svg>
  `
})
export class IconComponent {
  private readonly sanitizer = inject(DomSanitizer);

  paths: SafeHtml = '';

  // Safe to trust: the markup only ever comes from the constant ICONS map.
  @Input({ required: true }) set name(name: IconName) {
    this.paths = this.sanitizer.bypassSecurityTrustHtml(ICONS[name]);
  }
}
