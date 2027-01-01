import {Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Article, ArticlePage, FeedSource} from '../../models/article.model';
import {ArticleService} from '../../services/article.service';
import {Subscription} from 'rxjs';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-article-list',
  imports: [
    FormsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCheckboxModule,
    MatTooltipModule
  ],
  templateUrl: './article-list.component.html',
  styleUrl: './article-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArticleListComponent implements OnInit {

  articles: Article[] = [];
  sources: FeedSource[] = [];
  filteredSources: FeedSource[] = [];
  categories: string[] = [];

  selectedCategory = '';
  selectedSource = '';
  currentPage = 0;
  totalPages = 0;
  totalElements = 0;
  showRead = false;
  loading = false;
  loadError = false;
  fetching = false;
  fetchError = false;

  private articlesRequest?: Subscription;

  constructor(
    private articleService: ArticleService,
    private cdr: ChangeDetectorRef
  ) {
  }

  ngOnInit(): void {
    this.loadSources();
    this.loadArticles();
  }

  loadSources(): void {
    this.articleService.getSources().subscribe(sources => {
      this.sources = sources;
      this.categories = [...new Set(sources.map(s => s.category))];
      this.updateFilteredSources();
      this.cdr.markForCheck();
    });
  }

  loadArticles(): void {
    this.loading = true;
    this.loadError = false;
    this.cdr.markForCheck();
    // Antworten zu einem überholten Filter dürfen die Liste nicht mehr überschreiben
    this.articlesRequest?.unsubscribe();
    this.articlesRequest = this.articleService
      .getArticles(
        this.currentPage,
        PAGE_SIZE,
        this.selectedCategory || undefined,
        this.selectedSource || undefined,
        this.showRead
      )
      .subscribe({
        next: (page: ArticlePage) => {
          this.articles = page.content;
          this.totalPages = page.totalPages;
          this.totalElements = page.totalElements;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.loading = false;
          this.loadError = true;
          this.cdr.markForCheck();
        }
      });
  }

  updateFilteredSources(): void {
    this.filteredSources = this.selectedCategory
      ? this.sources.filter(s => s.category === this.selectedCategory)
      : [...this.sources];
  }

  onCategoryChange(): void {
    this.updateFilteredSources();
    if (this.selectedSource &&
        !this.filteredSources.some(s => s.name === this.selectedSource)) {
      this.selectedSource = '';
    }
    this.applyFilter();
  }

  onSourceChange(): void {
    this.applyFilter();
  }

  onShowReadChange(): void {
    this.applyFilter();
  }

  showReadArticles(): void {
    this.showRead = true;
    this.applyFilter();
  }

  resetFilters(): void {
    this.selectedCategory = '';
    this.selectedSource = '';
    this.updateFilteredSources();
    this.applyFilter();
  }

  get hasFilter(): boolean {
    return !!(this.selectedCategory || this.selectedSource);
  }

  get emptyMessage(): string {
    const subject = this.showRead ? 'No articles' : 'No unread articles';
    if (this.selectedSource) {
      return `${subject} from ${this.selectedSource}`;
    }
    return this.selectedCategory ? `${subject} in ${this.selectedCategory}` : subject;
  }

  /** Lädt die erste Seite neu; die bisherigen Artikel passen nicht mehr zum Filter und verschwinden sofort. */
  private applyFilter(): void {
    this.articles = [];
    this.totalPages = 0;
    this.currentPage = 0;
    this.loadArticles();
  }

  markAsRead(event: Event, article: Article): void {
    event.preventDefault();
    event.stopPropagation();
    this.articleService.markAsRead(article.id).subscribe(() => {
      article.isRead = true;
      if (!this.showRead) {
        this.articles = this.articles.filter(a => a.id !== article.id);
        this.totalElements--;
        if (this.articles.length === 0 && this.totalElements > 0) {
          // Nachrückende Artikel laden; war es die letzte Seite, auf die neue letzte zurückgehen
          this.currentPage = Math.min(this.currentPage, Math.ceil(this.totalElements / PAGE_SIZE) - 1);
          this.loadArticles();
        }
      }
      this.cdr.markForCheck();
    });
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadArticles();
    }
  }

  prevPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadArticles();
    }
  }

  refreshFeeds(): void {
    this.fetching = true;
    this.fetchError = false;
    this.cdr.markForCheck();
    this.articleService.triggerFetch().subscribe({
      next: () => {
        this.fetching = false;
        this.currentPage = 0;
        this.loadArticles();
      },
      error: () => {
        this.fetching = false;
        this.fetchError = true;
        this.cdr.markForCheck();
      }
    });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) {
      return '';
    }
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

}
