// Route wiring with a route-level ErrorBoundary (plan §8, §9b.10).
// Render-time crashes from malformed data show the boundary fallback instead
// of a white screen; fetch errors stay inline in the pages.

import { Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/ui/ErrorBoundary';
import ProductListingPage from './pages/ProductListingPage';
import ProductDetailPage from './pages/ProductDetailPage';

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<ProductListingPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route
          path="*"
          element={
            <div className="p-8">
              Not found.{' '}
              <a href="/" className="text-blue-600 underline">
                Go home
              </a>
            </div>
          }
        />
      </Routes>
    </ErrorBoundary>
  );
}
