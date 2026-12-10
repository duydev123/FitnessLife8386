import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRouter } from '../src/app/router';
import { AuthProvider } from '../src/contexts/AuthContext';
import { authStorage } from '../src/services/authStorage';
import { ROLES } from '../src/types/auth.types';

describe('Frontend Foundation Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('clears corrupted or invalid session payloads from localStorage', () => {
    localStorage.setItem('fitnesslife.auth.session', '{not-valid-json');
    expect(authStorage.getSession()).toBeNull();
    expect(localStorage.getItem('fitnesslife.auth.session')).toBeNull();

    localStorage.setItem(
      'fitnesslife.auth.session',
      JSON.stringify({ accessToken: 'abc', user: { userId: '1', role: 'invalid_role', displayName: 'X' } }),
    );
    expect(authStorage.getSession()).toBeNull();
    expect(localStorage.getItem('fitnesslife.auth.session')).toBeNull();
  });

  it('redirects unauthenticated users from protected routes to /login', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/member']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText(/Chào mừng trở lại FitnessLife/i)).toBeTruthy();
  });

  it('redirects users without required role to /unauthorized', () => {
    authStorage.setSession({
      accessToken: 'token-123',
      user: {
        userId: 'HV001',
        role: ROLES.MEMBER,
        displayName: 'Test Member',
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/branch-manager']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText(/403 — Không có quyền truy cập/i)).toBeTruthy();
  });

  it('allows authorized role to access its placeholder route', () => {
    authStorage.setSession({
      accessToken: 'token-456',
      user: {
        userId: 'HQ001',
        role: ROLES.HEADQUARTERS,
        displayName: 'Test HQ',
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/hq']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('HQ Executive Dashboard')).toBeTruthy();
    expect(screen.getByText('PLACEHOLDER — NOT IMPLEMENTED')).toBeTruthy();
  });
});

