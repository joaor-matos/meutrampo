import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PORTFOLIOS_DEMO = [
  'ruka-fukagawa',
  'meuportfolio',
  'joaor-matos',
  'marcos-fotografo',
];

const Showcase = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Ativa o modo demo no sessionStorage
    sessionStorage.setItem('showcaseAtivo', 'true');
    sessionStorage.setItem('showcaseIndex', '0');
    // Redireciona para o primeiro portfólio
    navigate(`/portfolio/${PORTFOLIOS_DEMO[0]}`, { replace: true });
  }, [navigate]);

  return <div>Iniciando demonstração…</div>;
};

export default Showcase;