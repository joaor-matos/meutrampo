import React, { useState, useEffect } from 'react'
import { supabase } from "../assets/client"
import '../styles.css';
import copy from '../assets/copy.svg';
import newwindow from '../assets/newwindow.svg';
import logout from '../assets/logout.svg';
import logo from '../assets/logo.png';
import arrow from '../assets/arrowOrdem.svg';
import trashcan from '../assets/trashcan.svg';
import plus from '../assets/Plus.svg';
import Avatar from './Avatar';

const Configuracao = ({ token }) => {

  // Dados do perfil (carregados do banco)
  const [perfil, setPerfil] = useState({
    fullname: '',
    biografia: '',
    meutrampoURL: '',
    cor_fundo1: '#901B50',
    cor_fundo2: '#B62A64',
    cor_fundo3: '#680E37',
    cor_primaria: 'branca',
    cor_secundaria: '#B21950',
  });

  // Estado de "salvando" para feedback visual
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);


  const [avatarUrl, setAvatarUrl] = useState(null);

  const [edicaoGaleria, setEdicaoGaleria] = useState({});

  const maxBio = 160;

  // Blocos Dinâmicos do Perfil
  const [blocos, setBlocos] = useState([]);

  const [draggedIndex, setDraggedIndex] = useState(null);


  const criarBlocosDefault = async (userId, meutrampoURL) => {
    const DEFAULT_GALERIA = [
      'https://picsum.photos/seed/portfolio1/400/300',
      'https://picsum.photos/seed/portfolio2/400/300',
      'https://picsum.photos/seed/portfolio3/400/300',
    ];

    const DEFAULT_VIDEO = 'https://www.youtube.com/watch?v=ScMzIvxBSi4';

    const blocosDefault = [
      {
        id_user: userId,
        tipo: 'link',
        ordem: 0,
        visivel: true,
        titulo: 'Meu portfólio compacto',
        url: `https://meutrampo.com/portfolio/${meutrampoURL}`,
      },
      {
        id_user: userId,
        tipo: 'galeria',
        ordem: 1,
        visivel: true,
        titulo: 'Minha galeria',
      },
      {
        id_user: userId,
        tipo: 'video',
        ordem: 2,
        visivel: true,
        titulo: 'Vídeo de apresentação',
        url: DEFAULT_VIDEO,
      },
    ];

    // Insere os blocos
    const { data: blocosInseridos, error: errBlocos } = await supabase
      .from('blocos')
      .insert(blocosDefault)
      .select();

    if (errBlocos) {
      console.error('Erro ao criar blocos default:', errBlocos);
      return null;
    }

    // Pega o id do bloco de galeria
    const blocoGaleria = blocosInseridos.find(b => b.tipo === 'galeria');

    if (blocoGaleria) {
      const imagensDefault = DEFAULT_GALERIA.map((url, i) => ({
        id_link: blocoGaleria.id_link,
        url,
        ordem: i,
      }));

      const { error: errImgs } = await supabase
        .from('galeria_imagens')
        .insert(imagensDefault);

      if (errImgs) console.error('Erro ao criar imagens default:', errImgs);
    }

    return blocosInseridos;
  };



  // upload avatar
  const handleUploadAvatar = async (filePath) => {
    const { error } = await supabase
      .from('profiles')
      .update({ avatar_url: filePath })
      .eq('id', token.user.id);

    if (error) {
      alert('Erro ao salvar foto no perfil: ' + error.message);
    } else {
      setAvatarUrl(filePath);
    }
  };

  // remover avatar
  const handleRemoverAvatar = async () => {
    if (!avatarUrl) return;
    const confirmou = window.confirm('Deseja remover sua foto de apresentação?');
    if (!confirmou) return;

    try {
      await supabase.storage.from('avatars').remove([avatarUrl]);

      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', token.user.id);

      if (error) throw error;
      setAvatarUrl(null);
    } catch (err) {
      alert('Erro ao remover avatar: ' + err.message);
    }
  };

  // Salvar perfil (nome, bio, URL e cores)
  const handleSalvarPerfil = async () => {
    setSalvandoPerfil(true);

    try {
      // Validação básica do meutrampoURL
      const urlLimpa = perfil.meutrampoURL
        ?.toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/^-|-$/g, '');

      if (urlLimpa && (urlLimpa.length < 3 || urlLimpa.length > 30)) {
        alert('O meutrampo URL deve ter entre 3 e 30 caracteres (apenas letras minúsculas, números e hífen).');
        setSalvandoPerfil(false);
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          fullname: perfil.fullname,
          biografia: perfil.biografia,
          meutrampoURL: urlLimpa || null,
          cor_fundo1: perfil.cor_fundo1,
          cor_fundo2: perfil.cor_fundo2,
          cor_fundo3: perfil.cor_fundo3,
          cor_primaria: perfil.cor_primaria,
          cor_secundaria: perfil.cor_secundaria,
          updated_at: new Date().toISOString(),
        })
        .eq('id', token.user.id);

      if (error) throw error;

      // Atualiza o estado com o valor normalizado
      setPerfil((prev) => ({ ...prev, meutrampoURL: urlLimpa }));

      alert('Perfil atualizado com sucesso!');
    } catch (err) {
      // Trata erro de URL duplicada
      if (err.message?.includes('uq_profiles_meutrampo_url_lower')) {
        alert('Este meutrampo URL já está em uso. Escolha outro.');
      } else if (err.message?.includes('chk_meutrampo_url_format')) {
        alert('O meutrampo URL está em formato inválido. Use apenas letras minúsculas, números e hífen.');
      } else {
        alert('Erro ao salvar perfil: ' + err.message);
      }
    } finally {
      setSalvandoPerfil(false);
    }
  };

  // Adicionar novos blocos pela Toolbar
  // Adicionar bloco do tipo LINK
  const handleAddLinkBlock = async () => {
    const novaOrdem = calcularProximaOrdem();

    const { data, error } = await supabase
      .from('blocos')
      .insert([{
        id_user: token.user.id,
        tipo: 'link',
        ordem: novaOrdem,
        visivel: true,
        titulo: '',
        url: '',
      }])
      .select(`*, galeria_imagens (*)`)
      .single();

    if (error) {
      alert('Erro ao adicionar link: ' + error.message);
      return;
    }

    setBlocos((prev) => [...prev, data]);
  };

  const handleAddGaleriaBlock = async () => {
    const novaOrdem = calcularProximaOrdem();

    const { data, error } = await supabase
      .from('blocos')
      .insert([{
        id_user: token.user.id,
        tipo: 'galeria',
        ordem: novaOrdem,
        visivel: true,
        titulo: '',
        url: null,
      }])
      .select(`*, galeria_imagens (*)`)
      .single();

    if (error) {
      alert('Erro ao adicionar galeria: ' + error.message);
      return;
    }

    setBlocos((prev) => [...prev, data]);
  };

  // Adicionar bloco do tipo VÍDEO
  const handleAddVideoBlock = async () => {
    const novaOrdem = calcularProximaOrdem();

    const { data, error } = await supabase
      .from('blocos')
      .insert([{
        id_user: token.user.id,
        tipo: 'video',
        ordem: novaOrdem,
        visivel: true,
        titulo: '',
        url: '', // a URL do vídeo vai aqui no campo `url`
      }])
      .select(`*, galeria_imagens (*)`)
      .single();

    if (error) {
      alert('Erro ao adicionar vídeo: ' + error.message);
      return;
    }

    setBlocos((prev) => [...prev, data]);
  };

  // Alterar campos de um bloco
  const handleUpdateBloco = (id_link, campo, valor) => {
    setBlocos((prev) =>
      prev.map((b) => (b.id_link === id_link ? { ...b, [campo]: valor } : b))
    );
  };

  // ===================== VISIBILIDADE =====================

  const handleToggleAtivo = async (id_link) => {
    const bloco = blocos.find((b) => b.id_link === id_link);
    if (!bloco) return;

    const novoVisivel = !bloco.visivel;

    // Atualiza estado local imediatamente (feedback rápido)
    setBlocos((prev) =>
      prev.map((b) => (b.id_link === id_link ? { ...b, visivel: novoVisivel } : b))
    );

    // Persiste no banco
    const { error } = await supabase
      .from('blocos')
      .update({ visivel: novoVisivel })
      .eq('id_link', id_link);

    if (error) {
      // Rollback em caso de erro
      setBlocos((prev) =>
        prev.map((b) => (b.id_link === id_link ? { ...b, visivel: bloco.visivel } : b))
      );
      alert('Erro ao atualizar visibilidade: ' + error.message);
    }
  };

  // Excluir bloco com confirmação
  const handleExcluirBloco = async (id_link, index) => {
    const confirmou = window.confirm(
      `Deseja realmente excluir o Bloco ${index + 1}?`
    );
    if (!confirmou) return;

    // Remove do estado local imediatamente
    const blocoRemovido = blocos[index];
    setBlocos((prev) => prev.filter((b) => b.id_link !== id_link));

    // Deleta do banco
    const { error } = await supabase
      .from('blocos')
      .delete()
      .eq('id_link', id_link);

    if (error) {
      // Rollback
      setBlocos((prev) => {
        const rollback = [...prev];
        rollback.splice(index, 0, blocoRemovido);
        return rollback;
      });
      alert('Erro ao excluir bloco: ' + error.message);
    }
  };

  // ===================== ORDENAÇÃO =====================

  // Reordena localmente E persiste no Supabase
  const persistirOrdem = async (blocosAtualizados) => {
    // Garante que todos os blocos tenham o campo `ordem` atualizado
    const atualizacoes = blocosAtualizados.map((b, index) => ({
      id_link: b.id_link,
      ordem: index * 10, // espaçado (10, 20, 30...) para facilitar inserts
    }));

    // Atualiza um por um (Supabase não tem bulk update nativo)
    for (const item of atualizacoes) {
      await supabase
        .from('blocos')
        .update({ ordem: item.ordem })
        .eq('id_link', item.id_link);
    }
  };

  // Subir / Descer
  const handleMoverBloco = async (index, direcao) => {
    const novoIndex = index + direcao;
    if (novoIndex < 0 || novoIndex >= blocos.length) return;

    const atual = blocos[index];
    const alvo = blocos[novoIndex];

    // Troca as ordens no banco
    await supabase.from('blocos').update({ ordem: alvo.ordem }).eq('id_link', atual.id_link);
    await supabase.from('blocos').update({ ordem: atual.ordem }).eq('id_link', alvo.id_link);

    // Atualiza estado local
    setBlocos((prev) => {
      const novos = [...prev];
      const temp = novos[index];
      novos[index] = novos[novoIndex];
      novos[novoIndex] = temp;
      return novos;
    });
  };


  // Drag & Drop
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const novos = [...blocos];
    const [removido] = novos.splice(draggedIndex, 1);
    novos.splice(targetIndex, 0, removido);

    setBlocos(novos);
    setDraggedIndex(null);
    await persistirOrdem(novos);
  };

  // Salvar link (título e URL) no banco
  const handleSalvarLink = async (id_link) => {
    const bloco = blocos.find((b) => b.id_link === id_link);
    if (!bloco) return;

    const { error } = await supabase
      .from('blocos')
      .update({
        titulo: bloco.titulo || '',
        url: bloco.url || '',
      })
      .eq('id_link', id_link);

    if (error) {
      alert('Erro ao salvar link: ' + error.message);
      return;
    }

    alert('Link salvo com sucesso!');
  };

