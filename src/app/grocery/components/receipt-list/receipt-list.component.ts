import {Component, inject, ChangeDetectionStrategy} from '@angular/core';
import {CurrencyPipe, DatePipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatIcon} from '@angular/material/icon';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {Receipt, Supermarket} from '../../models/receipt.model';
import {ReceiptService} from '../../services/receipt.service';
import {SupermarketSelectDialogComponent, SupermarketSelectDialogData} from '../../dialogs/supermarket-select-dialog/supermarket-select-dialog.component';
import {groceryDialogConfig} from '../../dialogs/dialog-config';
import {findSupermarket, SupermarketOption} from '../../models/supermarket';
import {SwipeRevealDirective} from '../../directives/swipe-reveal.directive';

const UNDO_DURATION_MS = 5000;
const PULL_TRIGGER_DISTANCE = 56;
const PULL_MAX_DISTANCE = 80;

function receiptDate(receipt: Receipt): Date {
  return new Date(receipt.receiptDate ?? receipt.creationDate);
}

function sortByDateDesc(receipts: Receipt[]): Receipt[] {
  return [...receipts].sort((a, b) => receiptDate(b).getTime() - receiptDate(a).getTime());
}

@Component({
  selector: 'app-receipt-list',
  imports: [CurrencyPipe, DatePipe, MatIcon, MatProgressSpinner, RouterLink, SwipeRevealDirective],
  templateUrl: './receipt-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './receipt-list.component.css'
})
export class ReceiptListComponent {

  receipts: Receipt[] = [];
  loading = true;
  loadFailed = false;
  refreshing = false;
  pullDistance = 0;

  private pullStartY: number | null = null;

  private receiptService = inject(ReceiptService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.receiptService.getReceipts().subscribe({
      next: receipts => {
        this.receipts = sortByDateDesc(receipts);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.loadFailed = true;
      }
    });
  }

  receiptDateOf(receipt: Receipt): Date {
    return receiptDate(receipt);
  }

  supermarketOf(receipt: Receipt): SupermarketOption | undefined {
    return findSupermarket(receipt.supermarket);
  }

  openSupermarketDialog(receipt: Receipt): void {
    const ref = this.dialog.open<SupermarketSelectDialogComponent, SupermarketSelectDialogData, Supermarket>(
      SupermarketSelectDialogComponent, groceryDialogConfig({supermarket: receipt.supermarket}));
    ref.afterClosed().subscribe((supermarket: Supermarket | undefined) => {
      if (!supermarket) return;
      this.receiptService.updateSupermarket(receipt.id, supermarket).subscribe({
        next: updated => {
          this.receipts = this.receipts.map(r => r.id === updated.id ? updated : r);
        },
        error: () => {
          this.snackBar.open('Supermarkt konnte nicht gespeichert werden', 'Schließen', {duration: 5000});
        }
      });
    });
  }

  requestDelete(receipt: Receipt, swipe: SwipeRevealDirective): void {
    swipe.close();
    this.receipts = this.receipts.filter(r => r.id !== receipt.id);

    let undone = false;
    const ref = this.snackBar.open('Bon gelöscht', 'Rückgängig', {duration: UNDO_DURATION_MS});
    ref.onAction().subscribe(() => {
      undone = true;
      this.receipts = sortByDateDesc([...this.receipts, receipt]);
    });
    ref.afterDismissed().subscribe(() => {
      if (undone) return;
      this.receiptService.deleteReceipt(receipt.id).subscribe({
        error: () => {
          this.snackBar.open('Bon konnte nicht gelöscht werden', 'Schließen', {duration: 5000});
          this.receipts = sortByDateDesc([...this.receipts, receipt]);
        }
      });
    });
  }

  onPullStart(event: PointerEvent, scrollEl: HTMLElement): void {
    this.pullStartY = scrollEl.scrollTop <= 0 ? event.clientY : null;
  }

  onPullMove(event: PointerEvent, scrollEl: HTMLElement): void {
    if (this.pullStartY === null) return;
    const delta = event.clientY - this.pullStartY;
    if (delta <= 0 || scrollEl.scrollTop > 0) {
      this.pullStartY = null;
      this.pullDistance = 0;
      return;
    }
    this.pullDistance = Math.min(PULL_MAX_DISTANCE, delta * 0.5);
  }

  onPullEnd(): void {
    if (this.pullDistance >= PULL_TRIGGER_DISTANCE) {
      this.refresh();
    }
    this.pullStartY = null;
    this.pullDistance = 0;
  }

  refresh(): void {
    if (this.refreshing) return;
    this.refreshing = true;
    this.receiptService.getReceipts().subscribe({
      next: receipts => {
        this.receipts = sortByDateDesc(receipts);
        this.loadFailed = false;
        this.refreshing = false;
      },
      error: () => {
        this.refreshing = false;
        this.snackBar.open('Bons konnten nicht geladen werden', 'Schließen', {duration: 5000});
      }
    });
  }
}
