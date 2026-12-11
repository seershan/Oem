import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ComparisonResponse, DescriptionGroup } from '../models/oem-comparison';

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

  exportExcel(groups: DescriptionGroup[]): Observable<Blob> {
    return this.http.post<Blob>(`${this.baseUrl}/export`, { groups }, {
      responseType: 'blob' as 'json'
    });
  }
}
