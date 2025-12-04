import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Pipe({
  name: 'linkify',
  standalone: true
})
export class LinkifyPipe implements PipeTransform {

  constructor(private sanitizer: DomSanitizer) {}

  transform(text: string | undefined): SafeHtml {
    if (!text) return '';

    // Regex to find URLs (starting with http://, https://, or www.)
    const urlRegex = /(\b(https?|ftp|file):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])|(\bwww\.[a-z0-9-]+\.[a-z]{2,})/ig;

    const linkedText = text.replace(urlRegex, (url) => {
      // Ensure URL has a protocol
      let href = url;
      if (!url.match(/^https?:\/\//i)) {
        href = 'http://' + url;
      }
      // Return HTML string with styling
      return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline font-bold" onclick="event.stopPropagation()">${url}</a>`;
    });

    // Mark as safe HTML so Angular renders it
    return this.sanitizer.bypassSecurityTrustHtml(linkedText);
  }
}