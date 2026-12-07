"use client";

import { useEffect, useState, FormEvent, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import ProfessoresManager from "./ProfessoresManager";

type Modulo = "professores" | "cursos-turmas" | "projetos" | "criterios" | "relatorios";
type Campo = {
  nome: string;
  label: string;
  tipo?: string;
  obrigatorio?: boolean;
  opcoes?: { id: number; nome: string }[];
};

const configuracoes: Record<string, { titulo: string; descricao: string; tabela: string; campos: Campo[] }> = {
  professores: {
    titulo: "Gerenciamento de Professores",
    descricao: "Consulte os professores cadastrados e controle o acesso ao sistema.",
    tabela: "profiles",
    campos: [],
  },
  "cursos-turmas": {
    titulo: "Cursos e Turmas",
    descricao: "Cadastre e organize os cursos e suas respectivas turmas.",
    tabela: "cursos",
    campos: [{ nome: "nome", label: "Nome do curso", obrigatorio: true }],
  },
  projetos: {
    titulo: "Gerenciamento de Projetos",
    descricao: "Cadastre projetos e associe-os Ã s turmas.",
    tabela: "projetos",
    campos: [
      { nome: "nome", label: "Nome do projeto", obrigatorio: true },
      { nome: "descricao", label: "DescriÃ§Ã£o", tipo: "textarea" },
      { nome: "turma_id", label: "Turma", tipo: "select", obrigatorio: true },
    ],
  },
  criterios: {
    titulo: "CritÃ©rios de AvaliaÃ§Ã£o",
    descricao: "Configure os critÃ©rios e suas respectivas pontuaÃ§Ãµes.",
    tabela: "criterios",
    campos: [
      { nome: "nome", label: "Nome do critÃ©rio", obrigatorio: true },
      { nome: "descricao", label: "DescriÃ§Ã£o", tipo: "textarea" },
      { nome: "pontuacao_maxima", label: "PontuaÃ§Ã£o mÃ¡xima", tipo: "number", obrigatorio: true },
      { nome: "ordem", label: "Ordem de exibiÃ§Ã£o", tipo: "number", obrigatorio: true },
    ],
  },
};

function AdminModuloConteudo() {
  const params = useParams<{ modulo: string }>();
  const router = useRouter();
  const modulo = params.modulo as Modulo;
  const supabase = createClient();

  const [autorizado, setAutorizado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [registros, setRegistros] = useState<any[]>([]);
  const [cursos, setCursos] = useState<any[]>([]);
  const [turmas, setTurmas] = useState<any[]>([]);
  const [projetos, setProjetos] = useState<any[]>([]);
  const [criterios, setCriterios] = useState<any[]>([]);
  const [notas, setNotas] = useState<any[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<any[]>([]);
  const [editando, setEditando] = useState<number | null>(null);
  const [formulario, setFormulario] = useState<Record<string, string>>({});

  const config = configuracoes[modulo];

  async function verificarAdministrador() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      router.replace("/login-admin");
      return false;
    }

    const { data: perfil } = await supabase
      .from("profiles")
      .select("nome, papel, ativo")
      .eq("id", user.id)
      .single();

    if (!perfil || perfil.papel !== "admin" || !perfil.ativo) {
      router.replace("/login-admin");
      return false;
    }

    setAutorizado(true);
    return true;
  }

  async function carregarDados() {
    setCarregando(true);
    setErro("");

    const permitido = await verificarAdministrador();
    if (!permitido) {
      setCarregando(false);
      return;
    }

    const [rCursos, rTurmas, rProjetos, rCriterios] = await Promise.all([
      supabase.from("cursos").select("*").order("nome"),
      supabase.from("turmas").select("*").order("nome"),
      supabase.from("projetos").select("*").order("nome"),
      supabase.from("criterios").select("*").order("ordem"),
    ]);

    setCursos(rCursos.data || []);
    setTurmas(rTurmas.data || []);
    setProjetos(rProjetos.data || []);
    setCriterios(rCriterios.data || []);

    if (modulo === "professores") {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, nome, papel, ativo")
        .eq("papel", "professor")
        .order("nome");

      if (error) setErro(error.message);
      setRegistros(data || []);
    } else if (modulo === "cursos-turmas") {
      const { data, error } = await supabase.from("cursos").select("*").order("nome");
      if (error) setErro(error.message);
      setRegistros(data || []);
    } else if (modulo === "projetos") {
      const { data, error } = await supabase.from("projetos").select("*").order("nome");
      if (error) setErro(error.message);
      setRegistros(data || []);
    } else if (modulo === "criterios") {
      const { data, error } = await supabase.from("criterios").select("*").order("ordem");
      if (error) setErro(error.message);
      setRegistros(data || []);
    } else if (modulo === "relatorios") {
      const [rAvaliacoes, rNotas] = await Promise.all([
        supabase.from("avaliacoes")
          .select("id, projeto_id, avaliador_nome, observacoes, realizada_em")
          .order("id", { ascending: false }),
        supabase.from("avaliacao_notas")
          .select("avaliacao_id, criterio_id, nota"),
      ]);

      if (rAvaliacoes.error) setErro(rAvaliacoes.error.message);
      if (rNotas.error) setErro(rNotas.error.message);

      setAvaliacoes(rAvaliacoes.data || []);
      setNotas(rNotas.data || []);
    } else {
      setErro("MÃ³dulo nÃ£o encontrado.");
    }

    setCarregando(false);
  }

  useEffect(() => {
    if (configuracoes[modulo] || modulo === "relatorios") {
      carregarDados();
    } else {
      router.replace("/admin");
    }
  }, [modulo]);

  function alterarCampo(nome: string, valor: string) {
    setFormulario((atual) => ({ ...atual, [nome]: valor }));
  }

  function limparFormulario() {
    setFormulario({});
    setEditando(null);
  }

  function iniciarEdicao(registro: any) {
    setEditando(registro.id);
    const valores: Record<string, string> = {};

    (config?.campos || []).forEach((campo) => {
      valores[campo.nome] = registro[campo.nome] == null
        ? ""
        : String(registro[campo.nome]);
    });

    setFormulario(valores);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setMensagem("");

    if (!config) return;

    const dados: Record<string, any> = {};

    for (const campo of config.campos) {
      const valor = formulario[campo.nome] || "";

      if (campo.obrigatorio && !valor.trim()) {
        setErro(`Preencha o campo: ${campo.label}.`);
        return;
      }

      if (campo.tipo === "number") {
        const numero = Number(valor);
        if (!Number.isFinite(numero) || numero < 0) {
          setErro(`Informe um valor vÃ¡lido para ${campo.label}.`);
          return;
        }
        dados[campo.nome] = numero;
      } else if (campo.nome === "turma_id") {
        dados[campo.nome] = Number(valor);
      } else {
        dados[campo.nome] = valor.trim() || null;
      }
    }

    setSalvando(true);

    const consulta = editando !== null
      ? await supabase.from(config.tabela).update(dados).eq("id", editando)
      : await supabase.from(config.tabela).insert({ ...dados, ativo: true });

    if (consulta.error) {
      setErro("NÃ£o foi possÃ­vel salvar: " + consulta.error.message);
    } else {
      setMensagem(editando !== null ? "Registro atualizado com sucesso!" : "Registro cadastrado com sucesso!");
      limparFormulario();
      await carregarDados();
    }

    setSalvando(false);
  }

  async function alterarAtivo(registro: any) {
    const novoEstado = !registro.ativo;
    const { error } = await supabase
      .from(config?.tabela || "profiles")
      .update({ ativo: novoEstado })
      .eq("id", registro.id);

    if (error) {
      setErro("NÃ£o foi possÃ­vel alterar o status: " + error.message);
      return;
    }

    setMensagem(novoEstado ? "Registro ativado." : "Registro desativado.");
    await carregarDados();
  }

  function nomeTurma(id: number) {
    return turmas.find((item) => item.id === id)?.nome || "Turma nÃ£o identificada";
  }

  function nomeCurso(id: number) {
    return cursos.find((item) => item.id === id)?.nome || "Curso nÃ£o identificado";
  }

  function nomeProjeto(id: number) {
    return projetos.find((item) => item.id === id)?.nome || `Projeto ${id}`;
  }

  function exportarCSV() {
    const cabecalho = [
      "Projeto",
      "Avaliador",
      "Data",
      ...criterios.map((criterio) => criterio.nome),
      "Pontuação total",
      "Observações",
    ];

    const linhas = avaliacoes.map((avaliacao) => {
      const projeto = projetos.find(
        (item) => item.id === avaliacao.projeto_id
      );

      const notasAvaliacao = criterios.map((criterio) => {
        const registro = notas.find(
          (item) =>
            item.avaliacao_id === avaliacao.id &&
            item.criterio_id === criterio.id
        );

        return registro?.nota ?? "";
      });

      const total = notasAvaliacao.reduce(
        (soma, nota) => soma + (Number(nota) || 0),
        0
      );

      return [
        projeto?.nome || `Projeto ${avaliacao.projeto_id}`,
        avaliacao.avaliador_nome || "",
        avaliacao.realizada_em
          ? new Date(avaliacao.realizada_em).toLocaleDateString("pt-BR")
          : "",
        ...notasAvaliacao,
        total,
        avaliacao.observacoes || "",
      ];
    });

    const csv = [cabecalho, ...linhas]
      .map((linha) =>
        linha
          .map((valor) => `"${String(valor ?? "").replace(/"/g, '""')}"`)
          .join(";")
      )
      .join("\r\n");

    const arquivoCSV = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(arquivoCSV);
    const link = document.createElement("a");

    link.href = url;
    link.download = `relatorio-avaliacoes-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  if (carregando) {
    return <main className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600">Carregando mÃ³dulo administrativo...</main>;
  }

  if (!autorizado) return null;

  if (modulo === "relatorios") {
    return (
      <main className="min-h-screen bg-slate-100">
        <header className="bg-slate-900 text-white p-6">
          <div className="max-w-7xl mx-auto">
            <button
              type="button"
              onClick={exportarCSV}
              disabled={avaliacoes.length === 0}
              className="mb-4 rounded-lg bg-green-600 px-5 py-2 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              Exportar para Excel (.csv)
            </button>
            <Link href="/admin" className="text-sm text-slate-300 hover:text-white">â† Painel administrativo</Link>
            <h1 className="text-2xl font-bold mt-3">RelatÃ³rios de AvaliaÃ§Ã£o</h1>
            <p className="text-slate-300 mt-1">Resultados e pontuaÃ§Ãµes dos projetos integradores.</p>
          </div>
        </header>

        <section className="max-w-7xl mx-auto p-6">
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-xl shadow p-5">
              <p className="text-sm text-slate-500">AvaliaÃ§Ãµes registradas</p>
              <p className="text-3xl font-bold text-slate-900">{avaliacoes.length}</p>
            </div>
            <div className="bg-white rounded-xl shadow p-5">
              <p className="text-sm text-slate-500">Projetos cadastrados</p>
              <p className="text-3xl font-bold text-slate-900">{projetos.length}</p>
            </div>
            <div className="bg-white rounded-xl shadow p-5">
              <p className="text-sm text-slate-500">CritÃ©rios ativos</p>
              <p className="text-3xl font-bold text-slate-900">{criterios.filter((c) => c.ativo).length}</p>
            </div>
          </div>

          {erro && <p className="bg-red-50 text-red-700 p-4 rounded-lg mb-4">{erro}</p>}

          <div className="space-y-4">
            {avaliacoes.map((avaliacao) => {
              const notasDaAvaliacao = notas.filter((n) => n.avaliacao_id === avaliacao.id);
              const total = notasDaAvaliacao.reduce((soma, n) => soma + Number(n.nota || 0), 0);

              return (
                <details key={avaliacao.id} className="bg-white rounded-xl shadow">
                  <summary className="cursor-pointer p-5 flex flex-wrap justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-slate-800">{nomeProjeto(avaliacao.projeto_id)}</h2>
                      <p className="text-sm text-slate-500">Avaliador: {avaliacao.avaliador_nome || "NÃ£o informado"}</p>
                    </div>
                    <div className="font-bold text-blue-700">{total.toFixed(2)} pontos Â· Ver detalhes â†“</div>
                  </summary>
                  <div className="border-t p-5">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-100">
                          <tr><th className="p-3">CritÃ©rio</th><th className="p-3">Nota</th><th className="p-3">MÃ¡ximo</th></tr>
                        </thead>
                        <tbody>
                          {criterios.map((criterio) => {
                            const nota = notasDaAvaliacao.find((n) => n.criterio_id === criterio.id);
                            return <tr key={criterio.id} className="border-b">
                              <td className="p-3">{criterio.nome}</td>
                              <td className="p-3">{nota ? Number(nota.nota).toFixed(2) : "NÃ£o preenchida"}</td>
                              <td className="p-3">{Number(criterio.pontuacao_maxima).toFixed(2)}</td>
                            </tr>;
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-4 text-slate-700 font-semibold">PontuaÃ§Ã£o total: {total.toFixed(2)}</p>
                    {avaliacao.observacoes && <p className="mt-3 bg-slate-50 rounded-lg p-3 text-slate-600">{avaliacao.observacoes}</p>}
                    {avaliacao.realizada_em && <p className="text-xs text-slate-400 mt-3">{new Date(avaliacao.realizada_em).toLocaleString("pt-BR")}</p>}
                  </div>
                </details>
              );
            })}
            {avaliacoes.length === 0 && <p className="bg-white rounded-xl p-6 text-slate-500">Nenhuma avaliaÃ§Ã£o registrada.</p>}
          </div>
        </section>
      </main>
    );
  }

  const campos = config?.campos || [];
  const titulo = config?.titulo || "MÃ³dulo administrativo";

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white p-6">
        <div className="max-w-7xl mx-auto">
          <Link href="/admin" className="text-sm text-slate-300 hover:text-white">â† Painel administrativo</Link>
          <h1 className="text-2xl font-bold mt-3">{titulo}</h1>
          <p className="text-slate-300 mt-1">{config?.descricao}</p>
        </div>
      </header>

      <section className="max-w-7xl mx-auto p-6">
        {erro && <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-5">{erro}</div>}
        {mensagem && <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-lg mb-5">{mensagem}</div>}

        {modulo === "professores" && (
          <ProfessoresManager registros={registros} onAtualizar={carregarDados} onAlterarAtivo={alterarAtivo} />
        )}

        {modulo === "cursos-turmas" && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="font-bold text-lg mb-4">Cadastrar turma</h2>
              <form onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const dados = new FormData(form);
                const nome = String(dados.get("nome") || "").trim();
                const curso_id = Number(dados.get("curso_id"));
                if (!nome || !curso_id) { setErro("Informe o nome e o curso da turma."); return; }
                const { error } = await supabase.from("turmas").insert({ nome, curso_id, ativo: true });
                if (error) setErro(error.message);
                else { setMensagem("Turma cadastrada com sucesso!"); form.reset(); await carregarDados(); }
              }} className="space-y-3">
                <input name="nome" required placeholder="Nome da turma" className="w-full border rounded-lg p-3" />
                <select name="curso_id" required className="w-full border rounded-lg p-3">
                  <option value="">Selecione o curso</option>
                  {cursos.filter((c) => c.ativo).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
                <button className="bg-blue-700 text-white rounded-lg px-5 py-3 font-semibold">Cadastrar turma</button>
              </form>
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="font-bold text-lg mb-4">Turmas cadastradas</h2>
              <div className="space-y-3">
                {turmas.map((t) => <div key={t.id} className="border rounded-lg p-3 flex justify-between gap-3">
                  <div><p className="font-semibold">{t.nome}</p><p className="text-sm text-slate-500">{nomeCurso(t.curso_id)}</p><p className="text-xs text-slate-400">{t.ativo ? "Ativa" : "Inativa"}</p></div>
                  <button onClick={async () => {
                    const { error } = await supabase.from("turmas").update({ ativo: !t.ativo }).eq("id", t.id);
                    if (error) setErro(error.message); else await carregarDados();
                  }} className="text-sm text-blue-700 font-semibold">{t.ativo ? "Desativar" : "Ativar"}</button>
                </div>)}
              </div>
            </div>
          </div>
        )}

        {modulo !== "cursos-turmas" && modulo !== "professores" && (
          <div className="grid lg:grid-cols-[360px_1fr] gap-6">
            {campos.length > 0 && (
              <form onSubmit={salvar} className="bg-white rounded-xl shadow p-6 h-fit space-y-4">
                <h2 className="font-bold text-lg">{editando !== null ? "Editar registro" : "Novo cadastro"}</h2>
                {campos.map((campo) => (
                  <div key={campo.nome}>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">{campo.label}</label>
                    {campo.tipo === "textarea" ? (
                      <textarea value={formulario[campo.nome] || ""} onChange={(e) => alterarCampo(campo.nome, e.target.value)} required={campo.obrigatorio} rows={4} className="w-full border rounded-lg p-3" />
                    ) : campo.tipo === "select" ? (
                      <select value={formulario[campo.nome] || ""} onChange={(e) => alterarCampo(campo.nome, e.target.value)} required={campo.obrigatorio} className="w-full border rounded-lg p-3">
                        <option value="">Selecione</option>
                        {turmas.filter((t) => t.ativo).map((t) => <option key={t.id} value={t.id}>{t.nome} â€” {nomeCurso(t.curso_id)}</option>)}
                      </select>
                    ) : (
                      <input type={campo.tipo || "text"} min={campo.tipo === "number" ? "0" : undefined} step={campo.tipo === "number" ? "0.01" : undefined} value={formulario[campo.nome] || ""} onChange={(e) => alterarCampo(campo.nome, e.target.value)} required={campo.obrigatorio} className="w-full border rounded-lg p-3" />
                    )}
                  </div>
                ))}
                <button disabled={salvando} className="w-full bg-blue-700 hover:bg-blue-800 text-white rounded-lg p-3 font-bold disabled:opacity-50">{salvando ? "Salvando..." : editando !== null ? "Salvar alteraÃ§Ãµes" : "Cadastrar"}</button>
                {editando !== null && <button type="button" onClick={limparFormulario} className="w-full border rounded-lg p-3">Cancelar ediÃ§Ã£o</button>}
              </form>
            )}

            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="font-bold text-lg mb-4">{modulo === "projetos" ? "Projetos cadastrados" : "CritÃ©rios cadastrados"}</h2>
              <div className="space-y-3">
                {registros.map((registro) => (
                  <div key={registro.id} className="border rounded-lg p-4 flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <p className="font-semibold text-slate-800">{registro.nome}</p>
                      {modulo === "projetos" && <p className="text-sm text-slate-500">{nomeTurma(registro.turma_id)}</p>}
                      {modulo === "criterios" && <p className="text-sm text-slate-500">PontuaÃ§Ã£o mÃ¡xima: {registro.pontuacao_maxima} Â· Ordem: {registro.ordem}</p>}
                      
                      <span className={`inline-block mt-1 text-xs font-semibold ${registro.ativo ? "text-green-700" : "text-red-600"}`}>{registro.ativo ? "Ativo" : "Inativo"}</span>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => iniciarEdicao(registro)} className="text-blue-700 font-semibold text-sm">Editar</button>
                      <button onClick={() => alterarAtivo(registro)} className="text-sm font-semibold text-slate-600">{registro.ativo ? "Desativar" : "Ativar"}</button>
                    </div>
                  </div>
                ))}
                {registros.length === 0 && <p className="text-slate-500">Nenhum registro encontrado.</p>}
              </div>
            </div>
          </div>
        )}

        <Link href="/admin" className="inline-block mt-8 text-blue-700 hover:underline">Voltar ao painel administrativo</Link>
      </section>
    </main>
  );
}

export default function AdminModuloPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-slate-600">Carregando módulo administrativo...</p>
      </main>
    }>
      <AdminModuloConteudo />
    </Suspense>
  );
}