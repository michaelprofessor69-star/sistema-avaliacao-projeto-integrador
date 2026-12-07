"use client";

import { useState, FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";

type Professor = {
  id: string;
  nome: string;
  papel: string;
  ativo: boolean;
};

type Props = {
  registros: Professor[];
  onAtualizar: () => Promise<void>;
  onAlterarAtivo: (registro: Professor) => Promise<void>;
};

export default function ProfessoresManager({
  registros,
  onAtualizar,
  onAlterarAtivo,
}: Props) {
  const supabase = createClient();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function cadastrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setMensagem("");

    if (senha.length < 6) {
      setErro("A senha deve possuir pelo menos 6 caracteres.");
      return;
    }

    setSalvando(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setErro("Sua sessão expirou. Entre novamente como administrador.");
        return;
      }

      const resposta = await fetch("/api/admin/professores", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ nome, email, senha }),
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        setErro(resultado.error || "Não foi possível cadastrar o professor.");
        return;
      }

      setMensagem("Professor cadastrado com sucesso!");
      setNome("");
      setEmail("");
      setSenha("");

      await onAtualizar();
    } catch {
      setErro("Não foi possível conectar ao servidor.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-bold mb-4">Cadastrar novo professor</h2>

        <form onSubmit={cadastrar} className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Nome completo</label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              className="w-full border rounded-lg p-3"
              placeholder="Nome do professor"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">E-mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border rounded-lg p-3"
              placeholder="professor@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Senha inicial</label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={6}
              className="w-full border rounded-lg p-3"
              placeholder="Mínimo de 6 caracteres"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={salvando}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white rounded-lg p-3 font-bold disabled:opacity-50"
            >
              {salvando ? "Cadastrando..." : "Cadastrar professor"}
            </button>
          </div>
        </form>

        {erro && (
          <p className="mt-4 bg-red-50 text-red-700 border border-red-200 rounded-lg p-3">
            {erro}
          </p>
        )}

        {mensagem && (
          <p className="mt-4 bg-green-50 text-green-700 border border-green-200 rounded-lg p-3">
            {mensagem}
          </p>
        )}
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-bold mb-4">Professores cadastrados</h2>

        <div className="space-y-3">
          {registros.map((professor) => (
            <div
              key={professor.id}
              className="border rounded-lg p-4 flex flex-wrap justify-between items-center gap-3"
            >
              <div>
                <p className="font-semibold text-slate-800">{professor.nome}</p>
                <p className="text-xs text-slate-500">ID: {professor.id}</p>
                <span className={`inline-block mt-1 text-xs font-semibold ${
                  professor.ativo ? "text-green-700" : "text-red-600"
                }`}>
                  {professor.ativo ? "Ativo" : "Inativo"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onAlterarAtivo(professor)}
                className="text-sm font-semibold text-blue-700"
              >
                {professor.ativo ? "Desativar" : "Ativar"}
              </button>
            </div>
          ))}

          {registros.length === 0 && (
            <p className="text-slate-500">Nenhum professor cadastrado.</p>
          )}
        </div>
      </div>
    </div>
  );
}