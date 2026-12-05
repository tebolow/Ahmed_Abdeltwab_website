import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';

@Pipe({
  name: 'mediaUrl',
  standalone: true
})
export class MediaUrlPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    if (value.includes('res.cloudinary.com') && value.includes('/image/upload/') && !value.includes('/f_auto')) {
      return value.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
    }
    if (/^(https?:)?\/\//i.test(value) || value.startsWith('blob:') || value.startsWith('data:')) {
      return value;
    }
    return environment.staticURL + value;
  }
}
