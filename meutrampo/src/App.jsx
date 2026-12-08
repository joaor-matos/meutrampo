import React, { useEffect, useState } from 'react';
import { Login_Cadastro, Configuracao } from './pages';
import { Routes, Route } from 'react-router-dom';
import PortfolioBase from './pages/PortfolioBase';
import LandingPage from './pages/LandingPage';
import Showcase from './pages/Showcase';

const App = () => {
  const [token, setToken] = useState(false);

  useEffect(() => {
    if (token) sessionStorage.setItem('token', JSON.stringify(token));
  }, [token]);

  useEffect(() => {
    const storedToken = sessionStorage.getItem('token');
    if (storedToken) setToken(JSON.parse(storedToken));
  }, []);

  return (
    <Routes>
      <Route path="/" element={<Login_Cadastro setToken={setToken} />} />
      <Route path="/page" element={<LandingPage />} />
      <Route path="/portfolio/:fullName" element={<PortfolioBase />} />
      <Route path="/showcase" element={<Showcase />} />
      {token && (
        <Route path="/configuracao" element={<Configuracao token={token} />} />
      )}
    </Routes>
  );
};

export default App;