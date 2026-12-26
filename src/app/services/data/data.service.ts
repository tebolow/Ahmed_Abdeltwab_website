import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, EMPTY, Observable, catchError, concat, from, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

const DATA_CACHE_KEY = 'portfolio_site_data_v1';
const PROJECTS_CACHE_KEY = 'portfolio_projects_v1';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private http = inject(HttpClient);
  private staticSnapshot = (window as any).__STATIC_SNAPSHOT__ || null;
  private dataSource = new BehaviorSubject<any>(
    this.staticSnapshot?.data || this.readStorage(DATA_CACHE_KEY)
  );
  currentData = this.dataSource.asObservable();

  private projectsSource = new BehaviorSubject<any[] | null>(
    this.staticSnapshot?.projects?.data || this.readStorage(PROJECTS_CACHE_KEY)
  );
  private socialsRequest$: Observable<any> | null = null;
  private projectsRequest$: Observable<any> | null = null;

  private readStorage(key: string): any {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: any): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  private saveCachedData(res: any): void {
    if (res?.data) {
      this.dataSource.next(res);
      this.writeStorage(DATA_CACHE_KEY, res);
    }
  }

  loadData() {
    if (this.staticSnapshot?.data?.data) {
      this.saveCachedData(this.staticSnapshot.data);
      return of(this.staticSnapshot.data);
    }

    const prefetched = (window as any).__PREFETCHED_DATA__;
    if (prefetched) {
      (window as any).__PREFETCHED_DATA__ = null;
      return from(prefetched as Promise<any>).pipe(
        switchMap((res) =>
          res?.data ? of(res) : this.http.get<any>(`${environment.apiUrl}/data/getData`)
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
      if (this.staticSnapshot?.socials?.data) {
        this.socialsRequest$ = of(this.staticSnapshot.socials).pipe(shareReplay(1));
        return this.socialsRequest$;
      }
      const prefetched = (window as any).__PREFETCHED_SOCIALS__;
      if (prefetched) {
        (window as any).__PREFETCHED_SOCIALS__ = null;
        this.socialsRequest$ = from(prefetched as Promise<any>).pipe(
          switchMap((res) =>
            res?.data ? of(res) : this.http.get<any>(`${environment.apiUrl}/socials/getSocials`)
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

  getProjects(): Observable<any[]> {
    if (!this.projectsRequest$) {
      if (this.staticSnapshot?.projects?.data) {
        const list = this.staticSnapshot.projects.data;
        this.projectsSource.next(list);
        this.writeStorage(PROJECTS_CACHE_KEY, list);
        this.projectsRequest$ = of(list).pipe(shareReplay(1));
        return this.projectsRequest$;
      }
      const prefetched = (window as any).__PREFETCHED_PROJECTS__;
      const network$ = prefetched
        ? (() => {
            (window as any).__PREFETCHED_PROJECTS__ = null;
            return from(prefetched as Promise<any>).pipe(
              switchMap((res) =>
                res?.data ? of(res) : this.http.get<any>(`${environment.apiUrl}/projects/getProjects`)
              ),
              catchError(() => this.http.get<any>(`${environment.apiUrl}/projects/getProjects`))
            );
          })()
        : this.http.get<any>(`${environment.apiUrl}/projects/getProjects`);

      this.projectsRequest$ = network$.pipe(
        map((res) => res?.data || []),
        tap((list) => {
          this.projectsSource.next(list);
          this.writeStorage(PROJECTS_CACHE_KEY, list);
        }),
        shareReplay(1)
      );
    }
    return this.projectsRequest$;
  }

  getCachedProjectsSnapshot(): any[] | null {
    return this.projectsSource.value;
  }

  getProjectById(id: string): Observable<any> {
    const cached = this.projectsSource.value?.find((p) => p._id === id);
    const fresh$ = this.http.get<any>(`${environment.apiUrl}/projects/getProject/${id}?fresh=1`).pipe(
      tap((res) => {
        const updated = res?.data;
        if (!updated || !this.projectsSource.value) return;
        const next = this.projectsSource.value.map((p) => (p._id === id ? updated : p));
        this.projectsSource.next(next);
        this.writeStorage(PROJECTS_CACHE_KEY, next);
      }),
      catchError(() => EMPTY)
    );
    if (cached) {
      return concat(of({ data: cached }), fresh$);
    }
    return this.http.get<any>(`${environment.apiUrl}/projects/getProject/${id}?fresh=1`);
  }

  setData(data: any): void {
    this.dataSource.next(data);
  }
}
