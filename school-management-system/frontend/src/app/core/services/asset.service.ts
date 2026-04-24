import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Asset, AssignAssetPayload } from '../models/asset.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AssetService {
  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl || 'http://localhost:3000/api'}/assets`;

  getAssets(): Observable<Asset[]> {
    return this.http.get<unknown>(this.apiUrl).pipe(map((response) => this.extractList(response)));
  }

  getAsset(id: string): Observable<Asset> {
    return this.http.get<Asset>(`${this.apiUrl}/${id}`);
  }

  createAsset(asset: Partial<Asset>): Observable<Asset> {
    return this.http.post<Asset>(this.apiUrl, asset);
  }

  updateAsset(id: string, asset: Partial<Asset>): Observable<Asset> {
    return this.http.put<Asset>(`${this.apiUrl}/${id}`, asset);
  }

  assignAsset(id: string, payload: AssignAssetPayload): Observable<Asset> {
    return this.http.post<unknown>(`${this.apiUrl}/${id}/assign`, payload).pipe(map((response) => this.extractItem(response)));
  }

  deleteAsset(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  private extractList(response: unknown): Asset[] {
    if (Array.isArray(response)) return response as Asset[];
    if (!response || typeof response !== 'object') return [];

    const directData = (response as { data?: unknown }).data;
    if (Array.isArray(directData)) return directData as Asset[];
    if (directData && typeof directData === 'object') {
      const nestedData = (directData as { data?: unknown }).data;
      if (Array.isArray(nestedData)) return nestedData as Asset[];
    }

    return [];
  }

  private extractItem(response: unknown): Asset {
    if (response && typeof response === 'object' && 'data' in response) {
      const data = (response as { data?: unknown }).data;
      if (data) return data as Asset;
    }
    return response as Asset;
  }
}
