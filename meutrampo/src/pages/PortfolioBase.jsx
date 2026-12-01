import { useParams } from 'react-router-dom';
import { supabase } from '../assets/client';
import { useEffect, useState } from 'react';

const PortfolioBase = () => {
    const { fullName } = useParams();

    const [perfil, setPerfil] = useState(null);
    const [blocos, setBlocos] = useState([]);
    const [loading, setLoading] = useState(true);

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

    useEffect(() => {
        const fetchPerfil = async () => {
            try {
                const { data: p, error: errPerfil } = await supabase
                    .from('profiles')
                    .select(`
            id, fullname, biografia, meutrampoURL, avatar_url,
            cor_fundo1, cor_fundo2, cor_fundo3, cor_primaria, cor_secundaria
          `)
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

                {/* Perfil */}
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

                {/* Blocos */}
                <div className="portfolio-blocks">
                    {blocos.length === 0 ? (
                        <div className="portfolio-placeholder">
                            Nenhum bloco visível neste portfólio
                        </div>
                    ) : (
                        blocos.map((bloco) => {
                            // LINK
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

                            // GALERIA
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

                            // VÍDEO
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
            </div>

            <footer className="portfolio-footer">
                © 2026 meu trampo
            </footer>
        </div>
    );
};

export default PortfolioBase;