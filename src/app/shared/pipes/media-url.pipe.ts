import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';

@Pipe({
  name: 'mediaUrl',
  standalone: true
})
export class MediaUrlPipe implements PipeTransform {
  transform(value: string | null | undefined, maxWidth?: number): string {
    if (!value) return '';
    if (value.includes('res.cloudinary.com') && value.includes('/image/upload/') && !value.includes('/f_auto')) {
      const transforms = maxWidth ? `f_auto,q_auto,w_${maxWidth},c_limit` : 'f_auto,q_auto';
      return value.replace('/image/upload/', `/image/upload/${transforms}/`);
    }
    if (/^(https?:)?\/\//i.test(value) || value.startsWith('blob:') || value.startsWith('data:')) {
      return value;
    }
    return environment.staticURL + value;
  }
}
