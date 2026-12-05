import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private http = inject(HttpClient);
  private dataSource = new BehaviorSubject<any>(null);
  currentData = this.dataSource.asObservable();
  private socialsRequest$: Observable<any> | null = null;

  loadData() {
    return this.http.get<any>(`${environment.apiUrl}/data/getData`).pipe(
      tap((res) => {
        if (res?.data) {
          this.dataSource.next(res);
        }
      })
    );
  }

  getSocials(): Observable<any> {
    if (!this.socialsRequest$) {
      this.socialsRequest$ = this.http
        .get<any>(`${environment.apiUrl}/socials/getSocials`)
        .pipe(shareReplay(1));
    }
    return this.socialsRequest$;
  }

  setData(data: any): void {
    this.dataSource.next(data);
  }
}
