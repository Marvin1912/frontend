import {MAT_DIALOG_DATA, MatDialogClose} from '@angular/material/dialog';
import {AfterViewInit, Component, ChangeDetectionStrategy, ElementRef, inject, viewChildren} from '@angular/core';

export interface ArticleDialogData {
  suggestion?: 'a' | 'an' | null;
}

@Component({
  selector: 'app-article-dialog',
  imports: [
    MatDialogClose
  ],
  templateUrl: './article-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ArticleDialogComponent implements AfterViewInit {
  articles: string[] = ['a', 'an'];
  suggestion: string | null = inject<ArticleDialogData | null>(MAT_DIALOG_DATA, {optional: true})?.suggestion ?? null;

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('articleButton');

  ngAfterViewInit(): void {
    if (!this.suggestion) {
      return;
    }
    // Enter confirms the preselected article
    this.buttons().find(b => b.nativeElement.textContent?.trim() === this.suggestion)?.nativeElement.focus();
  }
}
