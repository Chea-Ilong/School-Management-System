import { Routes } from '@angular/router';
import { DirectMessageInboxComponent } from './direct-message-inbox/direct-message-inbox.component';

export const messagingRoutes: Routes = [
  { path: '', component: DirectMessageInboxComponent }
];
