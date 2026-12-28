import {ComponentFixture, TestBed} from '@angular/core/testing';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {provideRouter} from '@angular/router';
import {registerLocaleData} from '@angular/common';
import localeDe from '@angular/common/locales/de';
import {provideCharts, withDefaultRegisterables} from 'ng2-charts';

import {PriceTrendsListComponent} from './price-trends-list.component';
import {environment} from '../../../../environments/environment';
import {ProductPriceSummary} from '../../models/price-trend.model';

registerLocaleData(localeDe);

describe('PriceTrendsListComponent', () => {
  let component: PriceTrendsListComponent;
  let fixture: ComponentFixture<PriceTrendsListComponent>;
  let httpMock: HttpTestingController;

  const summaries: ProductPriceSummary[] = [
    {groupId: 7, groupName: 'Milch', firstPrice: 1.19, latestPrice: 1.39, percentChange: 16.8, sparklinePrices: [1.19, 1.29, 1.39]}
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PriceTrendsListComponent],
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([]),
        provideCharts(withDefaultRegisterables())
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PriceTrendsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    httpMock.expectOne(`${environment.apiUrl}/receipts/groups`).flush([]);
    expect(component).toBeTruthy();
  });

  it('should load product price summaries and stop loading', () => {
    httpMock.expectOne(`${environment.apiUrl}/receipts/groups`).flush(summaries);

    expect(component.loading).toBe(false);
    expect(component.products.length).toBe(1);
    expect(component.products[0].groupName).toBe('Milch');
    expect(component.hasProducts).toBe(true);
  });

  it('should report no products for an empty summary list', () => {
    httpMock.expectOne(`${environment.apiUrl}/receipts/groups`).flush([]);

    expect(component.hasProducts).toBe(false);
  });

  it.each([[5, '▲', 'gestiegen'], [-5, '▼', 'gesunken'], [0, '=', 'unverändert']])(
    'shows a price change of %s %% as %s', (percentChange, arrow, label) => {
      httpMock.expectOne(`${environment.apiUrl}/receipts/groups`)
        .flush([{...summaries[0], percentChange, sparklinePrices: [1.19]}]);
      fixture.detectChanges();

      const badge: HTMLElement = fixture.nativeElement.querySelector('.trend-badge');
      expect(badge.textContent).toContain(arrow);
      expect(badge.querySelector('.sr-only')!.textContent).toBe(label);
      expect(badge.classList.contains('ui-badge--green')).toBe(percentChange < 0);
    });
});
