import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';

import { PlantEditComponent } from './plant-edit.component';
import { Plant } from '../../models/plant.model';
import { PlantLocation } from '../../models/plant-location.enum';

describe('PlantDetailComponent', () => {
  let component: PlantEditComponent;
  let fixture: ComponentFixture<PlantEditComponent>;
  let httpMock: HttpTestingController;
  let snackBar: MatSnackBar;

  const plant: Plant = {
    id: 1,
    name: 'Ficus',
    species: 'Ficus lyrata',
    description: '',
    careInstructions: '',
    location: PlantLocation.LIVING_ROOM,
    wateringFrequency: 7,
    lastWateredDate: '2024-01-01',
    nextWateredDate: null,
    image: 'old-image-uuid',
    fertilizingFrequency: null,
    lastFertilizedDate: null,
    nextFertilizedDate: null
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlantEditComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlantEditComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    snackBar = TestBed.inject(MatSnackBar);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('saveChanges', () => {

    beforeEach(() => {
      component.plant = {...plant};
      component.tempPlant = {...plant};
      component.tmpLastWatered = '2024-02-01';
      component.tmpLastFertilized = null;
      component.isEditMode = true;
    });

    it('updates the plant without touching the image when no file was selected', () => {
      const snackBarSpy = vi.spyOn(snackBar, 'open').mockReturnValue(undefined as any);

      component.saveChanges();

      expect(component.isEditMode).toBe(false);

      const req = httpMock.expectOne(req => req.url.endsWith('/plants') && req.method === 'PUT');
      expect(req.request.body.lastWateredDate).toBe('2024-02-01');
      expect(req.request.body.image).toBe('old-image-uuid');
      req.flush(null, {status: 200, statusText: 'OK'});
      httpMock.expectOne(req => req.url.endsWith('/plants/1') && req.method === 'GET')
        .flush({...plant, lastWateredDate: '2024-02-01', nextWateredDate: '2024-02-08'});

      expect(component.plant?.lastWateredDate).toBe('2024-02-01');
      expect(component.plant?.nextWateredDate).toBe('2024-02-08');
      expect(snackBarSpy).toHaveBeenCalled();
      expect(snackBarSpy.mock.lastCall?.[0]).toContain('updated');
    });

    it('uploads the selected image first and links it to the updated plant', () => {
      component.selectedFile = new File(['content'], 'plant.png', {type: 'image/png'});

      component.saveChanges();

      const imageReq = httpMock.expectOne(req => req.url.includes('/images'));
      imageReq.flush({}, {status: 201, statusText: 'Created', headers: {Location: '/images/new-image-uuid'}});

      const plantReq = httpMock.expectOne(req => req.url.endsWith('/plants') && req.method === 'PUT');
      expect(plantReq.request.body.image).toBe('new-image-uuid');
      plantReq.flush(null, {status: 200, statusText: 'OK'});
      httpMock.expectOne(req => req.url.endsWith('/plants/1') && req.method === 'GET')
        .flush({...plant, image: 'new-image-uuid'});

      expect(component.plant?.image).toBe('new-image-uuid');
      expect(component.imageUrl).toContain('new-image-uuid');
    });

    it('keeps the saved values and asks for a reload when the new dates cannot be loaded', () => {
      const snackBarSpy = vi.spyOn(snackBar, 'open').mockReturnValue(undefined as any);

      component.saveChanges();
      httpMock.expectOne(req => req.url.endsWith('/plants') && req.method === 'PUT').flush(null);
      httpMock.expectOne(req => req.url.endsWith('/plants/1') && req.method === 'GET')
        .flush('error', {status: 500, statusText: 'Server Error'});

      expect(component.plant?.lastWateredDate).toBe('2024-02-01');
      expect(snackBarSpy.mock.lastCall?.[0]).toContain('Plant updated, but');
    });

    it('shows an error snackbar when the plant update fails', () => {
      const snackBarSpy = vi.spyOn(snackBar, 'open').mockReturnValue(undefined as any);

      component.saveChanges();

      const req = httpMock.expectOne(req => req.url.endsWith('/plants') && req.method === 'PUT');
      req.flush('error', {status: 500, statusText: 'Server Error'});

      expect(snackBarSpy.mock.lastCall?.[0]).toContain('Failed');
    });

    it('shows an error snackbar when the image upload fails', () => {
      const snackBarSpy = vi.spyOn(snackBar, 'open').mockReturnValue(undefined as any);
      component.selectedFile = new File(['content'], 'plant.png', {type: 'image/png'});

      component.saveChanges();

      const imageReq = httpMock.expectOne(req => req.url.includes('/images'));
      imageReq.flush('error', {status: 500, statusText: 'Server Error'});

      expect(snackBarSpy.mock.lastCall?.[0]).toContain('Failed to update image');
      httpMock.expectNone(req => req.url.endsWith('/plants') && req.method === 'PUT');
    });

    it('does nothing when there is no plant being edited', () => {
      component.tempPlant = null;

      component.saveChanges();

      httpMock.expectNone(req => req.url.endsWith('/plants') && req.method === 'PUT');
    });
  });
});
