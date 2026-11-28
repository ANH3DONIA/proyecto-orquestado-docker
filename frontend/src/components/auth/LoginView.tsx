import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useFitLink } from '../../store/FitLinkContext';
import { AlertBanner } from '../ui/AlertBanner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function LoginView() {
  const { login, pushToast } = useFitLink();
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [recoverEmailError, setRecoverEmailError] = useState('');
  const [recoverSent, setRecoverSent] = useState(false);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const recoverEmailInputRef = useRef<HTMLInputElement>(null);

  const loadUsers = async () => {
    try {
      const res = await fetch(`${API_URL}/api/auth/users/`);
      if (res.ok) {
        const data = await res.json();
        setRegisteredUsers((data.users || []).map((u: { email: string }) => u.email));
      }
    } catch {
      // Backend might still be starting
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim();
    const nextEmailError = !isValidEmail(trimmedEmail)
      ? 'Ingresa un correo electrónico con formato nombre@dominio.mx.'
      : '';
    const nextPasswordError =
      password.length < 6 ? 'La contraseña debe tener al menos 6 caracteres.' : '';

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError) {
      setErrorMsg(nextEmailError);
      emailInputRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      setErrorMsg(nextPasswordError);
      passwordInputRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register/' : '/api/auth/login/';
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password, name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || 'Error al autenticar con el servidor.');
        return;
      }
      if (mode === 'register') {
        pushToast({
          type: 'success',
          title: 'Usuario registrado en MySQL',
          description: `${trimmedEmail} guardado correctamente.`,
        });
      }
      await loadUsers();
      login(trimmedEmail);
    } catch {
      setErrorMsg('No se pudo conectar con el backend en http://localhost:8000.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isValidEmail(email)) {
      const msg = 'Ingresa un correo electrónico con formato nombre@dominio.mx.';
      setRecoverEmailError(msg);
      setErrorMsg(msg);
      recoverEmailInputRef.current?.focus();
      return;
    }

    setRecoverEmailError('');
    setRecoverSent(true);
    pushToast({
      type: 'info',
      title: 'Enlace de recuperación enviado',
      description: `Revisa ${email.trim()}. Vigencia de 60 minutos.`,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F5FF]">
      <header className="border-b border-white/12 bg-[#0B1026] text-white">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-5 lg:px-8">
          <img
            src="/assets/logo/fitlink-logo-amarillo.png"
            alt="FitLink"
            width={116}
            height={24}
            className="h-6 w-auto object-contain select-none"
          />
          <span className="text-xs font-medium text-white/75">Panel de administración</span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[416px] rounded-lg border border-[#D5DCF0] bg-white p-7 sm:p-8">
          {mode === 'login' || mode === 'register' ? (
            <>
              <h1 className="font-display text-2xl leading-tight font-semibold tracking-tight text-[#0B1026]">
                {mode === 'register' ? 'Registrar usuario' : 'Iniciar sesión'}
              </h1>

              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="admin-name"
                      className="block text-xs font-semibold text-[#0B1026]"
                    >
                      Nombre
                    </label>
                    <input
                      id="admin-name"
                      name="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tu nombre…"
                      className="fit-field mt-1.5"
                    />
                  </div>
                )}
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold text-[#0B1026]"
                  >
                    Correo electrónico
                  </label>
                  <input
                    ref={emailInputRef}
                    id="admin-email"
                    name="email"
                    type="email"
                    required
                    spellCheck={false}
                    autoComplete="username"
                    enterKeyHint="next"
                    value={email}
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? 'admin-email-error' : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="admin@fitlinkgym.mx…"
                    className="fit-field mt-1.5"
                  />
                  {emailError && (
                    <p
                      id="admin-email-error"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#A62424]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{emailError}</span>
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-[#0B1026]"
                    >
                      Contraseña
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('recover');
                        setErrorMsg('');
                        setEmailError('');
                        setPasswordError('');
                        setRecoverEmailError('');
                        setRecoverSent(false);
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center text-xs font-medium text-[#2447FF] hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      ref={passwordInputRef}
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      spellCheck={false}
                      autoComplete="current-password"
                      enterKeyHint="done"
                      value={password}
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={passwordError ? 'admin-password-error' : undefined}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError('');
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="Ingresa tu contraseña…"
                      className="fit-field pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#4E597B] hover:text-[#0B1026]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {passwordError && (
                    <p
                      id="admin-password-error"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#A62424]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{passwordError}</span>
                    </p>
                  )}
                </div>

                {errorMsg && <AlertBanner tone="danger" role="alert" description={errorMsg} />}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 min-h-[46px] w-full cursor-pointer rounded-md bg-[#FFD60A] px-5 py-2.5 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900] disabled:opacity-60"
                >
                  {loading
                    ? 'Conectando...'
                    : mode === 'register'
                      ? 'Registrar y entrar'
                      : 'Entrar al panel'}
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'login' ? 'register' : 'login');
                      setErrorMsg('');
                    }}
                    className="cursor-pointer text-xs font-medium text-[#2447FF] hover:underline"
                  >
                    {mode === 'login'
                      ? '¿No tienes cuenta? Regístrate aquí'
                      : '¿Ya tienes cuenta? Inicia sesión'}
                  </button>
                </div>

                {registeredUsers.length > 0 && (
                  <div className="mt-3 rounded-md border border-[#D5DCF0] bg-[#F8FAFF] p-3 text-xs text-[#4E597B]">
                    <p className="font-semibold text-[#0B1026]">
                      Usuarios guardados en MySQL ({registeredUsers.length}):
                    </p>
                    <ul className="mt-1 list-inside list-disc">
                      {registeredUsers.map((u) => (
                        <li key={u}>{u}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                  setRecoverEmailError('');
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-medium text-[#2447FF] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                Volver al inicio de sesión
              </button>

              <h1 className="mt-1 font-display text-2xl leading-tight font-semibold tracking-tight text-[#0B1026]">
                Recuperar acceso
              </h1>

              <form onSubmit={handleRecoverSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="recover-email"
                    className="block text-xs font-semibold text-[#0B1026]"
                  >
                    Correo electrónico
                  </label>
                  <input
                    ref={recoverEmailInputRef}
                    id="recover-email"
                    name="recoverEmail"
                    type="email"
                    required
                    spellCheck={false}
                    autoComplete="email"
                    enterKeyHint="done"
                    value={email}
                    aria-invalid={Boolean(recoverEmailError)}
                    aria-describedby={recoverEmailError ? 'recover-email-error' : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (recoverEmailError) setRecoverEmailError('');
                    }}
                    placeholder="admin@fitlinkgym.mx…"
                    className="fit-field mt-1.5"
                  />
                  {recoverEmailError && (
                    <p
                      id="recover-email-error"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#A62424]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{recoverEmailError}</span>
                    </p>
                  )}
                </div>

                {errorMsg && <AlertBanner tone="danger" role="alert" description={errorMsg} />}

                <button
                  type="submit"
                  className="mt-2 min-h-[46px] w-full cursor-pointer rounded-md bg-[#FFD60A] px-5 py-2.5 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
                >
                  Enviar enlace
                </button>
              </form>

              {recoverSent && (
                <AlertBanner
                  tone="success"
                  role="status"
                  title="Enlace enviado"
                  description="Revisa tu bandeja de correo (vigencia 60 min)."
                  className="mt-4"
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
