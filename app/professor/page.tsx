"use client";

import { useEffect, useState, FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";

type Projeto = {
  id: number;
  nome: string;
  descricao: string | null;
  turma_id: number;
};

type Criterio = {
  id: number;
  nome: string;
  descricao: string | null;
  pontuacao_maxima: number;
  ordem: number;
};

type Curso = {
  id: number;
  nome: string;
};

type Turma = {
  id: number;
  curso_id: number;
  nome: string;
};

type AvaliacaoPendente = {
  id: number;
  projeto_id: number;
  avaliador_nome: string;
  observacoes: string | null;
  quantidade_notas: number;
};

type AvaliacaoGeral = {
  id: number;
  projeto_id: number;
  professor_id: string;
  avaliador_nome: string;
  observacoes: string | null;
  realizada_em: string | null;
  notas: {
    criterio_id: number;
    nota: number;
  }[];
};

export default function ProfessorPage() {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [userId, setUserId] = useState("");
  const [nomePerfil, setNomePerfil] = useState("");

  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [criterios, setCriterios] = useState<Criterio[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);

  const [projetoNome, setProjetoNome] = useState("");
  const [projetoDescricao, setProjetoDescricao] = useState("");
  const [cursoId, setCursoId] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [projetoEditandoId, setProjetoEditandoId] = useState<number | null>(null);
  const [salvandoProjeto, setSalvandoProjeto] = useState(false);

  const [avaliadorNome, setAvaliadorNome] = useState("");
  const [projetoId, setProjetoId] = useState("");
  const [notas, setNotas] = useState<Record<number, string>>({});
  const [observacoes, setObservacoes] = useState("");
  const [avaliacoesPendentes, setAvaliacoesPendentes] = useState<AvaliacaoPendente[]>([]);
  const [avaliacoesTodas, setAvaliacoesTodas] = useState<AvaliacaoGeral[]>([]);
  const [avaliacaoEditandoId, setAvaliacaoEditandoId] = useState<number | null>(null);

  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  async function carregarDados(idUsuario: string) {
    setCarregando(true);
    setErro("");

    const { data: perfil, error: erroPerfil } = await supabase
      .from("profiles")
      .select("nome, papel, ativo")
      .eq("id", idUsuario)
      .single();

    if (erroPerfil || !perfil || perfil.papel !== "professor" || !perfil.ativo) {
      setErro("Este usuario nao possui um perfil de professor ativo.");
      setCarregando(false);
      return;
    }

    setNomePerfil(perfil.nome);
    setAvaliadorNome(perfil.nome);

    const [
      resultadoProjetos,
      resultadoCriterios,
      resultadoCursos,
      resultadoTurmas,
    ] = await Promise.all([
      supabase
        .from("projetos")
        .select("id, nome, descricao, turma_id")
        .eq("ativo", true)
        .order("nome"),
      supabase
        .from("criterios")
        .select("id, nome, descricao, pontuacao_maxima, ordem")
        .eq("ativo", true)
        .order("ordem"),
      supabase
        .from("cursos")
        .select("id, nome")
        .eq("ativo", true)
        .order("nome"),
      supabase
        .from("turmas")
        .select("id, curso_id, nome")
        .eq("ativo", true)
        .order("nome"),
    ]);

    if (resultadoProjetos.error) {
      setErro("Erro ao carregar projetos: " + resultadoProjetos.error.message);
      setCarregando(false);
      return;
    }

    if (resultadoCriterios.error) {
      setErro("Erro ao carregar criterios: " + resultadoCriterios.error.message);
      setCarregando(false);
      return;
    }

    if (resultadoCursos.error) {
      setErro("Erro ao carregar cursos: " + resultadoCursos.error.message);
      setCarregando(false);
      return;
    }

    if (resultadoTurmas.error) {
      setErro("Erro ao carregar turmas: " + resultadoTurmas.error.message);
      setCarregando(false);
      return;
    }

    setProjetos(resultadoProjetos.data || []);
    setCriterios(resultadoCriterios.data || []);
    setCursos(resultadoCursos.data || []);
    setTurmas(resultadoTurmas.data || []);

    await carregarAvaliacoesPendentes(
      idUsuario,
      resultadoCriterios.data || []
    );

    setUserId(idUsuario);
    setCarregando(false);
  }

  async function carregarTodasAvaliacoes() {
    const { data: lista, error } = await supabase
      .from("avaliacoes")
      .select("id, projeto_id, professor_id, avaliador_nome, observacoes, realizada_em")
      .order("id", { ascending: false });

    if (error) {
      setErro("Erro ao carregar avaliações dos professores: " + error.message);
      return;
    }

    if (!lista || lista.length === 0) {
      setAvaliacoesTodas([]);
      return;
    }

    const ids = lista.map((avaliacao) => avaliacao.id);

    const { data: notasTodas, error: erroNotas } = await supabase
      .from("avaliacao_notas")
      .select("avaliacao_id, criterio_id, nota")
      .in("avaliacao_id", ids);

    if (erroNotas) {
      setErro("Erro ao carregar notas das avaliações: " + erroNotas.message);
      return;
    }

    setAvaliacoesTodas(
      lista.map((avaliacao) => ({
        ...avaliacao,
        notas: (notasTodas || [])
          .filter((nota) => nota.avaliacao_id === avaliacao.id)
          .map((nota) => ({
            criterio_id: nota.criterio_id,
            nota: nota.nota,
          })),
      }))
    );
  }

  async function carregarAvaliacoesPendentes(
    idUsuario: string,
    listaCriterios: Criterio[]
  ) {
    await carregarTodasAvaliacoes();

    const { data: avaliacoes, error } = await supabase
      .from("avaliacoes")
      .select("id, projeto_id, avaliador_nome, observacoes")
      .eq("professor_id", idUsuario)
      .order("id", { ascending: false });

    if (error) {
      setErro("Erro ao consultar avaliacoes: " + error.message);
      return;
    }

    if (!avaliacoes || avaliacoes.length === 0 || listaCriterios.length === 0) {
      setAvaliacoesPendentes([]);
      return;
    }

    const ids = avaliacoes.map((avaliacao) => avaliacao.id);

    const { data: notasExistentes, error: erroNotas } = await supabase
      .from("avaliacao_notas")
      .select("avaliacao_id, criterio_id")
      .in("avaliacao_id", ids);

    if (erroNotas) {
      setErro("Erro ao consultar notas existentes: " + erroNotas.message);
      return;
    }

    const pendentes = avaliacoes
      .map((avaliacao) => {
        const quantidade = new Set(
          (notasExistentes || [])
            .filter((nota) => nota.avaliacao_id === avaliacao.id)
            .map((nota) => nota.criterio_id)
        ).size;

        return {
          ...avaliacao,
          quantidade_notas: quantidade,
        };
      })
      .filter(
        (avaliacao) => avaliacao.quantidade_notas < listaCriterios.length
      );

    setAvaliacoesPendentes(pendentes);
  }

  useEffect(() => {
    async function verificarSessao() {
      const { data } = await supabase.auth.getSession();

      if (data.session?.user) {
        await carregarDados(data.session.user.id);
      }
    }

    verificarSessao();
  }, []);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setMensagem("");
    setCarregando(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });

    if (error || !data.user) {
      setErro(error?.message || "Nao foi possivel realizar o login.");
      setCarregando(false);
      return;
    }

    await carregarDados(data.user.id);
    setSenha("");
  }

  async function sair() {
    await supabase.auth.signOut({ scope: "local" });

    setUserId("");
    setNomePerfil("");
    setProjetos([]);
    setCriterios([]);
    setCursos([]);
    setTurmas([]);
    setAvaliacoesPendentes([]);
    setAvaliacaoEditandoId(null);
    cancelarEdicao();
    setProjetoId("");
    setAvaliadorNome(nomePerfil);
    setNotas({});
    setObservacoes("");
    setErro("");
    setMensagem("");
  }

  function cancelarEdicao() {
    setProjetoEditandoId(null);
    setProjetoNome("");
    setProjetoDescricao("");
    setCursoId("");
    setTurmaId("");
  }

  function iniciarEdicao(projeto: Projeto) {
    const turma = turmas.find((item) => item.id === projeto.turma_id);

    setProjetoEditandoId(projeto.id);
    setProjetoNome(projeto.nome);
    setProjetoDescricao(projeto.descricao || "");
    setTurmaId(String(projeto.turma_id));
    setCursoId(turma ? String(turma.curso_id) : "");
    setErro("");
    setMensagem("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function salvarProjeto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setMensagem("");

    if (!projetoNome.trim()) {
      setErro("Informe o nome do projeto.");
      return;
    }

    if (!cursoId || !turmaId) {
      setErro("Selecione o curso e a turma.");
      return;
    }

    const turmaValida = turmas.find(
      (turma) =>
        turma.id === Number(turmaId) &&
        turma.curso_id === Number(cursoId)
    );

    if (!turmaValida) {
      setErro("A turma selecionada nao pertence ao curso informado.");
      return;
    }

    setSalvandoProjeto(true);

    const dadosProjeto = {
      nome: projetoNome.trim(),
      descricao: projetoDescricao.trim() || null,
      turma_id: Number(turmaId),
    };

    if (projetoEditandoId !== null) {
      const { data, error } = await supabase
        .from("projetos")
        .update(dadosProjeto)
        .eq("id", projetoEditandoId)
        .select("id, nome, descricao, turma_id")
        .single();

      if (error || !data) {
        setErro("Erro ao atualizar projeto: " + (error?.message || "Registro nao retornado."));
        setSalvandoProjeto(false);
        return;
      }

      setProjetos((anteriores) =>
        anteriores
          .map((projeto) =>
            projeto.id === projetoEditandoId ? data : projeto
          )
          .sort((a, b) => a.nome.localeCompare(b.nome))
      );

      setMensagem("Projeto atualizado com sucesso!");
    } else {
      const { data, error } = await supabase
        .from("projetos")
        .insert({
          ...dadosProjeto,
          ativo: true,
        })
        .select("id, nome, descricao, turma_id")
        .single();

      if (error || !data) {
        setErro("Erro ao cadastrar projeto: " + (error?.message || "Registro nao retornado."));
        setSalvandoProjeto(false);
        return;
      }

      setProjetos((anteriores) =>
        [...anteriores, data].sort((a, b) =>
          a.nome.localeCompare(b.nome)
        )
      );

      setMensagem("Projeto cadastrado com sucesso!");
    }

    cancelarEdicao();
    setSalvandoProjeto(false);
  }

  function atualizarNota(idCriterio: number, valor: string) {
    setNotas((anterior) => ({
      ...anterior,
      [idCriterio]: valor,
    }));
  }

  async function continuarAvaliacao(avaliacao: AvaliacaoPendente) {
    setErro("");
    setMensagem("");
    setAvaliacaoEditandoId(avaliacao.id);
    setAvaliadorNome(avaliacao.avaliador_nome || "");
    setProjetoId(String(avaliacao.projeto_id));
    setObservacoes(avaliacao.observacoes || "");

    const { data, error } = await supabase
      .from("avaliacao_notas")
      .select("criterio_id, nota")
      .eq("avaliacao_id", avaliacao.id);

    if (error) {
      setErro("Erro ao carregar notas: " + error.message);
      return;
    }

    const notasCarregadas: Record<number, string> = {};

    (data || []).forEach((item) => {
      notasCarregadas[item.criterio_id] = String(item.nota);
    });

    setNotas(notasCarregadas);

    document.getElementById("form-avaliacao")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function cancelarContinuacao() {
    setAvaliacaoEditandoId(null);
    setAvaliadorNome(nomePerfil);
    setProjetoId("");
    setNotas({});
    setObservacoes("");
    setErro("");
    setMensagem("");
  }

  
async function salvarAvaliacao(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  setErro("");
  setMensagem("");

  if (!avaliadorNome.trim()) {
    setErro("Informe seu nome antes de continuar.");
    return;
  }

  if (!projetoId) {
    setErro("Selecione um projeto.");
    return;
  }

  if (criterios.length === 0) {
    setErro("Nao existem criterios ativos cadastrados.");
    return;
  }

  for (const criterio of criterios) {
    const valor = notas[criterio.id];

    if (valor === undefined || valor.trim() === "") {
      setErro(`Informe a nota do criterio: ${criterio.nome}.`);
      return;
    }

    const nota = Number(valor);

    if (
      !Number.isFinite(nota) ||
      nota < 0 ||
      nota > Number(criterio.pontuacao_maxima)
    ) {
      setErro(
        `A nota de "${criterio.nome}" deve estar entre 0 e ${criterio.pontuacao_maxima}.`
      );
      return;
    }
  }

  setSalvando(true);

  const estavaEditando = avaliacaoEditandoId !== null;
  let idAvaliacao = avaliacaoEditandoId;

  try {
    // 1. Atualiza uma avaliacao existente ou cria uma nova
    if (idAvaliacao !== null) {
      const { error } = await supabase
        .from("avaliacoes")
        .update({
          projeto_id: Number(projetoId),
          avaliador_nome: avaliadorNome.trim(),
          observacoes: observacoes.trim() || null,
        })
        .eq("id", idAvaliacao)
        .eq("professor_id", userId);

      if (error) {
        throw new Error("Erro ao atualizar avaliacao: " + error.message);
      }
    } else {
      const { data, error } = await supabase
        .from("avaliacoes")
        .insert({
          projeto_id: Number(projetoId),
          professor_id: userId,
          avaliador_nome: avaliadorNome.trim(),
          observacoes: observacoes.trim() || null,
        })
        .select("id")
        .single();

      if (error || !data) {
        throw new Error(
          "Erro ao criar avaliacao: " +
          (error?.message || "Registro nao retornado.")
        );
      }

      idAvaliacao = data.id;

      // Guarda imediatamente o ID para evitar duplicidade
      setAvaliacaoEditandoId(idAvaliacao);
    }

    // 2. Consulta as notas que ja foram gravadas
    const { data: notasExistentes, error: erroConsulta } = await supabase
      .from("avaliacao_notas")
      .select("criterio_id")
      .eq("avaliacao_id", idAvaliacao);

    if (erroConsulta) {
      throw new Error(
        "A avaliacao foi identificada, mas nao foi possivel consultar as notas: " +
        erroConsulta.message
      );
    }

    const idsExistentes = new Set(
      (notasExistentes || []).map((item) => item.criterio_id)
    );

    // 3. Atualiza as notas existentes e insere as que faltam
    for (const criterio of criterios) {
      const nota = Number(notas[criterio.id]);

      if (idsExistentes.has(criterio.id)) {
        const { error } = await supabase
          .from("avaliacao_notas")
          .update({ nota })
          .eq("avaliacao_id", idAvaliacao)
          .eq("criterio_id", criterio.id);

        if (error) {
          throw new Error(
            `Erro ao atualizar a nota de "${criterio.nome}": ${error.message}`
          );
        }
      } else {
        const { error } = await supabase
          .from("avaliacao_notas")
          .insert({
            avaliacao_id: idAvaliacao,
            criterio_id: criterio.id,
            nota,
          });

        if (error) {
          throw new Error(
            `Erro ao registrar a nota de "${criterio.nome}": ${error.message}`
          );
        }
      }
    }

    // 4. Atualiza a lista de avaliacoes pendentes
    await carregarAvaliacoesPendentes(userId, criterios);

    setMensagem(
      estavaEditando
        ? "Avaliacao atualizada com sucesso!"
        : "Avaliacao registrada com sucesso!"
    );

    // 5. Limpa o formulario somente depois de concluir tudo
    setAvaliacaoEditandoId(null);
    setProjetoId("");
    setAvaliadorNome(nomePerfil);
    setNotas({});
    setObservacoes("");

  } catch (erroCapturado) {
    const mensagemErro =
      erroCapturado instanceof Error
        ? erroCapturado.message
        : "Ocorreu um erro inesperado ao salvar a avaliacao.";

    setErro(mensagemErro);

    // Se o registro ja foi criado, mantem o ID para continuar depois
    if (idAvaliacao !== null) {
      setAvaliacaoEditandoId(idAvaliacao);
      await carregarAvaliacoesPendentes(userId, criterios);
    }

  } finally {
    setSalvando(false);
  }
}

  const turmasDoCurso = turmas.filter(
    (turma) => String(turma.curso_id) === cursoId
  );

  if (carregando) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="rounded-2xl bg-white p-8 shadow text-slate-700">
          Carregando...
        </div>
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-3xl">
              👨‍🏫
            </div>

            <h1 className="text-3xl font-bold text-slate-800">
              Area do Professor
            </h1>

            <p className="mt-2 text-slate-500">
              Acesse o sistema para cadastrar e avaliar os projetos integradores.
            </p>
          </div>

          <form onSubmit={entrar} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                E-mail
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500"
                placeholder="Digite o e-mail"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Senha
              </label>

              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500"
                placeholder="Digite a senha"
              />
            </div>

            {erro && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-lg bg-blue-700 p-3 font-bold text-white transition hover:bg-blue-800 disabled:opacity-50"
            >
              Entrar
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Sistema de Avaliacao do Projeto Integrador
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 px-6 py-6 text-white shadow-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Sistema de Projetos Integradores
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Area do Professor
            </p>
          </div>

          <button
            onClick={sair}
            className="rounded-lg bg-red-600 px-5 py-2 font-semibold hover:bg-red-700"
          >
            Sair
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Conta conectada</p>
          <p className="font-bold text-slate-800">{nomePerfil}</p>
          <p className="mt-1 text-xs text-slate-500">
            Seu nome é preenchido automaticamente pelo cadastro. Você pode alterá-lo em cada avaliação.
          </p>
        </section>

        {erro && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {erro}
          </div>
        )}

        {mensagem && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {mensagem}
          </div>
        )}

        <section className="rounded-2xl bg-white p-6 shadow-lg md:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-800">
              Gerenciamento de projetos
            </h2>
            <p className="mt-1 text-slate-500">
              Cadastre e organize os projetos integradores.
            </p>
          </div>

          <form onSubmit={salvarProjeto} className="space-y-4">
            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                Nome do projeto
              </label>
              <input
                type="text"
                value={projetoNome}
                onChange={(e) => setProjetoNome(e.target.value)}
                required
                maxLength={200}
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500"
                placeholder="Digite o nome do projeto"
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                Curso
              </label>
              <select
                value={cursoId}
                onChange={(e) => {
                  setCursoId(e.target.value);
                  setTurmaId("");
                }}
                required
                className="w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-blue-500"
              >
                <option value="">Selecione o curso</option>
                {cursos.map((curso) => (
                  <option key={curso.id} value={curso.id}>
                    {curso.nome}
                  </option>
                ))}
              </select>

              {cursos.length === 0 && (
                <p className="mt-2 text-sm text-amber-700">
                  Nenhum curso ativo foi encontrado.
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                Turma
              </label>
              <select
                value={turmaId}
                onChange={(e) => setTurmaId(e.target.value)}
                required
                disabled={!cursoId}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-blue-500 disabled:bg-slate-100"
              >
                <option value="">Selecione a turma</option>
                {turmasDoCurso.map((turma) => (
                  <option key={turma.id} value={turma.id}>
                    {turma.nome}
                  </option>
                ))}
              </select>

              {cursoId && turmasDoCurso.length === 0 && (
                <p className="mt-2 text-sm text-amber-700">
                  Nao existem turmas ativas para este curso.
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                Descricao do projeto
              </label>
              <textarea
                value={projetoDescricao}
                onChange={(e) => setProjetoDescricao(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500"
                placeholder="Descreva os objetivos e as caracteristicas do projeto..."
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={salvandoProjeto || cursos.length === 0 || turmasDoCurso.length === 0}
                className="rounded-lg bg-blue-700 px-6 py-3 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {salvandoProjeto
                  ? "Salvando..."
                  : projetoEditandoId !== null
                    ? "Atualizar projeto"
                    : "Cadastrar projeto"}
              </button>

              {projetoEditandoId !== null && (
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar edicao
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-lg md:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">
                Projetos cadastrados
              </h2>
              <p className="mt-1 text-slate-500">
                Consulte e edite os projetos ativos.
              </p>
            </div>

            <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-bold text-blue-800">
              {projetos.length} projeto(s)
            </span>
          </div>

          {projetos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
              Nenhum projeto cadastrado ainda.
            </div>
          ) : (
            <div className="space-y-4">
              {projetos.map((projeto) => {
                const turma = turmas.find(
                  (item) => item.id === projeto.turma_id
                );

                const curso = turma
                  ? cursos.find((item) => item.id === turma.curso_id)
                  : null;

                return (
                  <article
                    key={projeto.id}
                    className="rounded-xl border border-slate-200 p-5 transition hover:border-blue-300"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-bold text-slate-800">
                          {projeto.nome}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          Curso: {curso?.nome || "Nao identificado"} | Turma: {turma?.nome || "Nao identificada"}
                        </p>

                        {projeto.descricao && (
                          <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                            {projeto.descricao}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => iniciarEdicao(projeto)}
                        className="rounded-lg bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-200"
                      >
                        Editar
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-lg md:p-8">
          <div className="mb-5">
            <h2 className="text-2xl font-bold text-slate-800">
              Avaliacoes incompletas
            </h2>
            <p className="mt-1 text-slate-500">
              Continue uma avaliacao que ainda possui criterios sem nota.
            </p>
          </div>

          {avaliacoesPendentes.length === 0 ? (
            <p className="rounded-lg bg-green-50 p-4 text-green-800">
              Nenhuma avaliacao incompleta foi encontrada.
            </p>
          ) : (
            <div className="space-y-3">
              {avaliacoesPendentes.map((avaliacao) => {
                const projeto = projetos.find(
                  (item) => item.id === avaliacao.projeto_id
                );

                return (
                  <article
                    key={avaliacao.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4"
                  >
                    <div>
                      <h3 className="font-bold text-slate-800">
                        {projeto?.nome || `Projeto ${avaliacao.projeto_id}`}
                      </h3>
                      <p className="text-sm text-slate-600">
                        Avaliador: {avaliacao.avaliador_nome}
                      </p>
                      <p className="text-sm font-semibold text-amber-800">
                        {avaliacao.quantidade_notas} de {criterios.length} criterios preenchidos
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => continuarAvaliacao(avaliacao)}
                      className="rounded-lg bg-amber-600 px-5 py-2 font-semibold text-white hover:bg-amber-700"
                    >
                      Continuar avaliacao
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-lg md:p-8">
          <div className="mb-5">
            <h2 className="text-2xl font-bold text-slate-800">
              Avaliações de todos os professores
            </h2>
            <p className="mt-1 text-slate-500">
              Consulte as avaliações realizadas por todos os professores.
              Somente suas próprias avaliações podem ser editadas.
            </p>
          </div>

          {avaliacoesTodas.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-4 text-slate-600">
              Nenhuma avaliação foi registrada até o momento.
            </p>
          ) : (
            <div className="space-y-4">
              {avaliacoesTodas.map((avaliacao) => {
                const projeto = projetos.find(
                  (item) => item.id === avaliacao.projeto_id
                );

                const quantidadePreenchida = avaliacao.notas.length;
                const completa =
                  criterios.length > 0 &&
                  quantidadePreenchida >= criterios.length;

                const minhaAvaliacao =
                  avaliacao.professor_id === userId;

                return (
                  <article
                    key={avaliacao.id}
                    className="rounded-xl border border-slate-200 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-800">
                          {projeto?.nome || `Projeto ${avaliacao.projeto_id}`}
                        </h3>

                        <p className="mt-1 text-sm text-slate-600">
                          Avaliador: {avaliacao.avaliador_nome || "Não informado"}
                        </p>

                        <p className="text-sm text-slate-500">
                          Avaliação #{avaliacao.id}
                          {avaliacao.realizada_em
                            ? ` • ${new Date(avaliacao.realizada_em).toLocaleString("pt-BR")}`
                            : ""}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          completa
                            ? "bg-green-100 text-green-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {completa ? "Concluída" : "Incompleta"}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {criterios.map((criterio) => {
                        const nota = avaliacao.notas.find(
                          (item) => item.criterio_id === criterio.id
                        );

                        return (
                          <div
                            key={criterio.id}
                            className="rounded-lg bg-slate-50 p-3"
                          >
                            <p className="text-sm text-slate-600">
                              {criterio.nome}
                            </p>
                            <p className="font-bold text-slate-800">
                              {nota ? nota.nota : "Não preenchida"}
                              {nota ? ` / ${criterio.pontuacao_maxima}` : ""}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {avaliacao.observacoes && (
                      <div className="mt-4 rounded-lg bg-blue-50 p-3">
                        <p className="text-sm font-semibold text-blue-900">
                          Observações
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-blue-800">
                          {avaliacao.observacoes}
                        </p>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-slate-500">
                        {minhaAvaliacao
                          ? "Esta avaliação foi realizada por você."
                          : "Avaliação de outro professor — somente consulta."}
                      </p>

                      {minhaAvaliacao && (
                        <button
                          type="button"
                          onClick={() =>
                            continuarAvaliacao({
                              id: avaliacao.id,
                              projeto_id: avaliacao.projeto_id,
                              avaliador_nome: avaliacao.avaliador_nome,
                              observacoes: avaliacao.observacoes,
                              quantidade_notas: quantidadePreenchida,
                            })
                          }
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                        >
                          Editar minha avaliação
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <form
          id="form-avaliacao"
          onSubmit={salvarAvaliacao}
          className="space-y-6 rounded-2xl bg-white p-6 shadow-lg md:p-8"
        >
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {avaliacaoEditandoId !== null
                ? `Continuar avaliacao #${avaliacaoEditandoId}`
                : "Nova avaliacao"}
            </h2>
            <p className="mt-1 text-slate-500">
              Preencha os dados e atribua as notas aos criterios.
            </p>
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">
              Nome do professor avaliador
            </label>
            <input
              type="text"
              value={avaliadorNome}
              onChange={(e) => setAvaliadorNome(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500"
              placeholder="Digite seu nome completo"
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">
              Projeto integrador
            </label>
            <select
              value={projetoId}
              onChange={(e) => setProjetoId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-blue-500"
            >
              <option value="">Selecione um projeto</option>
              {projetos.map((projeto) => (
                <option key={projeto.id} value={projeto.id}>
                  {projeto.nome}
                </option>
              ))}
            </select>

            {projetos.length === 0 && (
              <p className="mt-2 text-sm text-amber-700">
                Nenhum projeto ativo foi encontrado.
              </p>
            )}
          </div>

          <div>
            <h3 className="mb-4 text-xl font-bold text-slate-800">
              Criterios de avaliacao
            </h3>

            {criterios.length === 0 ? (
              <p className="rounded-lg bg-amber-50 p-4 text-amber-800">
                Nenhum criterio ativo foi encontrado no sistema.
              </p>
            ) : (
              <div className="space-y-4">
                {criterios.map((criterio, indice) => (
                  <div
                    key={criterio.id}
                    className="rounded-xl border border-slate-200 p-5"
                  >
                    <div className="mb-3">
                      <h4 className="font-bold text-slate-800">
                        {indice + 1}. {criterio.nome}
                      </h4>

                      {criterio.descricao && (
                        <p className="mt-1 text-sm text-slate-500">
                          {criterio.descricao}
                        </p>
                      )}

                      <p className="mt-2 text-sm font-semibold text-blue-700">
                        Pontuacao maxima: {criterio.pontuacao_maxima}
                      </p>
                    </div>

                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Nota atribuida
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={criterio.pontuacao_maxima}
                      step="0.01"
                      required
                      value={notas[criterio.id] ?? ""}
                      onChange={(e) =>
                        atualizarNota(criterio.id, e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500"
                      placeholder={`De 0 a ${criterio.pontuacao_maxima}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">
              Observacoes gerais
            </label>
            <textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500"
              placeholder="Registre observacoes sobre o projeto, se necessario..."
            />
          </div>

          <button
            type="submit"
            disabled={salvando || projetos.length === 0 || criterios.length === 0}
            className="w-full rounded-lg bg-blue-700 px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {salvando
              ? "Salvando avaliacao..."
              : avaliacaoEditandoId !== null
                ? "Atualizar avaliacao"
                : "Salvar avaliacao"}
          </button>

          {avaliacaoEditandoId !== null && (
            <button
              type="button"
              onClick={cancelarContinuacao}
              className="w-full rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancelar continuacao
            </button>
          )}
        </form>
      </div>
    </main>
  );
}