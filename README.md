<div class="container">
  <header class="header">
    <h1>OEM Excel Parameter Comparator</h1>
    <p>Group matching descriptions across OEM folders and compare separated parameters.</p>
  </header>

  <section class="control-panel">
    <div class="mode-tabs">
      <button [class.active]="inputMode === 'upload'" (click)="inputMode = 'upload'">
        Upload Root Folder
      </button>
      <button [class.active]="inputMode === 'path'" (click)="inputMode = 'path'">
        Scan Local/Server Path
      </button>
    </div>

    <div class="form-row">
      <div *ngIf="inputMode === 'upload'" class="field">
        <label>Select Parent Folder (containing OEM subfolders)</label>
        <input
          type="file"
          webkitdirectory
          directory
          multiple
          (change)="onFolderSelected($event)"
        />
        <small *ngIf="selectedFiles.length">
          {{ selectedFiles.length }} Excel file(s) ready to upload
        </small>
      </div>

      <div *ngIf="inputMode === 'path'" class="field">
        <label>Root Folder Path on Server</label>
        <input
          type="text"
          [(ngModel)]="serverFolderPath"
          placeholder="e.g., C:\OEM_Folders or /data/oems"
        />
      </div>

      <div class="field">
        <label>Description Column Header</label>
        <input
          type="text"
          [(ngModel)]="descriptionColumn"
          placeholder="Description"
        />
      </div>

      <button
        class="primary-btn"
        [disabled]="loading || (inputMode === 'upload' ? !selectedFiles.length : !serverFolderPath.trim())"
        (click)="processFiles()"
      >
        {{ loading ? 'Processing...' : 'Compare Parameters' }}
      </button>
    </div>

    <div *ngIf="errorMessage" class="error">{{ errorMessage }}</div>
  </section>

  <section *ngIf="result" class="results-section">
    <div class="summary-bar">
      <span><strong>Files:</strong> {{ result.totalFilesProcessed }}</span>
      <span><strong>OEMs:</strong> {{ result.oemsDetected.join(', ') }}</span>
      <span><strong>Descriptions Matched:</strong> {{ filteredGroups.length }}</span>
      <button class="secondary-btn" (click)="downloadExport()">Export to Excel</button>
    </div>

    <div class="filters">
      <input
        type="text"
        [(ngModel)]="searchTerm"
        placeholder="Search by description..."
      />

      <select [(ngModel)]="selectedOem">
        <option value="ALL">All OEMs</option>
        <option *ngFor="let oem of result.oemsDetected" [value]="oem">{{ oem }}</option>
      </select>

      <label class="checkbox">
        <input type="checkbox" [(ngModel)]="onlySharedDescriptions" />
        Shared across 2+ OEMs only
      </label>

      <label class="checkbox">
        <input type="checkbox" [(ngModel)]="onlyDifferences" />
        Only show differing parameters
      </label>
    </div>

    <div *ngFor="let group of filteredGroups" class="group-card">
      <div class="group-header">
        <h3>{{ group.description }}</h3>
        <span class="badge">{{ group.oemCount }} OEM(s)</span>
      </div>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Parameter</th>
              <th *ngFor="let oem of result.oemsDetected">{{ oem }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              *ngFor="let param of group.parameterKeys"
              [class.diff-row]="isParameterDifferent(group, param)"
            >
              <td class="param-name">{{ param }}</td>
              <td *ngFor="let oem of result.oemsDetected">
                {{ getParameterValue(group, oem, param) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</div>



2

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ComparisonResponse } from '../models/oem-comparison';

@Injectable({
  providedIn: 'root'
})
export class OemComparisonService {
  private readonly baseUrl = '/api/oem';

  constructor(private http: HttpClient) {}

  uploadFolders(
    files: File[],
    descriptionColumn: string
  ): Observable<ComparisonResponse> {
    const formData = new FormData();
    formData.append('descriptionColumn', descriptionColumn);

    const relativePaths: string[] = [];
    for (const file of files) {
      formData.append('files', file, file.name);
      // webkitRelativePath preserves "Root/OEM_A/file1.xlsx"
      relativePaths.push(file.webkitRelativePath || file.name);
    }
    formData.append('relativePaths', JSON.stringify(relativePaths));

    return this.http.post<ComparisonResponse>(`${this.baseUrl}/upload`, formData);
  }

  scanServerFolder(
    folderPath: string,
    descriptionColumn: string
  ): Observable<ComparisonResponse> {
    return this.http.post<ComparisonResponse>(`${this.baseUrl}/scan-path`, {
      folderPath,
      descriptionColumn
    });
  }

  exportExcel(groups: any[]): Observable<Blob> {
    return this.http.post(`${this.baseUrl}/export`, { groups }, {
      responseType: 'blob'
    });
  }
}


3
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ComparisonResponse } from '../models/oem-comparison';

@Injectable({
  providedIn: 'root'
})
export class OemComparisonService {
  private readonly baseUrl = '/api/oem';

  constructor(private http: HttpClient) {}

  uploadFolders(
    files: File[],
    descriptionColumn: string
  ): Observable<ComparisonResponse> {
    const formData = new FormData();
    formData.append('descriptionColumn', descriptionColumn);

    const relativePaths: string[] = [];
    for (const file of files) {
      formData.append('files', file, file.name);
      // webkitRelativePath preserves "Root/OEM_A/file1.xlsx"
      relativePaths.push(file.webkitRelativePath || file.name);
    }
    formData.append('relativePaths', JSON.stringify(relativePaths));

    return this.http.post<ComparisonResponse>(`${this.baseUrl}/upload`, formData);
  }

  scanServerFolder(
    folderPath: string,
    descriptionColumn: string
  ): Observable<ComparisonResponse> {
    return this.http.post<ComparisonResponse>(`${this.baseUrl}/scan-path`, {
      folderPath,
      descriptionColumn
    });
  }

  exportExcel(groups: any[]): Observable<Blob> {
    return this.http.post(`${this.baseUrl}/export`, { groups }, {
      responseType: 'blob'
    });
  }
}


4

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OemComparisonService } from '../../services/oem-comparison.service';
import { ComparisonResponse, DescriptionGroup } from '../../models/oem-comparison';

