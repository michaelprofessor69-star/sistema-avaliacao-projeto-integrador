"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function LoginAdminPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setErro("");
    setCarregando(true);

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    });

    if (error) {
      setErro(
        "Não foi possível entrar. Confira o e-mail, a senha e a confirmação do e-mail."
      );
      setCarregando(false);
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">

        <h1 className="text-3xl font-bold text-slate-800 text-center">
          Área Administrativa
        </h1>

        <p className="text-slate-500 text-center mt-2 mb-8">
          Sistema de Avaliação do Projeto Integrador
        </p>

        <form onSubmit={entrar} className="space-y-5">

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              E-mail
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg p-3 text-slate-800"
              placeholder="Digite seu e-mail"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Senha
            </label>

            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg p-3 text-slate-800"
              placeholder="Digite sua senha"
            />
          </div>

          {erro && (
            <p className="text-red-600 text-sm">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg disabled:opacity-50"
          >
            {carregando ? "Entrando..." : "Entrar"}
          </button>

        </form>

        <div className="text-center mt-6">
          <a href="/" className="text-blue-700 hover:underline">
            Voltar ao início
          </a>
        </div>

      </div>
    </main>
  );
}