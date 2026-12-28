import {ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, inject, OnInit, signal} from '@angular/core';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {MatAutocomplete, MatAutocompleteSelectedEvent, MatAutocompleteTrigger} from '@angular/material/autocomplete';
import {MatOption} from '@angular/material/core';
import {MatIcon} from '@angular/material/icon';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {MatSnackBar} from '@angular/material/snack-bar';
import {catchError, finalize, forkJoin, Observable, of, switchMap, tap, throwError} from 'rxjs';
import {ArticleGroupService} from '../../services/article-group.service';
import {Article, ArticleGroup} from '../../models/article-group.model';

interface ArticleRow {
  article: Article;
  groupControl: FormControl<string>;
}

@Component({
  selector: 'app-article-group-management',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatOption,
    MatIcon,
    MatProgressSpinner
  ],
  templateUrl: './article-group-management.component.html',
  styleUrl: './article-group-management.component.css'
})
export class ArticleGroupManagementComponent implements OnInit {

  private articleGroupService = inject(ArticleGroupService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  loading = signal(false);
  rows = signal<ArticleRow[]>([]);
  private readonly groups = signal<ArticleGroup[]>([]);
  /** Group name being saved per article id, so that enter and the following blur do not save it twice. */
  private readonly pendingNames = new Map<number, string>();
  searchTerm = signal('');
  unassignedOnly = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      articles: this.articleGroupService.getArticles().pipe(
        catchError(() => {
          this.snackBar.open('Artikel konnten nicht geladen werden', 'Schließen', {duration: 5000});
          return of([] as Article[]);
        })
      ),
      // Without the list only groups that have articles are known
      groups: this.articleGroupService.getGroups().pipe(catchError(() => of([] as ArticleGroup[])))
    }).subscribe(({articles, groups}) => {
      this.groups.set(groups);
      this.rows.set(articles.map(article => ({
        article,
        groupControl: new FormControl<string>(article.groupName ?? '', {nonNullable: true})
      })));
      this.loading.set(false);
      this.cdr.markForCheck();
    });
  }

  readonly filteredRows = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const unassignedOnly = this.unassignedOnly();
    return this.rows().filter(row => {
      if (unassignedOnly && row.article.groupId) {
        return false;
      }
      if (!term) {
        return true;
      }
      return row.article.name.toLowerCase().includes(term)
        || row.article.normalizedName.toLowerCase().includes(term);
    });
  });

  /** All known groups by lower-case name, including groups without articles. */
  private readonly groupsByName = computed(() => {
    const byName = new Map<string, ArticleGroup>();
    for (const {article} of this.rows()) {
      if (article.groupId && article.groupName) {
        byName.set(article.groupName.toLowerCase(), {id: article.groupId, name: article.groupName});
      }
    }
    for (const group of this.groups()) {
      const key = group.name.toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, group);
      }
    }
    return byName;
  });

  /** Group names, sorted for the autocomplete. */
  private readonly groupNames = computed(() =>
    [...this.groupsByName().values()].map(group => group.name).sort((a, b) => a.localeCompare(b, 'de')));

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  toggleUnassignedOnly(): void {
    this.unassignedOnly.update(value => !value);
  }

  filteredGroups(query: string): string[] {
    const q = query.trim().toLowerCase();
    const names = this.groupNames();
    return q ? names.filter(name => name.toLowerCase().includes(q)) : names;
  }

  onGroupSelected(row: ArticleRow, event: MatAutocompleteSelectedEvent): void {
    this.commitName(row, event.option.value as string);
  }

  onGroupCommitted(row: ArticleRow): void {
    this.commitName(row, row.groupControl.value.trim());
  }

  private commitName(row: ArticleRow, name: string): void {
    const articleId = row.article.id;
    if (name === (row.article.groupName ?? '') || this.pendingNames.get(articleId) === name) {
      return;
    }
    if (!name) {
      this.removeAssignment(row);
      return;
    }

    this.pendingNames.set(articleId, name);
    this.findOrCreateGroup(name).pipe(
      switchMap(group => this.articleGroupService.assignArticleToGroup(articleId, group.id).pipe(
        catchError(() => throwError(() => new Error('Zuweisung fehlgeschlagen'))),
        tap(() => this.applyGroup(row, group))
      )),
      finalize(() => {
        if (this.pendingNames.get(articleId) === name) {
          this.pendingNames.delete(articleId);
        }
      })
    ).subscribe({
      next: () => this.snackBar.open('Artikel zugewiesen', 'Schließen', {duration: 2500}),
      error: (error: Error) => this.handleError(row, error.message)
    });
  }

  private findOrCreateGroup(name: string): Observable<ArticleGroup> {
    const existing = this.groupsByName().get(name.toLowerCase());
    if (existing) {
      return of(existing);
    }
    return this.articleGroupService.createGroup(name).pipe(
      catchError(() => throwError(() => new Error('Gruppe konnte nicht angelegt werden'))),
      tap(group => this.groups.update(groups => [...groups, group]))
    );
  }

  removeAssignment(row: ArticleRow): void {
    if (!row.article.groupId) {
      row.groupControl.setValue('', {emitEvent: false});
      return;
    }
    this.articleGroupService.unassignArticle(row.article.id).subscribe({
      next: () => {
        this.applyGroup(row, null);
        this.snackBar.open('Zuweisung entfernt', 'Schließen', {duration: 2500});
      },
      error: () => this.handleError(row, 'Zuweisung konnte nicht entfernt werden')
    });
  }

  private applyGroup(row: ArticleRow, group: ArticleGroup | null): void {
    this.updateRow(row.article.id, {...row.article, groupId: group?.id ?? null, groupName: group?.name ?? null});
    row.groupControl.setValue(group?.name ?? '', {emitEvent: false});
  }

  private updateRow(articleId: number, article: Article): void {
    this.rows.update(list => list.map(row => row.article.id === articleId ? {...row, article} : row));
    this.cdr.markForCheck();
  }

  private handleError(row: ArticleRow, message: string): void {
    row.groupControl.setValue(row.article.groupName ?? '', {emitEvent: false});
    this.snackBar.open(message, 'Schließen', {duration: 4000});
    this.cdr.markForCheck();
  }
}
