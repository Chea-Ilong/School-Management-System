import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-placeholder-page',
  standalone: true,
  template: `
    <section class="app-card">
      <h2 class="page-title">{{ title() }}</h2>
      <p class="page-subtitle">
        Starter page scaffolded from the MVP structure. Connect this feature to backend APIs next.
      </p>
    </section>
  `
})
export class PlaceholderPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title = computed(() => (this.route.snapshot.data['title'] as string) || 'Feature');
}
