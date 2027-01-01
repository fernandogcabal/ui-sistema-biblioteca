import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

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

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  function flushInitialBooks(): void {
    httpMock
      .expectOne((r) => r.url.startsWith('http://localhost:8080/api/books'))
      .flush({ content: [], totalPages: 0 });
  }

  function saveProfile(newUsername: string) {
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    localStorage.setItem('token', 'token-actual');
    flushInitialBooks();

    component.setView('perfil');
    httpMock
      .expectOne('http://localhost:8080/api/users/me')
      .flush({ username: 'lector', email: 'lector@example.com' });

    // ngModel modifica el objeto del signal directamente
    component.userProfile().username = newUsername;
    component.onUpdateProfile();
    httpMock
      .expectOne({ method: 'PUT', url: 'http://localhost:8080/api/users/me' })
      .flush({ username: newUsername, email: 'lector@example.com' });
    return navigate;
  }

  it('should log out after changing the username', () => {
    const navigate = saveProfile('lector2');

    expect(localStorage.getItem('token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should keep the session when the username does not change', () => {
    const navigate = saveProfile('lector');

    expect(localStorage.getItem('token')).toBe('token-actual');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should not send userId when creating a book', () => {
    flushInitialBooks();
    component.openModal();
    component.onSaveBook();

    const req = httpMock.expectOne({ method: 'POST', url: 'http://localhost:8080/api/books' });
    expect(req.request.body).not.toHaveProperty('userId');
    req.flush({});
    flushInitialBooks();
  });

  it('should load the first page of books on init', async () => {
    const req = httpMock.expectOne((r) => r.url.startsWith('http://localhost:8080/api/books'));
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], totalPages: 3 });
    await fixture.whenStable();

    expect(component.books()).toEqual([]);
    expect(component.totalPages()).toBe(3);
  });
});
