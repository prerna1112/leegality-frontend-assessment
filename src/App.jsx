import { Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Routes>
      <Route path="/" element={<div>Product Listing Page (stub)</div>} />
      <Route path="/product/:id" element={<div>Product Detail Page (stub)</div>} />
    </Routes>
  );
}

export default App;
