import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BooksComponent } from './books.component';

describe('BooksComponent', () => {
  let component: BooksComponent;
  let fixture: ComponentFixture<BooksComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BooksComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BooksComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  it('should load the first page of books on init', async () => {
    const req = httpMock.expectOne((r) => r.url.startsWith('http://localhost:8080/api/books'));
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], totalPages: 3 });
    await fixture.whenStable();

    expect(component.books()).toEqual([]);
    expect(component.totalPages()).toBe(3);
  });
});
