import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { AdminProtectedRoutes } from '../AdminProtectedRoutes';

const renderComponent = (user, authLoading) => {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route element={<AdminProtectedRoutes user={user} authLoading={authLoading} />}>
          <Route path="/admin" element={<div data-testid="admin-content">Admin Dashboard Area</div>} />
        </Route>
        <Route path="/login" element={<div data-testid="login-page">Login Page</div>} />
        <Route path="/" element={<div data-testid="home-page">Public Home Page</div>} />
      </Routes>
    </MemoryRouter>
  );
};

describe('White Box Testing - AdminProtectedRoutes Component', () => {
  it('Branch 1: should render LoadingScreen when authLoading is true', () => {
    const { container } = renderComponent(null, true);

    expect(screen.queryByTestId('admin-content')).not.toBeInTheDocument();
    expect(screen.queryByTestId('login-page')).not.toBeInTheDocument();
    expect(container.querySelector('style')).toBeInTheDocument();
  });

  it('Branch 2: should redirect to /login when user is not authenticated', () => {
    renderComponent(null, false);

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-content')).not.toBeInTheDocument();
  });

  it('Branch 3: should redirect to / when authenticated user does not have admin privileges', () => {
    const clientUser = { email: 'client@example.com', role: 'client', isAdmin: false };
    renderComponent(clientUser, false);

    expect(screen.getByTestId('home-page')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-content')).not.toBeInTheDocument();
  });

  describe('Multiple Condition Coverage for isAdmin checks', () => {
    it('Condition 4a: passes when user is string "admin"', () => {
      renderComponent('admin', false);
      expect(screen.getByTestId('admin-content')).toBeInTheDocument();
    });

    it('Condition 4b: passes when user.role is lowercase "admin"', () => {
      renderComponent({ role: 'admin' }, false);
      expect(screen.getByTestId('admin-content')).toBeInTheDocument();
    });

    it('Condition 4c: passes when user.role is capitalized "Admin"', () => {
      renderComponent({ role: 'Admin' }, false);
      expect(screen.getByTestId('admin-content')).toBeInTheDocument();
    });

    it('Condition 4d: passes when user.isAdmin is boolean true', () => {
      renderComponent({ isAdmin: true }, false);
      expect(screen.getByTestId('admin-content')).toBeInTheDocument();
    });

    it('Condition 4e: passes when user.email contains "admin"', () => {
      renderComponent({ email: 'superAdmin@studio.com' }, false);
      expect(screen.getByTestId('admin-content')).toBeInTheDocument();
    });
  });
});
