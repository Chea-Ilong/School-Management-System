import { Routes } from '@angular/router';

export const assetsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./asset-list/asset-list.component').then((m) => m.AssetListComponent)
  }
];