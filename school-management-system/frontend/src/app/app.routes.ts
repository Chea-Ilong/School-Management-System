import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { MainLayoutComponent } from './core/layout/main-layout/main-layout.component';
import { RoleHomeRedirectComponent } from './core/layout/role-home-redirect.component';

export const appRoutes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.authRoutes)
  },
  {
    path: '',
    canActivate: [authGuard],
    component: MainLayoutComponent,
    children: [
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent)
      },
      {
        path: 'admin',
        canActivate: [roleGuard],
        data: { roles: ['admin'] },
        loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes)
      },
      {
        path: 'teacher',
        canActivate: [roleGuard],
        data: { roles: ['teacher'] },
        loadChildren: () => import('./features/teacher/teacher.routes').then((m) => m.teacherRoutes)
      },
      {
        path: 'student',
        canActivate: [roleGuard],
        data: { roles: ['student'] },
        loadChildren: () => import('./features/student/student.routes').then((m) => m.studentRoutes)
      },
      {
        path: 'parent',
        canActivate: [roleGuard],
        data: { roles: ['parent'] },
        loadChildren: () => import('./features/parent/parent.routes').then((m) => m.parentRoutes)
      },
      {
        path: 'messages',
        loadChildren: () => import('./features/messaging/messaging.routes').then((m) => m.messagingRoutes)
      },
      {
        path: 'assets',
        canActivate: [roleGuard],
        data: { roles: ['admin'] },
        loadChildren: () => import('./features/assets/assets.routes').then((m) => m.assetsRoutes)
      },
      { path: '', pathMatch: 'full', component: RoleHomeRedirectComponent }
    ]
  },
  { path: '**', redirectTo: 'auth/login' }
];