@Component({
  selector: 'app-oem-comparator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './oem-comparator.component.html',
  styleUrls: ['./oem-comparator.component.css']
})
export class OemComparatorComponent {
  inputMode: 'upload' | 'path' = 'upload';
  selectedFiles: File[] = [];
  serverFolderPath = '';
  descriptionColumn = 'Description';

  loading = false;
  errorMessage = '';
  result: ComparisonResponse | null = null;

  // Filters
  searchTerm = '';
  selectedOem = 'ALL';
  onlySharedDescriptions = false;
  onlyDifferences = false;

  constructor(private comparisonService: OemComparisonService) {}

  onFolderSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    // Keep only .xlsx / .xls files
    this.selectedFiles = Array.from(input.files).filter((file) =>
      /\.(xlsx|xls)$/i.test(file.name)
    );
    this.errorMessage = this.selectedFiles.length
      ? ''
      : 'No .xlsx or .xls files were found in the selected folders.';
  }

  processFiles(): void {
    this.errorMessage = '';
    this.loading = true;

    const request$ =
      this.inputMode === 'upload'
        ? this.comparisonService.uploadFolders(this.selectedFiles, this.descriptionColumn)
        : this.comparisonService.scanServerFolder(this.serverFolderPath, this.descriptionColumn);

    request$.subscribe({
      next: (data) => {
        this.result = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to process Excel files.';
        this.loading = false;
      }
    });
  }

  get filteredGroups(): DescriptionGroup[] {
    if (!this.result) return [];

    return this.result.groups.filter((group) => {
      const matchesSearch =
        !this.searchTerm.trim() ||
        group.description.toLowerCase().includes(this.searchTerm.trim().toLowerCase());

      const matchesOem =
        this.selectedOem === 'ALL' ||
        group.entries.some((e) => e.oem === this.selectedOem);

      const matchesShared = !this.onlySharedDescriptions || group.oemCount > 1;
      const matchesDiff = !this.onlyDifferences || group.hasDifferences;

      return matchesSearch && matchesOem && matchesShared && matchesDiff;
    });
  }

  getParameterValue(group: DescriptionGroup, oem: string, paramKey: string): string {
    const matches = group.entries.filter((e) => e.oem === oem);
    if (!matches.length) return '—';

    const values = matches
      .map((m) => m.parameters[paramKey])
      .filter((v) => v !== null && v !== undefined && v !== '');

    return values.length ? values.join(' | ') : '—';
  }

  isParameterDifferent(group: DescriptionGroup, paramKey: string): boolean {
    if (!this.result) return false;
    const distinct = new Set<string>();
    for (const entry of group.entries) {
      const val = entry.parameters[paramKey];
      if (val !== null && val !== undefined && val !== '') {
        distinct.add(String(val).trim());
      }
    }
    return distinct.size > 1;
  }

  downloadExport(): void {
    if (!this.filteredGroups.length) return;
    this.comparisonService.exportExcel(this.filteredGroups).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'oem-parameter-comparison.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.errorMessage = 'Could not export the comparison file.';
      }
    });
  }
}


5

