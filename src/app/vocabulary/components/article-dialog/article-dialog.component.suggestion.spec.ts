import {TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';

import {ArticleDialogComponent} from './article-dialog.component';

function create(data?: unknown, attach = false) {
  const close = vi.fn();
  TestBed.configureTestingModule({
    imports: [ArticleDialogComponent],
    providers: [
      {provide: MatDialogRef, useValue: {close}},
      ...(data === undefined ? [] : [{provide: MAT_DIALOG_DATA, useValue: data}])
    ]
  });
  const fixture = TestBed.createComponent(ArticleDialogComponent);
  if (attach) {
    document.body.appendChild(fixture.nativeElement);
  }
  fixture.detectChanges();
  const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
  return {fixture, buttons};
}

describe('ArticleDialogComponent suggestion', () => {
  it('highlights and focuses the suggested article', () => {
    const {fixture, buttons} = create({suggestion: 'an'}, true);

    const an = buttons.find(b => b.textContent?.trim() === 'an')!;
    const a = buttons.find(b => b.textContent?.trim() === 'a')!;
    expect(an.getAttribute('aria-pressed')).toBe('true');
    expect(an.classList).toContain('ui-btn--amber');
    expect(a.getAttribute('aria-pressed')).toBe('false');
    expect(a.classList).not.toContain('ui-btn--amber');
    expect(document.activeElement).toBe(an);
    fixture.nativeElement.remove();
  });

  it('shows no preselection without suggestion (null)', () => {
    const {buttons} = create({suggestion: null});
    expect(buttons.length).toBe(2);
    for (const b of buttons) {
      expect(b.getAttribute('aria-pressed')).toBeNull();
      expect(b.classList).toContain('ui-btn--amber');
    }
  });

  it('works without any dialog data', () => {
    const {buttons} = create();
    expect(buttons.map(b => b.textContent?.trim())).toEqual(['a', 'an']);
  });
});
