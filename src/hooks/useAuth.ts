
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  access_level: 'trial' | 'premium' | 'admin';
}

export const useAuth = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Se Supabase não estiver configurado, usa modo offline/trial
    if (!supabase) {
      const localUser = localStorage.getItem('lumina_user_profile');
      if (localUser) {
        setUser(JSON.parse(localUser));
      }
      setLoading(false);
      return;
    }

    // Verifica sessão ativa no Supabase
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        // Busca perfil estendido
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        setUser({
          id: session.user.id,
          email: session.user.email!,
          full_name: profile?.full_name || session.user.user_metadata.full_name,
          avatar_url: profile?.avatar_url || session.user.user_metadata.avatar_url,
          access_level: profile?.access_level || 'trial'
        });
      }
      setLoading(false);
    };

    checkSession();

    // Escuta mudanças de auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
          
        setUser({
          id: session.user.id,
          email: session.user.email!,
          full_name: profile?.full_name,
          avatar_url: profile?.avatar_url,
          access_level: profile?.access_level || 'trial'
        });
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    if (!supabase) {
      alert("Modo online não configurado.");
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: 'google',
    });
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  return { user, loading, signInWithGoogle, signOut };
};
