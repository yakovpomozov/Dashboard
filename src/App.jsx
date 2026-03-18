import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Nav from './components/Nav.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Pipeline from './pages/Pipeline.jsx';
import RevenueLog from './pages/RevenueLog.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0a0a0f] text-gray-100">
        <Nav />
        {/* Content offset for desktop sidebar */}
        <main className="md:ml-56 pb-20 md:pb-0">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/revenue" element={<RevenueLog />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
