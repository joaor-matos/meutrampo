import { useEffect, useState } from 'react';
import { supabase } from '../assets/client';

export default function Avatar({ url, initials, onUpload }) {
    const [avatarUrl, setAvatarUrl] = useState(null);
    const [uploading, setUploading] = useState(false);

    // Carrega a imagem atual (pode ser via URL pública ou assinada)
    useEffect(() => {
        if (!url) {
            setAvatarUrl(null);
            return;
        }

        // Usa URL pública (bucket já está público)
        const publicUrl = supabase.storage.from('avatars').getPublicUrl(url).data.publicUrl;
        setAvatarUrl(publicUrl);
    }, [url]);

    async function uploadAvatar(event) {
        try {
            setUploading(true);
            const file = event.target.files?.[0];
            if (!file) return;

            const fileExt = file.name.split('.').pop();
            const { data: { user } } = await supabase.auth.getUser();
            const filePath = `${user.id}/${Date.now()}.${fileExt}`;

            // 1. Remove o avatar antigo, se existir
            if (url) {
                const { error: removeError } = await supabase.storage
                    .from('avatars')
                    .remove([url]);

                if (removeError) {
                    console.warn('Aviso: não foi possível remover o avatar antigo:', removeError.message);
                    // Continua mesmo assim — o importante é subir o novo
                }
            }

            // 2. Faz o upload da nova imagem
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // 3. Atualiza o caminho no banco
            onUpload(filePath);
        } catch (err) {
            alert('Erro ao trocar avatar: ' + err.message);
        } finally {
            setUploading(false);
            event.target.value = '';
        }
    }

    return (
        <div className="configAvatar">
            {avatarUrl ? (
                <img
                    src={avatarUrl}
                    alt="Avatar"
                    style={{ width: '100%', height: '100%', borderRadius: '12px', objectFit: 'cover' }}
                />
            ) : (
                <div className="configAvatarInner">{initials}</div>
            )}

            <label className="configAvatarOverlay" style={{ cursor: 'pointer' }}>
                <input
                    id="avatar-upload-input"
                    type="file"
                    accept="image/*"
                    onChange={uploadAvatar}
                    style={{ display: 'none' }}
                />
            </label>
        </div>
    );
}