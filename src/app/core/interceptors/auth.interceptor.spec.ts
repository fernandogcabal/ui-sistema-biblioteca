import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { authInterceptor } from './auth.interceptor';

const BOOKS_URL = 'http://localhost:8080/api/books';
const LOGIN_URL = 'http://localhost:8080/api/users/login';

function createToken(expiresInSeconds: number): string {
  const payload = { sub: 'lector', exp: Math.floor(Date.now() / 1000) + expiresInSeconds };
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  const navigate = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    navigate.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function failRequest(url: string, status: number, beforeResponse?: () => void): void {
    http.get(url).subscribe({ error: () => {} });
    const req = httpMock.expectOne(url);
    beforeResponse?.();
    req.flush(null, { status, statusText: 'Error' });
  }

  it.each([401, 403])('should log out and redirect on %i', (status) => {
    localStorage.setItem('token', createToken(3600));
    failRequest(BOOKS_URL, status);

    expect(localStorage.getItem('token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should redirect when the token had already expired', () => {
    localStorage.setItem('token', createToken(-60));
    failRequest(BOOKS_URL, 403);

    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should keep a newer session started while the request was pending', () => {
    const newToken = createToken(7200);
    localStorage.setItem('token', createToken(3600));
    failRequest(BOOKS_URL, 403, () => localStorage.setItem('token', newToken));

    expect(localStorage.getItem('token')).toBe(newToken);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should not redirect when the login request fails', () => {
    failRequest(LOGIN_URL, 401);

    expect(navigate).not.toHaveBeenCalled();
  });
});
