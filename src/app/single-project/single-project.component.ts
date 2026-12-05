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
  @ViewChild('demoVideo') demoVideo?: ElementRef<HTMLVideoElement>;

  project: any = null;
  galleryImages: string[] = [];
  currentIndex = 0;
  isLoading = true;
  errorMessage = '';

  // Image Lightbox & Zoom state
  zoomLevel = 1;
  isLightboxOpen = false;

  // Video Player state
  isPlaying = false;
  isMuted = false;
  playbackRate = 1;
  currentTime = 0;
  duration = 0;
  readonly speedOptions = [0.5, 1, 1.25, 1.5, 2];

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
    this.zoomLevel = Math.min(3, +(this.zoomLevel + 0.5).toFixed(1));
  }

  zoomOut(): void {
    this.zoomLevel = Math.max(1, +(this.zoomLevel - 0.5).toFixed(1));
  }

  resetZoom(): void {
    this.zoomLevel = 1;
  }

  onLightboxWheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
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

  // Video Controls
  togglePlay(): void {
    const video = this.demoVideo?.nativeElement;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  }

  skipVideo(seconds: number): void {
    const video = this.demoVideo?.nativeElement;
    if (!video) return;
    const target = Math.max(0, Math.min(video.duration || 0, video.currentTime + seconds));
    video.currentTime = target;
  }

  setPlaybackRate(rate: number): void {
    this.playbackRate = rate;
    const video = this.demoVideo?.nativeElement;
    if (video) {
      video.playbackRate = rate;
    }
  }

  toggleMute(): void {
    const video = this.demoVideo?.nativeElement;
    if (!video) return;
    video.muted = !video.muted;
    this.isMuted = video.muted;
  }

  onSeek(event: Event): void {
    const video = this.demoVideo?.nativeElement;
    const input = event.target as HTMLInputElement;
    if (video) {
      video.currentTime = Number(input.value);
    }
  }

  onVideoTimeUpdate(): void {
    const video = this.demoVideo?.nativeElement;
    if (video) {
      this.currentTime = video.currentTime || 0;
    }
  }

  onVideoMetadata(): void {
    const video = this.demoVideo?.nativeElement;
    if (video) {
      this.duration = video.duration || 0;
    }
  }

  toggleVideoFullscreen(): void {
    const video = this.demoVideo?.nativeElement;
    if (!video) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      video.requestFullscreen?.().catch(() => {});
    }
  }

  formatTime(totalSeconds: number): string {
    if (!isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  goBack(): void {
    this.router.navigate(['/portfolio']);
  }
}
