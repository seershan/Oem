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

  searchTerm = '';
  selectedOem = 'ALL';
  onlySharedDescriptions = false;
  onlyDifferences = false;

  constructor(private comparisonService: OemComparisonService) {}

  onFolderSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    this.selectedFiles = Array.from(input.files).filter(
      (file) => /\.(xlsx|xls)$/i.test(file.name) && !file.name.startsWith('~$')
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
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');

    return values.length ? values.join(' | ') : '—';
  }

  isParameterDifferent(group: DescriptionGroup, paramKey: string): boolean {
    const distinct = new Set<string>();
    for (const entry of group.entries) {
      const val = entry.parameters[paramKey];
      if (val !== null && val !== undefined && String(val).trim() !== '') {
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
