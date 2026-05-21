import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, Loader2 } from 'lucide-react';

interface LoginProps {
  onLogin: () => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Simulating API call
    setTimeout(() => {
      const isValidUser1 = (email === 'Pipa@voice2026' || email === 'pipa@voice2026.com.br') && password === '1234';
      const isValidUser2 = (email === 'Althea@educacional' || email === 'althea@educacional.com.br') && password === '4321';

      if (isValidUser1 || isValidUser2) {
        onLogin();
      } else {
        setError('E-mail ou senha inválidos');
        setIsLoading(false);
      }
    }, 1200);
  };

  const handleGoogleLogin = () => {
    setIsLoading(true);
    setTimeout(() => {
      onLogin();
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans selection:bg-blue-100">
      {/* Althea Logo at Very Top - Aligned with the box width */}
      <div className="mb-8 w-full max-w-[440px] flex justify-center">
        <img 
          src="/lexium.png" 
          alt="Lexium" 
          className="w-full h-auto drop-shadow-sm hover:drop-shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all duration-500 cursor-default opacity-90 [mask-image:radial-gradient(ellipse_at_center,black_60%,transparent_100%)]"
          referrerPolicy="no-referrer"
        />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-[440px] bg-white rounded-[40px] shadow-2xl relative overflow-hidden flex flex-col"
      >
        {/* Header Image */}
        <div className="w-full h-48 relative overflow-hidden bg-blue-600 group">
          <motion.img 
            src="/logo-pipa-hcc.png" 
            alt="PIPA Boy" 
            className="w-full h-full object-cover"
            whileHover={{ scale: 1.1, x: 10, y: -5 }}
            transition={{ duration: 4, ease: "linear" }}
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent pointer-events-none" />
        </div>

        {/* Content */}
        <div className="px-10 pb-10 pt-2 flex flex-col">
          <div className="flex items-center gap-3 mb-8">
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">
              PIPA VOICE AI
            </h1>
            <img 
              src="/logo_empresa.png" 
              alt="HCC" 
              className="h-5 w-auto object-contain opacity-70"
              referrerPolicy="no-referrer"
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">
                E-MAIL DE ACESSO
              </label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  className="w-full pl-12 pr-4 py-3 bg-slate-100 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-[18px] transition-all outline-hidden text-slate-900 font-medium placeholder:text-slate-400 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">
                SENHA
              </label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-12 pr-4 py-3 bg-slate-100 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-[18px] transition-all outline-hidden text-slate-900 font-medium placeholder:text-slate-400 text-sm"
                />
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.p 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-rose-500 text-xs font-bold text-center"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-black rounded-xl transition-all shadow-xl shadow-blue-200 active:scale-[0.98] flex items-center justify-center gap-2 text-sm"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                'ACESSAR DASHBOARD'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100" />
            </div>
            <div className="relative flex justify-center text-[9px] uppercase tracking-[0.2em]">
              <span className="bg-white px-4 text-slate-400 font-bold">
                OU ACESSE COM
              </span>
            </div>
          </div>

          {/* Social login */}
          <button 
            onClick={handleGoogleLogin}
            type="button"
            className="w-full py-3 bg-white border-2 border-slate-100 hover:border-slate-200 text-slate-700 font-bold rounded-xl transition-all flex items-center justify-center gap-3 active:scale-[0.98] text-[13px]"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
              <path fill="none" d="M0 0h24v24H0z" />
            </svg>
            Entrar com sua conta Google
          </button>
        </div>
      </motion.div>

      {/* Footer Branding */}
      <footer className="mt-12 opacity-40 hover:opacity-100 transition-opacity flex flex-col items-center gap-2">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
          Parceria Tecnológica
        </p>
        <img 
          src="/logoaltbit.jpeg" 
          alt="Altbit" 
          className="h-6 w-auto grayscale"
          referrerPolicy="no-referrer"
        />
      </footer>
    </div>
  );
}
