import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowLeft, ExternalLink, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { BARBERSHOP_LOGO_FALLBACK } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { auth, googleProvider } from '../lib/firebase';
import { ResilientImage } from './ResilientImage';

interface AdminLoginProps {
  onBackToSite: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onBackToSite }) => {
  const { shopConfig, setAdminSessionActive } = useShop();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsEmailProviderSetup, setNeedsEmailProviderSetup] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setNeedsEmailProviderSetup(false);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (cleanEmail !== 'admin@x.com' || cleanPassword !== 'admin4321') {
      setErrorMsg('E-mail ou senha incorretos. Verifique seus dados de administrador.');
      return;
    }

    setLoading(true);
    try {
      try {
        await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
        setAdminSessionActive(true);
      } catch (signInErr: unknown) {
        const code = (signInErr as { code?: string })?.code || '';
        if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
          try {
            await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
            setAdminSessionActive(true);
          } catch (createErr: unknown) {
            const createCode = (createErr as { code?: string })?.code || '';
            if (createCode === 'auth/operation-not-allowed') {
              setNeedsEmailProviderSetup(true);
              setErrorMsg(
                'O login por E-mail/Senha ainda não foi ativado no Firebase Console. Ative-o no link abaixo ou entre com sua conta Google proprietária.'
              );
            } else if (createCode === 'auth/email-already-in-use') {
              setErrorMsg('Senha incorreta no Firebase para este usuário. Tente novamente ou entre com Google.');
            } else {
              setErrorMsg('Não foi possível autenticar no Firebase. Tente novamente.');
            }
          }
        } else if (code === 'auth/operation-not-allowed') {
          setNeedsEmailProviderSetup(true);
          setErrorMsg(
            'O login por E-mail/Senha ainda não foi ativado no Firebase Console. Ative-o no link abaixo ou entre com sua conta Google proprietária.'
          );
        } else if (code === 'auth/too-many-requests') {
          setErrorMsg('Muitas tentativas seguidas. Aguarde alguns segundos e tente novamente.');
        } else if (code === 'auth/network-request-failed') {
          setErrorMsg('Falha de conexão com a internet. Verifique sua rede e tente novamente.');
        } else {
          setErrorMsg('Não foi possível entrar agora. Tente novamente ou use sua conta Google.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setNeedsEmailProviderSetup(false);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setAdminSessionActive(true);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'Este domínio ainda não está autorizado para popup Google no Firebase Auth. Use o login acima com e-mail e senha.'
        );
      } else {
        setErrorMsg('Não foi possível concluir o login com o Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  const firebaseAuthConsoleUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-[#0A0A0A] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 sm:p-8 shadow-sm">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar para o site</span>
        </button>

        <div className="mt-6 flex items-center gap-3.5">
          <ResilientImage
            src={shopConfig.logoUrl}
            fallbackSrc={BARBERSHOP_LOGO_FALLBACK}
            alt={shopConfig.shopName}
            className="w-12 h-12 rounded-2xl object-cover border border-neutral-200 dark:border-neutral-700"
          />
          <div>
            <h1 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
              Painel Administrativo
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {shopConfig.shopName} · Acesso restrito
            </p>
          </div>
        </div>

        <form onSubmit={handleEmailLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              E-mail de administrador
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@exemplo.com"
              className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] px-3.5 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Senha
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0D0D0D] pl-3.5 pr-11 text-sm text-neutral-950 dark:text-white focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200 space-y-2">
              <p>{errorMsg}</p>
              {needsEmailProviderSetup && (
                <a
                  href={firebaseAuthConsoleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold underline"
                >
                  <span>Ativar E-mail/Senha no Firebase Console</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-bold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Entrando...' : 'Entrar no Painel'}</span>
          </button>
        </form>

        <div className="mt-5 pt-5 border-t border-neutral-200 dark:border-neutral-800">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#171717] text-xs font-semibold text-neutral-900 dark:text-neutral-100 hover:border-[#D4AF37] transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#9e7c16] dark:text-[#D4AF37]" />
            <span>Entrar com Google (Proprietário)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
