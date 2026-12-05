import { Component, ElementRef, HostListener, inject, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../services/data/data.service';
import { TechIconComponent } from '../shared/tech-icon/tech-icon.component';
import { MediaUrlPipe } from '../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-single-project',
  standalone: true,
  imports: [TechIconComponent, MediaUrlPipe],
  templateUrl: './single-project.component.html',
  styleUrl: './single-project.component.css'
})
export class SingleProjectComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dataService = inject(DataService);

  @ViewChild('lightboxDialog') lightboxDialog?: ElementRef<HTMLDialogElement>;

  project: any = null;
  galleryImages: string[] = [];
  currentIndex = 0;
  isLoading = true;
  errorMessage = '';

  // Image Lightbox Zoom & Pan state
  zoomLevel = 1;
  panX = 0;
  panY = 0;
  isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private panStartX = 0;
  private panStartY = 0;
  private didDrag = false;
  isLightboxOpen = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/portfolio']);
      return;
    }

    this.dataService.getProjectById(id).subscribe({
      next: (res) => {
        this.project = res?.data || null;
        if (this.project) {
          const all = [this.project.thumb, ...(this.project.imgs || [])].filter(Boolean);
          this.galleryImages = Array.from(new Set(all));
          this.currentIndex = 0;
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = 'Project not found.';
        this.isLoading = false;
      }
    });
  }

  get mainImg(): string {
    return this.galleryImages[this.currentIndex] || '';
  }

  selectImage(index: number): void {
    this.currentIndex = index;
    this.resetZoom();
  }

  prevImage(): void {
    if (this.galleryImages.length < 2) return;
    this.currentIndex = (this.currentIndex - 1 + this.galleryImages.length) % this.galleryImages.length;
    this.resetZoom();
  }

  nextImage(): void {
    if (this.galleryImages.length < 2) return;
    this.currentIndex = (this.currentIndex + 1) % this.galleryImages.length;
    this.resetZoom();
  }

  openLightbox(): void {
    const dialog = this.lightboxDialog?.nativeElement;
    if (!dialog) return;
    this.resetZoom();
    this.isLightboxOpen = true;
    dialog.showModal();
  }

  closeLightbox(): void {
    this.lightboxDialog?.nativeElement.close();
  }

  onDialogClose(): void {
    this.isLightboxOpen = false;
    this.resetZoom();
  }

  onDialogPointerDown(event: PointerEvent): void {
    const dialog = this.lightboxDialog?.nativeElement;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    if (event.target === dialog) {
      this.closeLightbox();
    }
  }

  zoomIn(): void {
    this.zoomLevel = Math.min(3.5, +(this.zoomLevel + 0.5).toFixed(2));
  }

  zoomOut(): void {
    this.zoomLevel = Math.max(1, +(this.zoomLevel - 0.5).toFixed(2));
    if (this.zoomLevel === 1) {
      this.panX = 0;
      this.panY = 0;
    }
  }

  resetZoom(): void {
    this.zoomLevel = 1;
    this.panX = 0;
    this.panY = 0;
    this.isDragging = false;
  }

  toggleLightboxZoom(): void {
    if (this.didDrag) {
      this.didDrag = false;
      return;
    }
    if (this.zoomLevel > 1) {
      this.resetZoom();
    } else {
      this.zoomLevel = 2;
    }
  }

  onLightboxPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    this.didDrag = false;
    if (this.zoomLevel <= 1) return;
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.panStartX = this.panX;
    this.panStartY = this.panY;
    (event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
  }

  onLightboxPointerMove(event: PointerEvent): void {
    if (!this.isDragging) return;
    const dx = event.clientX - this.dragStartX;
    const dy = event.clientY - this.dragStartY;
    if (Math.hypot(dx, dy) > 4) {
      this.didDrag = true;
    }
    this.panX = this.panStartX + dx;
    this.panY = this.panStartY + dy;
  }

  onLightboxPointerUp(event: PointerEvent): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    (event.currentTarget as HTMLElement)?.releasePointerCapture?.(event.pointerId);
  }

  onLightboxWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.25 : -0.25;
    const next = Math.min(3.5, Math.max(1, +(this.zoomLevel + delta).toFixed(2)));
    this.zoomLevel = next;
    if (next === 1) {
      this.panX = 0;
      this.panY = 0;
    }
  }

  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.isLightboxOpen) return;
    if (event.key === 'ArrowLeft') {
      this.prevImage();
    } else if (event.key === 'ArrowRight') {
      this.nextImage();
    } else if (event.key === '+' || event.key === '=') {
      this.zoomIn();
    } else if (event.key === '-') {
      this.zoomOut();
    } else if (event.key === '0') {
      this.resetZoom();
    }
  }

  goBack(): void {
    this.router.navigate(['/portfolio']);
  }
}
