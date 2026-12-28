import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {of} from 'rxjs';
import {registerLocaleData} from '@angular/common';
import localeDe from '@angular/common/locales/de';

import {GroceryHomeComponent} from './grocery-home.component';
import {ReceiptService} from '../../services/receipt.service';

registerLocaleData(localeDe);

describe('GroceryHomeComponent', () => {
  it.each([[5, '▲', 'gestiegen'], [-5, '▼', 'gesunken'], [0, '=', 'unverändert']])(
    'shows a price change of %s %% as %s', (percentChange, arrow, label) => {
      const summary = {groupId: 1, groupName: 'Milch', firstPrice: 1, latestPrice: 1, percentChange, sparklinePrices: []};
      TestBed.configureTestingModule({
        imports: [GroceryHomeComponent],
        providers: [provideRouter([]), {provide: ReceiptService, useValue: {
          getReceipts: () => of([]), getArticleGroupPriceSummaries: () => of([summary])
        }}]
      });
      const fixture = TestBed.createComponent(GroceryHomeComponent);
      fixture.detectChanges();
      const badge: HTMLElement = fixture.nativeElement.querySelector('.list .ui-badge');
      expect(badge.textContent).toContain(arrow);
      expect(badge.querySelector('.sr-only')!.textContent).toBe(label);
      expect(badge.classList.contains('ui-badge--green')).toBe(percentChange < 0);
    });
});
