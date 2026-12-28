import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {MatSnackBar} from '@angular/material/snack-bar';

import {ArticleGroupManagementComponent} from './article-group-management.component';
import {environment} from '../../../../environments/environment';

const API = environment.apiUrl;

describe('ArticleGroupManagementComponent', () => {
  let component: ArticleGroupManagementComponent;
  let fixture: ComponentFixture<ArticleGroupManagementComponent>;
  let http: HttpTestingController;
  let messages: string[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ArticleGroupManagementComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    messages = [];
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockImplementation(message => {
      messages.push(message);
      return undefined as never;
    });
    fixture = TestBed.createComponent(ArticleGroupManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function load(groups: {id: number; name: string}[] = [{id: 7, name: 'Milch'}, {id: 8, name: 'Leer'}]): void {
    http.expectOne(`${API}/articles`).flush([
      {id: 1, name: 'Vollmilch', normalizedName: 'vollmilch', groupId: 7, groupName: 'Milch', purchaseCount: 2},
      {id: 2, name: 'Brot', normalizedName: 'brot', groupId: null, groupName: null, purchaseCount: 1}
    ]);
    http.expectOne(`${API}/article-groups`).flush(groups);
    fixture.detectChanges();
  }

  const row = (id: number) => component.rows().find(r => r.article.id === id)!;
  const input = (index: number): HTMLInputElement => fixture.nativeElement.querySelectorAll('.group-input')[index];

  function type(index: number, value: string): void {
    input(index).value = value;
    input(index).dispatchEvent(new Event('input'));
  }

  it('keeps the old state when the assignment fails', () => {
    load();
    type(1, 'Milch');
    input(1).dispatchEvent(new Event('blur'));
    http.expectOne(`${API}/articles/2/group`).flush('x', {status: 500, statusText: 'Error'});

    expect(messages).toEqual(['Zuweisung fehlgeschlagen']);
    expect(row(2).article.groupId).toBeNull();
    expect(row(2).groupControl.value).toBe('');
  });

  it('keeps the old state when removing the assignment fails', () => {
    load();
    component.removeAssignment(row(1));
    http.expectOne(`${API}/articles/1/group`).flush('x', {status: 500, statusText: 'Error'});

    expect(messages).toEqual(['Zuweisung konnte nicht entfernt werden']);
    expect(row(1).article.groupId).toBe(7);
    expect(row(1).groupControl.value).toBe('Milch');
  });

  it('uses an existing group without articles', () => {
    load();
    type(1, 'leer');
    input(1).dispatchEvent(new Event('blur'));

    const req = http.expectOne(`${API}/articles/2/group`);
    expect(req.request.body).toEqual({groupId: 8});
    req.flush({});
    expect(row(2).article.groupName).toBe('Leer');
    expect(component.filteredGroups('')).toEqual(['Leer', 'Milch']);
  });

  it('creates a new group once for enter and blur', () => {
    load();
    type(1, 'Backwaren');
    input(1).dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter'}));
    input(1).dispatchEvent(new Event('blur'));

    http.expectOne(r => r.method === 'POST' && r.url === `${API}/article-groups`).flush({id: 9, name: 'Backwaren'});
    input(1).dispatchEvent(new Event('blur'));
    http.expectOne(`${API}/articles/2/group`).flush({});

    expect(row(2).article.groupId).toBe(9);
    expect(messages).toEqual(['Artikel zugewiesen']);
  });

  it('reuses a group whose assignment failed after creating it', () => {
    load();
    type(1, 'Backwaren');
    input(1).dispatchEvent(new Event('blur'));
    http.expectOne(r => r.method === 'POST').flush({id: 9, name: 'Backwaren'});
    http.expectOne(`${API}/articles/2/group`).flush('x', {status: 500, statusText: 'Error'});

    type(1, 'Backwaren');
    input(1).dispatchEvent(new Event('blur'));
    http.expectOne(`${API}/articles/2/group`).flush({});
    expect(row(2).article.groupId).toBe(9);
  });

  it('still works with the groups of the articles when the group list fails', () => {
    http.expectOne(`${API}/articles`).flush([
      {id: 1, name: 'Vollmilch', normalizedName: 'vollmilch', groupId: 7, groupName: 'Milch', purchaseCount: 2}
    ]);
    http.expectOne(`${API}/article-groups`).flush('x', {status: 405, statusText: 'Method Not Allowed'});

    expect(component.rows().length).toBe(1);
    expect(component.filteredGroups('')).toEqual(['Milch']);
  });
});
