import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AssetService } from '../../../core/services/asset.service';
import { Asset } from '../../../core/models/asset.model';

@Component({
  selector: 'app-asset-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-list.component.html',
  styleUrl: './asset-list.component.css'
})
export class AssetListComponent implements OnInit {
  private assetService = inject(AssetService);

  assets: Asset[] = [];
  loading = false;
  error = '';
  
  showAssignModal = false;
  selectedAsset: Asset | null = null;
  assignToId = '';

  ngOnInit(): void {
    this.loadAssets();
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

  submitAssign(): void {
    if (!this.selectedAsset || !this.assignToId) return;

    this.assetService.assignAsset(this.selectedAsset.id, { user_id: this.assignToId }).subscribe({
      next: () => {
        this.loadAssets();
        this.closeAssignModal();
      },
      error: () => {
        alert('Failed to assign asset');
      }
    });
  }
}
