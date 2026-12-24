import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AssetService } from '../data/asset.service';
import { Asset } from '../data/asset.model';
import { ToastService } from '../../../core/services/toast.service';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton/loading-skeleton.component';
import { UsersApi } from '../../users/data/users.api';
import { UserRow } from '../../users/data/users.types';

@Component({
  selector: 'app-asset-list',
  standalone: true,
  imports: [CommonModule, FormsModule, LoadingSkeletonComponent],
  host: { '(document:keydown.escape)': 'closeAssignModal()' },
  templateUrl: './asset-list.component.html'
})
export class AssetListComponent implements OnInit {
  private assetService = inject(AssetService);
  private readonly usersApi = inject(UsersApi);
  private readonly toast = inject(ToastService);

  assets: Asset[] = [];
  loading = false;
  error = '';
  
  showAssignModal = false;
  selectedAsset: Asset | null = null;
  assignToId = '';
  users: UserRow[] = [];

  ngOnInit(): void {
    this.loadAssets();
    this.usersApi.list().then(
      (users) => (this.users = users),
      () => this.toast.error('Failed to load the people you can assign to')
    );
  }

  loadAssets(): void {
    this.loading = true;
    this.assetService.getAssets().subscribe({
      next: (data) => {
        this.assets = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load assets';
        this.loading = false;
      }
    });
  }

  openAssignModal(asset: Asset): void {
    this.selectedAsset = asset;
    this.assignToId = '';
    this.showAssignModal = true;
  }

  closeAssignModal(): void {
    this.showAssignModal = false;
    this.selectedAsset = null;
    this.assignToId = '';
  }

  returnAsset(asset: Asset): void {
    if (!window.confirm(`Mark ${asset.name} as returned?`)) return;

    this.assetService.returnAsset(asset.id).subscribe({
      next: () => {
        this.toast.success('Asset returned');
        this.loadAssets();
      },
      error: () => this.toast.error('Failed to return the asset')
    });
  }

  submitAssign(): void {
    if (!this.selectedAsset || !this.assignToId) return;

    this.assetService.assignAsset(this.selectedAsset.id, { user_id: this.assignToId }).subscribe({
      next: () => {
        this.toast.success('Asset assigned');
        this.loadAssets();
        this.closeAssignModal();
      },
      error: () => {
        this.toast.error('Failed to assign the asset');
      }
    });
  }
}
