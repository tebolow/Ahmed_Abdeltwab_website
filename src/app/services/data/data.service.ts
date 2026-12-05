import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

const DATA_CACHE_KEY = 'portfolio_site_data_v1';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private http = inject(HttpClient);
  private dataSource = new BehaviorSubject<any>(this.readCachedData());
  currentData = this.dataSource.asObservable();
  private socialsRequest$: Observable<any> | null = null;

  private readCachedData(): any {
    try {
      const raw = localStorage.getItem(DATA_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  loadData() {
    return this.http.get<any>(`${environment.apiUrl}/data/getData`).pipe(
      tap((res) => {
        if (res?.data) {
          this.dataSource.next(res);
          try {
            localStorage.setItem(DATA_CACHE_KEY, JSON.stringify(res));
          } catch {}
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