const handleConfirmarVideoBloco = async (id_link) => {
  const bloco = blocos.find((b) => b.id_link === id_link);
  if (!bloco) return;

  const { error } = await supabase
    .from('blocos')
    .update({
      titulo: bloco.titulo || '',
      url: bloco.url || '',
    })
    .eq('id_link', id_link);

  if (error) {
    alert('Erro ao salvar vídeo: ' + error.message);
    return;
  }

  setBlocos((prev) =>
    prev.map((b) => (b.id_link === id_link ? { ...b, videoConfirmado: true } : b))
  );

  alert('Vídeo salvo com sucesso!');
};

  // Ações de Galeria por bloco
  // Upload de imagem para o Storage (bucket 'galeria')
  const uploadImagemGaleria = async (file, id_link) => {
    const fileExt = file.name.split('.').pop();
    const { data: { user } } = await supabase.auth.getUser();
    const filePath = `${user.id}/galeria-${Date.now()}.${fileExt}`;

    const { error } = await supabase.storage
      .from('galeria')
      .upload(filePath, file);

    if (error) throw error;

    // Gera URL pública
    const { data: urlData } = supabase.storage
      .from('galeria')
      .getPublicUrl(filePath);

    return {
      url: urlData.publicUrl,
      path: filePath, // guardamos o path para deletar depois, se necessário
      tempId: `temp-${Date.now()}-${Math.random()}`,
    };
  };

  // Adicionar imagem (upload imediato, mas só salva no banco ao confirmar)
  const handleAddImagemGaleria = async (id_link, file) => {
    try {
      const nova = await uploadImagemGaleria(file, id_link);
      setEdicaoGaleria((prev) => ({
        ...prev,
        [id_link]: {
          ...prev[id_link],
          imagens: [...(prev[id_link]?.imagens || []), nova],
        },
      }));
    } catch (err) {
      alert('Erro ao enviar imagem: ' + err.message);
    }
  };

  // Remover imagem do array de edição
  const handleRemoveImagemGaleria = (id_link, tempId) => {
    setEdicaoGaleria((prev) => ({
      ...prev,
      [id_link]: {
        ...prev[id_link],
        imagens: prev[id_link].imagens.filter((img) => img.tempId !== tempId && img.id_imagem !== tempId),
      },
    }));
  };

  // Alterar título no estado de edição
  const handleUpdateTituloGaleria = (id_link, titulo) => {
    setEdicaoGaleria((prev) => ({
      ...prev,
      [id_link]: { ...prev[id_link], titulo },
    }));
  };

  // Salvar (confirmar) a galeria no banco
  const handleSalvarGaleria = async (id_link) => {
    const edicao = edicaoGaleria[id_link];
    if (!edicao) return;

    try {
      // 1. Atualiza título do bloco
      await supabase
        .from('blocos')
        .update({ titulo: edicao.titulo })
        .eq('id_link', id_link);

      // 2. Deleta todas as imagens antigas do banco
      await supabase
        .from('galeria_imagens')
        .delete()
        .eq('id_link', id_link);

      // 3. Insere as imagens atuais
      if (edicao.imagens.length > 0) {
        const novas = edicao.imagens.map((img, i) => ({
          id_link,
          url: img.url,
          ordem: i,
        }));
        await supabase.from('galeria_imagens').insert(novas);
      }

      // 4. Recarrega blocos do banco
      const { data: recarregados } = await supabase
        .from('blocos')
        .select(`*, galeria_imagens (*)`)
        .eq('id_user', token.user.id)
        .order('ordem', { ascending: true });

      setBlocos(recarregados || []);
      alert('Galeria salva com sucesso!');
    } catch (err) {
      alert('Erro ao salvar galeria: ' + err.message);
    }
  };



  // Extrair embed do YouTube
  const getYoutubeEmbedUrl = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11
      ? `https://www.youtube.com/embed/${match[2]}`
      : null;
  };

  // Calcula a próxima ordem (espaçada) para o novo bloco
  const calcularProximaOrdem = () => {
    if (blocos.length === 0) return 0;
    const maiorOrdem = Math.max(...blocos.map((b) => b.ordem || 0));
    return maiorOrdem + 10;
  };

  useEffect(() => {
    if (!token?.user?.id) return;

    const carregarPerfil = async () => {
      const { data: p, error } = await supabase
        .from('profiles')
        .select('fullname, biografia, meutrampoURL, cor_fundo1, cor_fundo2, cor_fundo3, cor_primaria, cor_secundaria')
        .eq('id', token.user.id)
        .single();

      if (error) {
        console.error('Erro ao carregar perfil:', error);
        return;
      }

      setPerfil({
        fullname: p.fullname || token.user.user_metadata?.fullName || '',
        biografia: p.biografia || token.user.user_metadata?.biografia || '',
        meutrampoURL: p.meutrampoURL || '',
        cor_fundo1: p.cor_fundo1 || '#901B50',
        cor_fundo2: p.cor_fundo2 || '#B62A64',
        cor_fundo3: p.cor_fundo3 || '#680E37',
        cor_primaria: p.cor_primaria || 'preta',
        cor_secundaria: p.cor_secundaria || '#B21950',
      });
    };

    carregarPerfil();
  }, [token]);

  useEffect(() => {
    if (!token?.user?.id) return;

    const carregarOuCriarDefaults = async () => {
      // 2. Busca perfil no banco
      const { data: perfil } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', token.user.id)
        .single();

      // 3. Define meutrampoURL default se não existir
      let urlAtual = perfil?.meutrampoURL;
      if (!urlAtual) {
        const slug = (perfil?.fullname || 'usuario')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        urlAtual = `${slug}-portfolio`;

        await supabase
          .from('profiles')
          .update({ meutrampoURL: urlAtual })
          .eq('id', token.user.id);
      }

      // 4. Define biografia default se não existir
      if (!perfil?.biografia) {
        await supabase
          .from('profiles')
          .update({
            biografia:
              'Bem-vindo ao meu portfólio! Aqui você encontra meus principais trabalhos, links e formas de contato.',
          })
          .eq('id', token.user.id);
      }

      // 5. Busca blocos COM as imagens da galeria aninhadas
      const { data: blocosExistentes, error: errBlocos } = await supabase
        .from('blocos')
        .select(`
        *,
        galeria_imagens (*)
      `)
        .eq('id_user', token.user.id)
        .order('ordem', { ascending: true });

      if (errBlocos) {
        console.error('Erro ao buscar blocos:', errBlocos);
        return;
      }

      // 6. Se não houver blocos, cria os defaults e recarrega
      if (!blocosExistentes || blocosExistentes.length === 0) {
        const criados = await criarBlocosDefault(token.user.id, urlAtual);
        if (criados) {
          // Recarrega com as imagens já aninhadas
          const { data: recarregados } = await supabase
            .from('blocos')
            .select(`
            *,
            galeria_imagens (*)
          `)
            .eq('id_user', token.user.id)
            .order('ordem', { ascending: true });
          setBlocos(recarregados || []);
        }
      } else {
        setBlocos(blocosExistentes);
      }
    };

    carregarOuCriarDefaults();
  }, [token]);

  useEffect(() => {
    const novaEdicao = {};
    blocos.forEach((bloco) => {
      if (bloco.tipo === 'galeria') {
        novaEdicao[bloco.id_link] = {
          titulo: bloco.titulo || '',
          imagens: bloco.galeria_imagens || [],
        };
      }
    });
    setEdicaoGaleria(novaEdicao);
  }, [blocos]);

  const copiarLink = () => {
    const url = `https://meutrampo.bio/portfolio/${perfil.meutrampoURL || ''}`;
    navigator.clipboard.writeText(url);
    alert('Link copiado para a área de transferência!');
  };

  const visualizarPortfolio = () => {
    if (!perfil.meutrampoURL) {
      alert('Defina seu meutrampo URL antes de visualizar o portfólio.');
      return;
    }
    // Ajuste o prefixo conforme sua rota real
    window.open(`/portfolio/${perfil.meutrampoURL}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="backgroundConfig">

      {/* ===== HEADER ===== */}
      <header className="headerConfig">
        <div className="headerConfigLeft">
          <div className="containerConfigLeftLogo">
            <img src={logo} alt="Logo Meu Trampo" />
            <div className="containerConfigLeftText">
              <h2>meu trampo</h2>
              <h3>PAINEL DO CRIADOR</h3>
            </div>
          </div>
          <div className="containerConfigLeftUrl">
            <p>meutrampo.com/portfolio/</p>
            <span>{perfil.meutrampoURL || 'escolha-seu-link'}</span>
            <button onClick={copiarLink} type="button">
              <img src={copy} alt="Copiar link" />
              <span>Copiar</span>
            </button>
          </div>
        </div>

        <div className="headerConfigRight">
          <button className="btnViewLog" type="button" onClick={visualizarPortfolio}>
            <span>Visualizar portfolio</span>
            <img src={newwindow} alt="Visualizar portfolio" />
          </button>
          <button className="btnViewLog" onClick={() => supabase.auth.signOut()} type="button">
            <span>Encerrar sessão</span>
            <img src={logout} alt="Encerrar sessão" />
          </button>
        </div>
      </header>

      {/* ===== MAIN: grid com editor + preview ===== */}
      <main className="configMain">
        <div className="configGrid">

          {/* ========== COLUNA ESQUERDA: EDITOR ========== */}
          <section className="configEditor">

            {/* ----- Card: Edições Gerais ----- */}
            <article className="configCard">
              <div className="configCardHeader">
                <span className="configDot"></span>
                <h2>Edições Gerais do Perfil</h2>
              </div>

              <div className="configCardBody">

                {/* Avatar */}
                <div className="configAvatarRow">
                  <Avatar
                    url={avatarUrl}
                    initials={perfil.fullname ? perfil.fullname.substring(0, 2).toUpperCase() : 'MC'}
                    onUpload={handleUploadAvatar}
                  />

                  <div className="configAvatarInfo">
                    <h3>Foto de Apresentação</h3>
                    <p>Recomendado formato quadrado (PNG, JPG ou WEBP) até 5MB.</p>
                    <div className="configAvatarBtns">
                      <button
                        type="button"
                        className="btnPrimarySm"
                        onClick={() => document.getElementById('avatar-upload-input')?.click()}
                      >
                        Trocar imagem
                      </button>
                      <button
                        type="button"
                        className="btnSecondarySm"
                        onClick={handleRemoverAvatar}
                        disabled={!avatarUrl}
                        style={{ opacity: avatarUrl ? 1 : 0.5, cursor: avatarUrl ? 'pointer' : 'not-allowed' }}
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                </div>

                {/* Configurar cores */}
                <div className='configCoresRow'>
                  <div>
                    <h3>Cores de fundo</h3>
                    <div className='containerCor'>
                      <input
                        type="color"
                        className="btnCorInput"
                        value={perfil.cor_fundo1}
                        onChange={(e) => setPerfil((prev) => ({ ...prev, cor_fundo1: e.target.value }))}
                      />
                      <input
                        type="color"
                        className="btnCorInput"
                        value={perfil.cor_fundo2}
                        onChange={(e) => setPerfil((prev) => ({ ...prev, cor_fundo2: e.target.value }))}
                      />
                      <input
                        type="color"
                        className="btnCorInput"
                        value={perfil.cor_fundo3}
                        onChange={(e) => setPerfil((prev) => ({ ...prev, cor_fundo3: e.target.value }))}
                      />
                    </div>

                  </div>
                  <div>
                    <h3>Cores da fonte</h3>
                    <div className='containerCor'>
                      <input
                        type="color"
                        className="btnCorInput"
                        value={perfil.cor_secundaria}
                        onChange={(e) => setPerfil((prev) => ({ ...prev, cor_secundaria: e.target.value }))}
                      />
                    </div>

                  </div>
                  <div>
                    <h3>Cor Primária</h3>
                    <div className='containerCor'>
                      <button
                        className={`btnCorPreta ${perfil.cor_primaria === 'preta' ? 'btnCorSelecionado' : ''}`}
                        onClick={() => setPerfil((prev) => ({ ...prev, cor_primaria: 'preta' }))}
                      >
                        {perfil.cor_primaria === 'preta' && <span className='checkBranco'>✓</span>}
                      </button>
                      <button
                        className={`btnCorCinza ${perfil.cor_primaria === 'cinza' ? 'btnCorSelecionado' : ''}`}
                        onClick={() => setPerfil((prev) => ({ ...prev, cor_primaria: 'cinza' }))}
                      >
                        {perfil.cor_primaria === 'cinza' && <span className='checkBranco'>✓</span>}
                      </button>
                      <button
                        className={`btnCorBranca ${perfil.cor_primaria === 'branca' ? 'btnCorSelecionado' : ''}`}
                        onClick={() => setPerfil((prev) => ({ ...prev, cor_primaria: 'branca' }))}
                      >
                        {perfil.cor_primaria === 'branca' && <span className='checkPreto'>✓</span>}
                      </button>
                    </div>

                  </div>
                </div>

                {/* meutrampoURL */}
                <div className="configField">
                  <label htmlFor="meutrampo-url">meutrampo URL</label>
                  <input
                    id="meutrampo-url"
                    type="text"
                    value={perfil.meutrampoURL}
                    onChange={(e) => setPerfil((prev) => ({ ...prev, meutrampoURL: e.target.value }))}
                    placeholder="marianacosta"
                  />
                </div>

                {/* Nome */}
                <div className="configField">
                  <label htmlFor="name-input">Nome ou Empresa</label>
                  <input
                    id="name-input"
                    type="text"
                    value={perfil.fullname}
                    onChange={(e) => setPerfil((prev) => ({ ...prev, fullname: e.target.value }))}
                    placeholder="Ex: Mariana Costa ou Studio Criativo"
                  />
                </div>

                {/* Bio */}
                <div className="configField">
                  <div className="configFieldLabelRow">
                    <label htmlFor="bio-input">Biografia Resumida</label>
                    <span className={`configBioCounter ${perfil.biografia.length > maxBio ? 'over' : ''}`}>
                      {perfil.biografia.length} / {maxBio} caracteres
                    </span>
                  </div>
                  <textarea
                    id="bio-input"
                    rows="3"
                    value={perfil.biografia}
                    onChange={(e) => setPerfil((prev) => ({ ...prev, biografia: e.target.value }))}
                    placeholder="Descreva brevemente quem é você, seus serviços principais ou seu foco artístico..."
                  />
                </div>
                <button
                  className="configProfileBtnConfirm"
                  onClick={handleSalvarPerfil}
                  title="Salvar alterações do perfil"
                  type="button"
                  disabled={salvandoPerfil}
                  style={{ opacity: salvandoPerfil ? 0.6 : 1 }}
                >
                  {salvandoPerfil ? '...' : '✓'}
                </button>
              </div>
            </article>

            {/* ----- Toolbar de adição rápida ----- */}
            <div className="configQuickAdd">
              <div className="configQuickAddHeader">
                <span>Adicionar novo bloco ao portfólio</span>
              </div>
              <div className="configQuickAddButtons">
                <button type="button" className="configQuickAddBtn" onClick={handleAddLinkBlock}>
                  <span className="configPlusCircle">+</span>
                  <span>Link</span>
                </button>
                <button type="button" className="configQuickAddBtn" onClick={handleAddGaleriaBlock}>
                  <span className="configPlusCircle">+</span>
                  <span>Galeria</span>
                </button>
                <button type="button" className="configQuickAddBtn" onClick={handleAddVideoBlock}>
                  <span className="configPlusCircle">+</span>
                  <span>Vídeo</span>
                </button>
              </div>
            </div>

            {/* ===== LISTA DINÂMICA DE BLOCOS ===== */}
            {blocos.map((bloco, index) => {
              const tipoLabel =
                bloco.tipo === 'link'
                  ? 'Link'
                  : bloco.tipo === 'galeria'
                    ? 'Galeria Visual'
                    : 'Vídeo';

              return (
                <div
                  key={bloco.id_link}
                  className={`configBlockCard ${draggedIndex === index ? 'dragging' : ''}`}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                >
                  <div className="configBlockHeader">
                    <div className="configBlockHeaderLeft">
                      <span
                        className="configDragHandle"
                        draggable
                        onDragStart={(e) => handleDragStart(e, index)}
                        onDragEnd={() => setDraggedIndex(null)}
                        title="Arraste para reordenar"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M4 8h16M4 16h16" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span className={`configBlockTag ${!bloco.visivel ? 'desativado' : ''}`}>
                        Bloco {index + 1}: {tipoLabel}
                      </span>
                      <label className="configSwitch" title={bloco.visivel ? 'Bloco visível' : 'Bloco oculto'}>
                        <input
                          type="checkbox"
                          checked={bloco.visivel}
                          onChange={() => handleToggleAtivo(bloco.id_link)}
                        />
                        <span className="configSwitchSlider"></span>
                      </label>
                    </div>

                    <div className="configBlockActions">
                      <button
                        className="configBlockBtn"
                        title="Subir"
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoverBloco(index, -1)}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M5 15l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <button
                        className="configBlockBtn"
                        title="Descer"
                        type="button"
                        disabled={index === blocos.length - 1}
                        onClick={() => handleMoverBloco(index, 1)}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <button
                        className="configBlockBtn configBlockBtnDanger"
                        title="Excluir bloco"
                        type="button"
                        onClick={() => handleExcluirBloco(bloco.id_link, index)}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="configBlockBody">
                    {/* ===== TIPO: LINK ===== */}
                    {bloco.tipo === 'link' && (
                      <div className="configLinkComponent">
                        <div className="configLinkField">
                          <label className="configLabel">Título do link</label>
                          <input
                            className="configLinkInput"
                            type="text"
                            placeholder="Texto do botão (Ex: Meu Instagram)"
                            value={bloco.titulo || ''}
                            onChange={(e) => handleUpdateBloco(bloco.id_link, 'titulo', e.target.value)}
                          />
                        </div>
                        <div className="configLinkField">
                          <label className="configLabel">ENDEREÇO URL</label>
                          <input
                            className="configLinkInput"
                            type="text"
                            placeholder="https://..."
                            value={bloco.url || ''}
                            onChange={(e) => handleUpdateBloco(bloco.id_link, 'url', e.target.value)}
                          />
                        </div>
                        <button
                          className="configLinkBtnConfirm"
                          onClick={() => handleSalvarLink(bloco.id_link)}
                          title="Confirmar Link"
                          type="button"
                        >
                          ✓
                        </button>
                      </div>
                    )}

                    {/* ===== TIPO: GALERIA ===== */}
                    {bloco.tipo === 'galeria' && (() => {
                      const edicao = edicaoGaleria[bloco.id_link] || { titulo: '', imagens: [] };

                      return (
                        <div className="configGaleriaDiv">
                          <label className="configLabel">Título da galeria</label>
                          <div className="configGaleriaInputRow">
                            <input
                              className="configGaleriaInput"
                              type="text"
                              placeholder="Ex: Melhores Trabalhos"
                              value={edicao.titulo}
                              onChange={(e) => handleUpdateTituloGaleria(bloco.id_link, e.target.value)}
                            />
                          </div>

                          {/* Carrossel de imagens em edição */}
                          <div className="configGaleriaCarrossel">
                            {/* Botão de adicionar (sempre primeiro) */}
                            <label className="configGaleriaAdd" style={{ cursor: 'pointer' }}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              <span>Adicionar</span>
                              <input
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleAddImagemGaleria(bloco.id_link, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>

                            {/* Imagens em edição */}
                            {edicao.imagens.map((img) => (
                              <div
                                key={img.id_imagem || img.tempId}
                                className="configGaleriaItem"
                                style={{ backgroundImage: `url(${img.url})` }}
                              >
                                <div className="configGaleriaOverlay">
                                  <button
                                    className="configGaleriaRemove"
                                    onClick={() => handleRemoveImagemGaleria(bloco.id_link, img.id_imagem || img.tempId)}
                                    title="Remover imagem"
                                    type="button"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          <button
                            className="configGaleriaBtnConfirm"
                            onClick={() => handleSalvarGaleria(bloco.id_link)}
                            title="Confirmar fotos da galeria"
                            type="button"
                          >
                            ✓
                          </button>
                        </div>
                      );
                    })()}

                    {/* ===== TIPO: VÍDEO ===== */}
                    {bloco.tipo === 'video' && (
                      <div className="configVideoGrid">
                        <div className={`configVideoPreview ${bloco.videoConfirmado ? 'confirmado' : ''}`}>
                          <div className="configVideoPlay">
                            <svg viewBox="0 0 24 24" fill="currentColor">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </div>
                        </div>

                        <div className="configVideoFields">
                          <label className="configLabel">Título do vídeo</label>
                          <div className="configVideoInputRow">
                            <input
                              className="configVideoInput"
                              type="text"
                              placeholder="Ex: Vídeo de Apresentação"
                              value={bloco.titulo || ''}
                              onChange={(e) => handleUpdateBloco(bloco.id_link, 'titulo', e.target.value)}
                            />
                          </div>
                          <label className="configLabel">Link do YouTube</label>
                          <div className="configVideoInputRow">
                            <input
                              className="configVideoInput"
                              type="text"
                              placeholder="https://youtube.com/watch?v=..."
                              value={bloco.url || ''}
                              onChange={(e) => {
                                handleUpdateBloco(bloco.id_link, 'url', e.target.value);
                                handleUpdateBloco(bloco.id_link, 'videoConfirmado', false);
                              }}
                            />
                          </div>
                          <p className="configVideoHint">
                            O player interativo será renderizado automaticamente no seu preview e portfólio.
                          </p>
                          <div className="containerVideoBtnConfirm">
                            <button
                              className="configLinkBtnConfirm"
                              onClick={() => handleConfirmarVideoBloco(bloco.id_link)}
                              title="Confirmar URL do Vídeo"
                              type="button"
                            >
                              ✓
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

          </section>

          {/* ========== COLUNA DIREITA: PREVIEW ========== */}
          <aside className="configPreview">
            <div className="configPreviewHeader">
              <span>Pré-visualização</span>
            </div>

            <div className="phoneFrame"
              style={{
                background: `linear-gradient(180deg, ${perfil.cor_fundo1} 0%, ${perfil.cor_fundo2} 50%, ${perfil.cor_fundo3} 100%)`,
              }}>
              <div className="phoneScreen">

                {/* Avatar + Nome */}
                <div className="phoneProfile" >
                  <div className="phoneAvatar" style={{
                    background:
                      perfil.cor_primaria === 'preta' ? '#000000' :
                        perfil.cor_primaria === 'cinza' ? '#94A3B8' :
                          '#FFFFFF',
                    color:
                      perfil.cor_primaria === 'preta' ? '#FFFFFF' :
                        perfil.cor_primaria === 'cinza' ? '#FFFFFF' :
                          '#000000',
                  }}>
                    {avatarUrl ? (
                      <img
                        src={supabase.storage.from('avatars').getPublicUrl(avatarUrl).data.publicUrl}
                        alt="Avatar"
                        style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', }}
                      />
                    ) : (
                      perfil.fullname ? perfil.fullname.substring(0, 2).toUpperCase() : 'MC'
                    )}
                  </div>
                  <h3 style={{ color: perfil.cor_secundaria }}>{perfil.fullname || 'Seu nome'}</h3>
                  <p style={{ color: perfil.cor_secundaria }}>{perfil.biografia || 'Sua biografia aparecerá aqui.'}</p>
                </div>

                {/* Blocos Ativos do Portfólio na Ordem Selecionada */}
                <div className="phoneBlocks">
                  {blocos.filter((b) => b.visivel).length === 0 ? (
                    <div className="phoneLinkPlaceholder">Nenhum bloco ativo para visualização</div>
                  ) : (
                    blocos
                      .filter((b) => b.visivel)
                      .map((bloco) => {
                        if (bloco.tipo === 'link') {
                          return (
                            <a key={bloco.id_link} href={
                              bloco.url
                                ? (/^https?:\/\//i.test(bloco.url)
                                  ? bloco.url
                                  : `https://${bloco.url}`)
                                : '#'
                            }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="phoneLink"
                              style={{
                                background:
                                  perfil.cor_primaria === 'preta' ? '#000000' :
                                    perfil.cor_primaria === 'cinza' ? '#94A3B8' :
                                      '#FFFFFF',
                                color:
                                  perfil.cor_primaria === 'preta' ? '#FFFFFF' :
                                    perfil.cor_primaria === 'cinza' ? '#FFFFFF' :
                                      '#000000',
                              }}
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
                            <div key={bloco.id_link} className="phoneGaleriaBlock">
                              {bloco.titulo && <h4 className="phoneBlockHeading">{bloco.titulo}</h4>}
                              <div className="phoneGaleriaCarrossel">
                                {imagens.length === 0 ? (
                                  <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.7)' }}>
                                    Galeria vazia
                                  </span>
                                ) : (
                                  imagens.map((img) => (
                                    <div
                                      key={img.id_imagem}
                                      className="phoneGaleriaItemCarrossel"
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
                            <div key={bloco.id_link} className="phoneVideoBlock">
                              {bloco.titulo && <h4 className="phoneBlockHeading">{bloco.titulo}</h4>}
                              {bloco.videoConfirmado && embedUrl ? (
                                <iframe
                                  className="phoneVideoPlayer"
                                  src={embedUrl}
                                  title={bloco.titulo || 'Vídeo'}
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              ) : (
                                <div className="phoneVideoThumb">
                                  <div className="phoneVideoPlayBtn">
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
            </div>
          </aside>

        </div>
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="configFooter">
        <p>© 2025 meu trampo — Feito com paixão para impulsionar talentos independentes.</p>
      </footer>
    </div>
  )
}

export default Configuracao