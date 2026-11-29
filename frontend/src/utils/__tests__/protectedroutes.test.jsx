import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoutes } from '../protectedroutes';

const renderComponent = (user, authLoading) => {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route element={<ProtectedRoutes user={user} authLoading={authLoading} />}>
          <Route path="/profile" element={<div data-testid="profile-content">User Profile Content</div>} />
        </Route>
        <Route path="/login" element={<div data-testid="login-page">Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
};

describe('White Box Testing - ProtectedRoutes Component', () => {
  it('Branch 1: renders LoadingScreen when authLoading is true', () => {
    const { container } = renderComponent(null, true);

    expect(screen.queryByTestId('profile-content')).not.toBeInTheDocument();
    expect(screen.queryByTestId('login-page')).not.toBeInTheDocument();
    expect(container.querySelector('style')).toBeInTheDocument();
  });

  it('Branch 2: redirects to /login when user is strictly null', () => {
    renderComponent(null, false);

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
    expect(screen.queryByTestId('profile-content')).not.toBeInTheDocument();
  });

  it('Branch 3: renders protected child outlet when user is authenticated', () => {
    const user = { _id: '123', name: 'John Doe' };
    renderComponent(user, false);

    expect(screen.getByTestId('profile-content')).toBeInTheDocument();
    expect(screen.queryByTestId('login-page')).not.toBeInTheDocument();
  });
});
