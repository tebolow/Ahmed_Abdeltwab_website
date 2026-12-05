import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, from, shareReplay, switchMap, tap } from 'rxjs';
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

  private saveCachedData(res: any): void {
    if (res?.data) {
      this.dataSource.next(res);
      try {
        localStorage.setItem(DATA_CACHE_KEY, JSON.stringify(res));
      } catch {}
    }
  }

  loadData() {
    const prefetched = (window as any).__PREFETCHED_DATA__;
    if (prefetched) {
      (window as any).__PREFETCHED_DATA__ = null;
      return from(prefetched as Promise<any>).pipe(
        switchMap((res) =>
          res?.data ? [res] : this.http.get<any>(`${environment.apiUrl}/data/getData`)
        ),
        catchError(() => this.http.get<any>(`${environment.apiUrl}/data/getData`)),
        tap((res) => this.saveCachedData(res))
      );
    }

    return this.http.get<any>(`${environment.apiUrl}/data/getData`).pipe(
      tap((res) => this.saveCachedData(res))
    );
  }

  getSocials(): Observable<any> {
    if (!this.socialsRequest$) {
      const prefetched = (window as any).__PREFETCHED_SOCIALS__;
      if (prefetched) {
        (window as any).__PREFETCHED_SOCIALS__ = null;
        this.socialsRequest$ = from(prefetched as Promise<any>).pipe(
          switchMap((res) =>
            res?.data ? [res] : this.http.get<any>(`${environment.apiUrl}/socials/getSocials`)
          ),
          catchError(() => this.http.get<any>(`${environment.apiUrl}/socials/getSocials`)),
          shareReplay(1)
        );
      } else {
        this.socialsRequest$ = this.http
          .get<any>(`${environment.apiUrl}/socials/getSocials`)
          .pipe(shareReplay(1));
      }
    }
    return this.socialsRequest$;
  }

  setData(data: any): void {
    this.dataSource.next(data);
  }
}