<div class="container">
  <header class="header">
    <h1>OEM Excel Parameter Comparator</h1>
    <p>Group matching descriptions across OEM folders and compare separated parameters.</p>
  </header>

  <section class="control-panel">
    <div class="mode-tabs">
      <button [class.active]="inputMode === 'upload'" (click)="inputMode = 'upload'">
        Upload Root Folder
      </button>
      <button [class.active]="inputMode === 'path'" (click)="inputMode = 'path'">
        Scan Local/Server Path
      </button>
    </div>

    <div class="form-row">
      <div *ngIf="inputMode === 'upload'" class="field">
        <label>Select Parent Folder (containing OEM subfolders)</label>
        <input
          type="file"
          webkitdirectory
          directory
          multiple
          (change)="onFolderSelected($event)"
        />
        <small *ngIf="selectedFiles.length">
          {{ selectedFiles.length }} Excel file(s) ready to upload
        </small>
      </div>

      <div *ngIf="inputMode === 'path'" class="field">
        <label>Root Folder Path on Server</label>
        <input
          type="text"
          [(ngModel)]="serverFolderPath"
          placeholder="e.g., C:\OEM_Folders or /data/oems"
        />
      </div>

      <div class="field">
        <label>Description Column Header</label>
        <input
          type="text"
          [(ngModel)]="descriptionColumn"
          placeholder="Description"
        />
      </div>

      <button
        class="primary-btn"
        [disabled]="loading || (inputMode === 'upload' ? !selectedFiles.length : !serverFolderPath.trim())"
        (click)="processFiles()"
      >
        {{ loading ? 'Processing...' : 'Compare Parameters' }}
      </button>
    </div>

    <div *ngIf="errorMessage" class="error">{{ errorMessage }}</div>
  </section>

  <section *ngIf="result" class="results-section">
    <div class="summary-bar">
      <span><strong>Files:</strong> {{ result.totalFilesProcessed }}</span>
      <span><strong>OEMs:</strong> {{ result.oemsDetected.join(', ') }}</span>
      <span><strong>Descriptions Matched:</strong> {{ filteredGroups.length }}</span>
      <button class="secondary-btn" (click)="downloadExport()">Export to Excel</button>
    </div>

    <div class="filters">
      <input
        type="text"
        [(ngModel)]="searchTerm"
        placeholder="Search by description..."
      />

      <select [(ngModel)]="selectedOem">
        <option value="ALL">All OEMs</option>
        <option *ngFor="let oem of result.oemsDetected" [value]="oem">{{ oem }}</option>
      </select>

      <label class="checkbox">
        <input type="checkbox" [(ngModel)]="onlySharedDescriptions" />
        Shared across 2+ OEMs only
      </label>

      <label class="checkbox">
        <input type="checkbox" [(ngModel)]="onlyDifferences" />
        Only show differing parameters
      </label>
    </div>

    <div *ngFor="let group of filteredGroups" class="group-card">
      <div class="group-header">
        <h3>{{ group.description }}</h3>
        <span class="badge">{{ group.oemCount }} OEM(s)</span>
      </div>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Parameter</th>
              <th *ngFor="let oem of result.oemsDetected">{{ oem }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              *ngFor="let param of group.parameterKeys"
              [class.diff-row]="isParameterDifferent(group, param)"
            >
              <td class="param-name">{{ param }}</td>
              <td *ngFor="let oem of result.oemsDetected">
                {{ getParameterValue(group, oem, param) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</div>


6

.container { max-width: 1200px; margin: 24px auto; padding: 0 16px; font-family: system-ui, sans-serif; }
.header h1 { margin: 0 0 6px; }
.header p { margin: 0 0 20px; color: #555; }

.control-panel { background: #f8f9fb; border: 1px solid #e2e6ee; border-radius: 10px; padding: 16px; margin-bottom: 24px; }
.mode-tabs { display: flex; gap: 8px; margin-bottom: 14px; }
.mode-tabs button { padding: 8px 14px; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; }
.mode-tabs button.active { background: #1d4ed8; color: #fff; border-color: #1d4ed8; }

.form-row { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end; }
.field { display: flex; flex-direction: column; gap: 6px; min-width: 240px; flex: 1; }
.field input[type="text"] { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; }

.primary-btn { padding: 10px 18px; background: #1d4ed8; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; }
.primary-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.secondary-btn { padding: 8px 14px; background: #0f766e; color: #fff; border: none; border-radius: 6px; cursor: pointer; }

.error { margin-top: 12px; color: #b91c1c; font-weight: 500; }
.summary-bar { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 20px; }
.filters input[type="text"], .filters select { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 6px; }
.checkbox { display: flex; align-items: center; gap: 6px; font-size: 14px; }

.group-card { border: 1px solid #e2e6ee; border-radius: 10px; margin-bottom: 18px; overflow: hidden; background: #fff; }
.group-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #f1f5f9; }
.group-header h3 { margin: 0; font-size: 16px; }
.badge { background: #dbeafe; color: #1e40af; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }

.table-wrapper { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { text-align: left; padding: 10px 14px; border-top: 1px solid #e2e6ee; }
th { background: #fafafa; font-weight: 600; }
.param-name { font-weight: 600; color: #1e293b; }
.diff-row { background: #fef9c3; }


7

import { Component } from '@angular/core';
import { OemComparatorComponent } from './components/oem-comparator/oem-comparator.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [OemComparatorComponent],
  template: `<app-oem-comparator></app-oem-comparator>`
})
export class AppComponent {}


