
"use client";

import { useState } from "react";

export default function ProfessorPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    alert("Tela de login criada! A autenticação será implementada na próxima etapa.");
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">

        <h1 className="text-3xl font-bold text-slate-800 text-center">
          Área do Professor
        </h1>

        <p className="text-slate-500 text-center mt-2">
          Sistema de Avaliação do Projeto Integrador
        </p>

        <form onSubmit={entrar} className="mt-8 space-y-5">

          <div>
            <label className="block text-slate-700 font-semibold mb-2">
              E-mail
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Digite seu e-mail"
              required
              className="w-full border border-slate-300 rounded-lg p-3 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-2">
              Senha
            </label>

            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite sua senha"
              required
              className="w-full border border-slate-300 rounded-lg p-3 text-slate-800"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg"
          >
            Entrar
          </button>

        </form>

        <a
          href="/"
          className="block text-center text-blue-600 mt-6 hover:underline"
        >
          Voltar ao início
        </a>

      </div>
    </main>
  );
}
