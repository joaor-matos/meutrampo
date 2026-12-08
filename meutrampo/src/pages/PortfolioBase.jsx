import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../assets/client';
import { useEffect, useState } from 'react';
import logo from '../assets/logo.png';

const PortfolioBase = () => {
    const { fullName } = useParams();
    const navigate = useNavigate();

    const [perfil, setPerfil] = useState(null);
    const [blocos, setBlocos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [copiado, setCopiado] = useState(false);

    const getYoutubeEmbedUrl = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return match && match[2].length === 11
            ? `https://www.youtube.com/embed/${match[2]}`
            : null;
    };

    const resolveCorPrimaria = (valor) => {
        if (valor === 'preta') return { bg: '#000000', texto: '#FFFFFF' };
        if (valor === 'cinza') return { bg: '#94A3B8', texto: '#FFFFFF' };
        if (valor === 'branca') return { bg: '#FFFFFF', texto: '#000000' };
        return { bg: '#1e293b', texto: '#FFFFFF' };
    };

    // Compartilhar: copia o link público
    const handleCopiarLink = async () => {
        const linkPublico = `https://meutrampo-brown.vercel.app/portfolio/${perfil.meutrampoURL}`;
        try {
            await navigator.clipboard.writeText(linkPublico);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        } catch (err) {
            window.prompt('Copie o link do portfólio:', linkPublico);
        }
    };

    useEffect(() => {
        const fetchPerfil = async () => {
            try {
                const { data: p, error: errPerfil } = await supabase
                    .from('profiles')
                    .select(`
            id, fullname, biografia, meutrampoURL, avatar_url,
            cor_fundo1, cor_fundo2, cor_fundo3, cor_primaria, cor_secundaria`)
                    .eq('meutrampoURL', fullName)
                    .single();

                if (errPerfil) throw errPerfil;
                if (!p) { setLoading(false); return; }

                setPerfil(p);

                const { data: b, error: errBlocos } = await supabase
                    .from('blocos')
                    .select(`*, galeria_imagens (*)`)
                    .eq('id_user', p.id)
                    .eq('visivel', true)
                    .order('ordem', { ascending: true });

                if (errBlocos) throw errBlocos;

                const blocosOrdenados = (b || []).map((bloco) => ({
                    ...bloco,
                    galeria_imagens: (bloco.galeria_imagens || []).sort(
                        (a, b) => (a.ordem || 0) - (b.ordem || 0)
                    ),
                }));

                setBlocos(blocosOrdenados);
            } catch (err) {
                console.error('Erro ao carregar portfólio:', err);
            } finally {
                setLoading(false);
            }
        };

        if (fullName) fetchPerfil();
    }, [fullName]);

    useEffect(() => {
  // Só executa se o modo showcase estiver ativo
  if (sessionStorage.getItem('showcaseAtivo') !== 'true') return;

  const PORTFOLIOS_DEMO = [
    'ruka-fukagawa',
    'meuportfolio',
    'joaor-matos',
    'marcos-fotografo',
  ];

  const slugAtual = fullName;
  const indiceAtual = PORTFOLIOS_DEMO.indexOf(slugAtual);

  // Se o portfólio atual não está na lista, sai do modo
  if (indiceAtual === -1) {
    sessionStorage.removeItem('showcaseAtivo');
    return;
  }

  // Agenda a próxima troca
  const timer = setTimeout(() => {
    const proximo = PORTFOLIOS_DEMO[(indiceAtual + 1) % PORTFOLIOS_DEMO.length];
    window.location.href = `/portfolio/${proximo}`;
  }, 10000); // 10 segundos

  return () => clearTimeout(timer);
}, [fullName]);

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loading-shape loading-shape-top"></div>
                <div className="loading-shape loading-shape-bottom"></div>
                <div className="loading-content">
                    <h1 className="loading-title">
                        meu trampo<span className="loading-dot">.</span>
                    </h1>
                    <p className="loading-subtitle">O palco dos seus talentos independentes</p>
                    <div className="loading-dots">
                        <span className="loading-dot-anim" style={{ animationDelay: '0s' }}></span>
                        <span className="loading-dot-anim" style={{ animationDelay: '0.15s' }}></span>
                        <span className="loading-dot-anim" style={{ animationDelay: '0.3s' }}></span>
                    </div>
                </div>
            </div>
        );
    }

    if (!perfil) {
        return (
            <div className="portfolio-not-found">
                <h1>Portfólio não encontrado</h1>
                <p>O link <strong>/{fullName}</strong> não existe ou foi removido.</p>
            </div>
        );
    }

    const corPrim = resolveCorPrimaria(perfil.cor_primaria);

    

    return (
        <div
            className="portfolio-screen"
            style={{
                background: `linear-gradient(180deg, ${perfil.cor_fundo1} 0%, ${perfil.cor_fundo2} 50%, ${perfil.cor_fundo3} 100%)`,
            }}
        >
            <div className="portfolio-content">

                {/* ===== TOPBAR ===== */}
                <header className="portfolio-topbar">
                    <div className="portfolio-topbar-badge">
                        <img src={logo} alt="Logo Meu Trampo" />
                        <span>FEITO COM MEUTRAMPO</span>
                    </div>

                    <button
                        type="button"
                        className="portfolio-topbar-share"
                        onClick={handleCopiarLink}
                        aria-label="Copiar link do portfólio"
                        title={copiado ? 'Link copiado!' : 'Copiar link do portfólio'}
                    >
                        {copiado ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path
                                    d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        )}
                    </button>
                </header>

                {/* ===== PERFIL ===== */}
                <div className="portfolio-profile">
                    <div className="portfolio-avatar" style={{ background: corPrim.bg, color: corPrim.texto }}>
                        {perfil.avatar_url ? (
                            <img
                                src={supabase.storage.from('avatars').getPublicUrl(perfil.avatar_url).data.publicUrl}
                                alt={perfil.fullname || 'Avatar'}
                            />
                        ) : (
                            perfil.fullname ? perfil.fullname.substring(0, 2).toUpperCase() : 'MC'
                        )}
                    </div>
                    <h3 className="portfolio-nome" style={{ color: perfil.cor_secundaria }}>
                        {perfil.fullname || 'Seu nome'}
                    </h3>
                    <p className="portfolio-bio" style={{ color: perfil.cor_secundaria }}>
                        {perfil.biografia || 'Sua biografia aparecerá aqui.'}
                    </p>
                </div>

                {/* ===== BLOCOS ===== */}
                <div className="portfolio-blocks">
                    {blocos.length === 0 ? (
                        <div className="portfolio-placeholder">
                            Nenhum bloco visível neste portfólio
                        </div>
                    ) : (
                        blocos.map((bloco) => {
                            if (bloco.tipo === 'link') {
                                return (
                                    <a
                                        key={bloco.id_link}
                                        href={
                                            bloco.url
                                                ? /^https?:\/\//i.test(bloco.url)
                                                    ? bloco.url
                                                    : `https://${bloco.url}`
                                                : '#'
                                        }
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="portfolio-link"
                                        style={{ background: corPrim.bg, color: corPrim.texto }}
                                    >
                                        <span>{bloco.titulo || 'Link sem título'}</span>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                            <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </a>
                                );
                            }

                            if (bloco.tipo === 'galeria') {
                                const imagens = bloco.galeria_imagens || [];
                                return (
                                    <div key={bloco.id_link} className="portfolio-galeria-block">
                                        {bloco.titulo && (
                                            <h4 className="portfolio-block-heading">{bloco.titulo}</h4>
                                        )}
                                        <div className="portfolio-galeria-carrossel">
                                            {imagens.length === 0 ? (
                                                <span className="portfolio-galeria-vazia">Galeria vazia</span>
                                            ) : (
                                                imagens.map((img) => (
                                                    <div
                                                        key={img.id_imagem}
                                                        className="portfolio-galeria-item"
                                                        style={{ backgroundImage: `url(${img.url})` }}
                                                    />
                                                ))
                                            )}
                                        </div>
                                    </div>
                                );
                            }

                            if (bloco.tipo === 'video') {
                                const embedUrl = getYoutubeEmbedUrl(bloco.url);
                                return (
                                    <div key={bloco.id_link} className="portfolio-video-block">
                                        {bloco.titulo && (
                                            <h4 className="portfolio-block-heading">{bloco.titulo}</h4>
                                        )}
                                        {embedUrl ? (
                                            <iframe
                                                className="portfolio-video-player"
                                                src={embedUrl}
                                                title={bloco.titulo || 'Vídeo'}
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                            />
                                        ) : (
                                            <div className="portfolio-video-thumb">
                                                <div className="portfolio-video-play-btn">
                                                    <svg viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M8 5v14l11-7z" />
                                                    </svg>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            }

                            return null;
                        })
                    )}
                </div>

                {/* ===== BRAND FOOTER ===== */}
                <footer className="portfolio-brand-footer">
                    <div className="portfolio-brand-line">
                        <span>Crie seu portfólio compacto em</span>
                        <strong>meutrampo.com</strong>
                    </div>

                    <button
                        type="button"
                        className="portfolio-brand-cta"
                        onClick={() => navigate('/')}
                    >
                        <span>Criar o meu grátis</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                </footer>

            </div>

            {/* ===== COPYRIGHT ===== */}
            <footer className="portfolio-footer">
                © 2026 meu trampo
            </footer>
        </div>
    );
};

export default PortfolioBase;