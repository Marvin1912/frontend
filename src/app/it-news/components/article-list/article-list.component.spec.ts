import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting, TestRequest} from '@angular/common/http/testing';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {environment} from '../../../../environments/environment';
import {Article} from '../../models/article.model';
import {ArticleListComponent} from './article-list.component';

const ARTICLES_URL = `${environment.apiUrl}/it-news/articles`;

/** Das Backend lässt leere Listen in der Antwort weg: ohne Treffer fehlt `content`. */
const EMPTY_PAGE = {totalElements: 0, totalPages: 0, number: 0, size: 20, last: true};

function article(id: number, source = 'InfoQ'): Article {
  return {
    id, source, title: `Article ${id}`, description: 'Text', link: `https://example.com/${id}`,
    category: 'General', publishedAt: '2027-01-01T10:00:00', fetchedAt: '2027-01-01T10:00:00', isRead: false
  };
}

function page(content: Article[], totalElements = content.length, number = 0) {
  return {content, totalElements, totalPages: Math.ceil(totalElements / 20), number, size: 20, last: true};
}

describe('ArticleListComponent', () => {
  let fixture: ComponentFixture<ArticleListComponent>;
  let http: HttpTestingController;
  let el: HTMLElement;

  const expectArticles = (): TestRequest => http.expectOne(r => r.url === ARTICLES_URL);
  const titles = () => [...el.querySelectorAll('.article-title')].map(t => t.textContent?.trim());
  const button = (label: string) =>
    [...el.querySelectorAll('button')].find(b => b.textContent?.includes(label)) as HTMLButtonElement;

  async function select(id: string, value: string): Promise<void> {
    const box = el.querySelector(`#${id}`) as HTMLSelectElement;
    box.value = value;
    box.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function flush(request: TestRequest, body: object): Promise<void> {
    request.flush(body);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [ArticleListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    fixture = TestBed.createComponent(ArticleListComponent);
    fixture.autoDetectChanges();
    http = TestBed.inject(HttpTestingController);
    el = fixture.nativeElement;
    http.expectOne(`${environment.apiUrl}/it-news/sources`).flush([
      {id: 7, name: 'InfoQ', url: 'x', category: 'General'},
      {id: 9, name: 'Claude Blog', url: 'y', category: 'Claude'}
    ]);
    await flush(expectArticles(), page([article(1), article(2)], 45));
  });

  afterEach(() => http.verify());

  it('shows no articles when the selected source has none', async () => {
    await select('it-news-source', 'Claude Blog');
    const request = expectArticles();
    expect(request.request.params.get('source')).toBe('Claude Blog');
    expect(request.request.params.has('category')).toBe(false);
    await flush(request, EMPTY_PAGE);

    expect(titles()).toEqual([]);
    expect(el.querySelector('.is-loading')).toBeNull();
    expect(el.querySelector('.pagination')).toBeNull();
    expect(el.querySelector('.ui-empty')?.textContent).toContain('No unread articles from Claude Blog');
  });

  it('hides the previous articles as soon as the filter changes', async () => {
    await select('it-news-source', 'Claude Blog');

    expect(titles()).toEqual([]);
    expect(el.querySelector('.pagination')).toBeNull();
    expect(el.querySelector('.ui-empty')?.textContent).toContain('Loading');
    await flush(expectArticles(), page([article(3, 'Claude Blog')]));
    expect(titles()).toEqual(['Article 3']);
  });

  it('ignores the response of an outdated filter', async () => {
    await select('it-news-source', 'InfoQ');
    const outdated = expectArticles();
    await select('it-news-source', 'Claude Blog');
    await flush(expectArticles(), page([article(3, 'Claude Blog')]));

    expect(outdated.cancelled).toBe(true);
    expect(titles()).toEqual(['Article 3']);
  });

  it('keeps the list while paging', async () => {
    button('Next').click();
    await fixture.whenStable();

    expect(titles()).toHaveLength(2);
    await flush(expectArticles(), page([article(21)], 45, 1));
    expect(titles()).toEqual(['Article 21']);
  });

  it('offers read articles and a filter reset when nothing matches', async () => {
    await select('it-news-source', 'Claude Blog');
    await flush(expectArticles(), EMPTY_PAGE);

    button('Show read articles').click();
    await fixture.whenStable();
    const withRead = expectArticles();
    expect(withRead.request.params.get('includeRead')).toBe('true');
    await flush(withRead, EMPTY_PAGE);
    expect(el.querySelector('.ui-empty')?.textContent).toContain('No articles from Claude Blog');
    expect(button('Show read articles')).toBeUndefined();

    button('Reset filters').click();
    await fixture.whenStable();
    const reset = expectArticles();
    expect(reset.request.params.has('source')).toBe(false);
    await flush(reset, page([article(1)]));
    expect((el.querySelector('#it-news-source') as HTMLSelectElement).value).toBe('');
    expect(titles()).toEqual(['Article 1']);
  });

  it('retries after a loading error', async () => {
    await select('it-news-source', 'InfoQ');
    expectArticles().flush('', {status: 502, statusText: 'Bad Gateway'});
    await fixture.whenStable();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('could not be loaded');

    button('Try again').click();
    await fixture.whenStable();
    await flush(expectArticles(), page([article(1)]));
    expect(titles()).toEqual(['Article 1']);
  });

  it('loads the remaining articles when the last one on the page was marked as read', async () => {
    for (const id of [1, 2]) {
      (el.querySelector('[aria-label="Mark as read"]') as HTMLButtonElement).click();
      await flush(http.expectOne(`${ARTICLES_URL}/${id}/read`), {});
    }

    await flush(expectArticles(), page([article(3)], 43));
    expect(titles()).toEqual(['Article 3']);
  });

  it('reports a failed refresh', async () => {
    button('Refresh').click();
    http.expectOne(`${environment.apiUrl}/it-news/fetch`).flush('', {status: 500, statusText: 'Error'});
    await fixture.whenStable();

    expect(el.querySelector('[role=alert]')?.textContent).toContain('Feeds could not be refreshed');
    expect(titles()).toHaveLength(2);
  });
});
