import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import AddCandidatePage from './pages/AddCandidatePage';
import RecruiterDashboard from './pages/RecruiterDashboard';

function App() {
  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<RecruiterDashboard />} />
        <Route path="/candidates/new" element={<AddCandidatePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
