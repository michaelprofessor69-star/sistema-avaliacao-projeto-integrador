
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/utils/supabase/server";

async function AdminConteudo() {
  const supabase = await createClient();

  // 1. Verifica a sessão
  const {
    data: { user },
    error: erroUsuario,
  } = await supabase.auth.getUser();

  if (erroUsuario || !user) {
    redirect("/login-admin");
  }

  // 2. Verifica o perfil administrativo
  const { data: perfil, error: erroPerfil } = await supabase
    .from("profiles")
    .select("nome, papel, ativo")
    .eq("id", user.id)
    .single();

  if (
    erroPerfil ||
    !perfil ||
    perfil.papel !== "admin" ||
    !perfil.ativo
  ) {
    redirect("/login-admin");
  }

  // 3. Consulta os dados do sistema
  const [
    resultadoProfessores,
    resultadoProjetos,
    resultadoAvaliacoes,
    resultadoCriterios,
    resultadoNotas,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("papel", "professor"),

    supabase
      .from("projetos")
      .select("id, nome", { count: "exact" }),

    supabase
      .from("avaliacoes")
      .select(
        "id, projeto_id, professor_id, avaliador_nome, observacoes, realizada_em"
      )
      .order("id", { ascending: false }),

    supabase
      .from("criterios")
      .select("id, nome, pontuacao_maxima, ordem")
      .eq("ativo", true)
      .order("ordem"),

    supabase
      .from("avaliacao_notas")
      .select("avaliacao_id, criterio_id, nota"),
  ]);

  // 4. Verifica erros
  const erros = [
    resultadoProfessores.error,
    resultadoProjetos.error,
    resultadoAvaliacoes.error,
    resultadoCriterios.error,
    resultadoNotas.error,
  ].filter(Boolean);

  const dadosCarregados = erros.length === 0;

  // 5. Organiza os dados
  const totalProfessores = resultadoProfessores.count ?? 0;
  const totalProjetos = resultadoProjetos.count ?? 0;

  const projetos = resultadoProjetos.data ?? [];
  const avaliacoes = resultadoAvaliacoes.data ?? [];
  const criterios = resultadoCriterios.data ?? [];
  const notas = resultadoNotas.data ?? [];

  const projetosPorId = new Map(
    projetos.map((projeto) => [projeto.id, projeto.nome])
  );

  const notasPorAvaliacao = new Map<
    number,
    Array<{ criterio_id: number; nota: number }>
  >();

  for (const nota of notas) {
    if (!notasPorAvaliacao.has(nota.avaliacao_id)) {
      notasPorAvaliacao.set(nota.avaliacao_id, []);
    }

    notasPorAvaliacao.get(nota.avaliacao_id)!.push({
      criterio_id: nota.criterio_id,
      nota: Number(nota.nota),
    });
  }

  // 6. Calcula avaliações concluídas e pendentes
  let avaliacoesConcluidas = 0;
  let avaliacoesPendentes = 0;

  for (const avaliacao of avaliacoes) {
    const notasAvaliacao =
      notasPorAvaliacao.get(avaliacao.id) ?? [];

    if (
      criterios.length > 0 &&
      criterios.every((criterio) =>
        notasAvaliacao.some(
          (nota) => nota.criterio_id === criterio.id
        )
      )
    ) {
      avaliacoesConcluidas++;
    } else {
      avaliacoesPendentes++;
    }
  }

  // 7. Exibe o painel
  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold">
            Painel Administrativo
          </h1>

          <p className="mt-2">
            Bem-vindo, {perfil.nome}
          </p>
        </div>
      </header>

      <section className="max-w-7xl mx-auto p-6">

        {/* VISÃO GERAL */}
        <h2 className="text-2xl font-bold text-slate-800">
          Visão Geral
        </h2>

        {!dadosCarregados && (
          <div className="mt-6 rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
            <strong>
              Não foi possível carregar todos os indicadores.
            </strong>

            <p className="mt-2 text-sm">
              {erros
                .map((erro) => erro?.message)
                .filter(Boolean)
                .join(" | ")}
            </p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">

          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-slate-500 text-sm">
              Professores
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {dadosCarregados ? totalProfessores : "—"}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-slate-500 text-sm">
              Projetos
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {dadosCarregados ? totalProjetos : "—"}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-slate-500 text-sm">
              Avaliações realizadas
            </p>
            <p className="text-3xl font-bold text-green-600 mt-2">
              {dadosCarregados ? avaliacoesConcluidas : "—"}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-slate-500 text-sm">
              Avaliações pendentes
            </p>
            <p className="text-3xl font-bold text-orange-500 mt-2">
              {dadosCarregados ? avaliacoesPendentes : "—"}
            </p>
          </div>
        </div>

        {/* GERENCIAMENTO */}
        {/* GERENCIAMENTO */}
<h2 className="text-2xl font-bold text-slate-800 mt-10">
  Gerenciamento do Sistema
</h2>

<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">

  <a href="/admin/professores" className="bg-white rounded-xl shadow p-6 hover:shadow-lg hover:-translate-y-1 transition">
    <div className="text-3xl mb-3">👨‍🏫</div>
    <h3 className="font-bold text-slate-800">Professores</h3>
    <p className="text-slate-600 mt-2 text-sm">
      Consultar, ativar e gerenciar professores.
    </p>
    <span className="inline-block mt-4 text-blue-700 font-semibold text-sm">
      Acessar módulo →
    </span>
  </a>

  <a href="/admin/cursos-turmas" className="bg-white rounded-xl shadow p-6 hover:shadow-lg hover:-translate-y-1 transition">
    <div className="text-3xl mb-3">🎓</div>
    <h3 className="font-bold text-slate-800">Cursos e Turmas</h3>
    <p className="text-slate-600 mt-2 text-sm">
      Cadastrar cursos e organizar turmas.
    </p>
    <span className="inline-block mt-4 text-blue-700 font-semibold text-sm">
      Acessar módulo →
    </span>
  </a>

  <a href="/admin/projetos" className="bg-white rounded-xl shadow p-6 hover:shadow-lg hover:-translate-y-1 transition">
    <div className="text-3xl mb-3">📁</div>
    <h3 className="font-bold text-slate-800">Projetos</h3>
    <p className="text-slate-600 mt-2 text-sm">
      Cadastrar, editar e gerenciar projetos.
    </p>
    <span className="inline-block mt-4 text-blue-700 font-semibold text-sm">
      Acessar módulo →
    </span>
  </a>

  <a href="/admin/criterios" className="bg-white rounded-xl shadow p-6 hover:shadow-lg hover:-translate-y-1 transition">
    <div className="text-3xl mb-3">📋</div>
    <h3 className="font-bold text-slate-800">Critérios de Avaliação</h3>
    <p className="text-slate-600 mt-2 text-sm">
      Configurar critérios e pontuações.
    </p>
    <span className="inline-block mt-4 text-blue-700 font-semibold text-sm">
      Acessar módulo →
    </span>
  </a>

  <a href="/admin/relatorios" className="bg-white rounded-xl shadow p-6 hover:shadow-lg hover:-translate-y-1 transition">
    <div className="text-3xl mb-3">📊</div>
    <h3 className="font-bold text-slate-800">Relatórios</h3>
    <p className="text-slate-600 mt-2 text-sm">
      Consultar resultados e pontuações.
    </p>
    <span className="inline-block mt-4 text-blue-700 font-semibold text-sm">
      Acessar módulo →
    </span>
  </a>

</div>

        {/* AVALIAÇÕES DOS PROFESSORES */}
        <div className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">
                Avaliações dos Projetos
              </h2>

              <p className="text-slate-500 mt-1">
                Acompanhamento dos registros realizados pelos professores.
              </p>
            </div>

            <span className="bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium">
              {dadosCarregados ? avaliacoes.length : "—"} registros
            </span>
          </div>

          {!dadosCarregados ? (
            <div className="bg-white rounded-xl shadow p-6 text-red-600">
              Não foi possível carregar as avaliações. Verifique as
              permissões de acesso e as consultas ao Supabase.
            </div>
          ) : avaliacoes.length === 0 ? (
            <div className="bg-white rounded-xl shadow p-8 text-center">
              <p className="text-slate-600">
                Nenhuma avaliação foi registrada até o momento.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {avaliacoes.map((avaliacao) => {
                const notasAvaliacao =
                  notasPorAvaliacao.get(avaliacao.id) ?? [];

                const pontuacaoTotal = notasAvaliacao.reduce(
                  (total, nota) => total + nota.nota,
                  0
                );

                const quantidadePreenchida = criterios.filter(
                  (criterio) =>
                    notasAvaliacao.some(
                      (nota) => nota.criterio_id === criterio.id
                    )
                ).length;

                const concluida =
                  criterios.length > 0 &&
                  quantidadePreenchida === criterios.length;

                const nomeProjeto =
                  projetosPorId.get(avaliacao.projeto_id) ??
                  `Projeto ${avaliacao.projeto_id}`;

                return (
                  <details
                    key={avaliacao.id}
                    className="bg-white rounded-xl shadow group"
                  >
                    <summary className="list-none cursor-pointer p-5">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

                        <div className="flex-1">
                          <h3 className="font-bold text-lg text-slate-800">
                            {nomeProjeto}
                          </h3>

                          <p className="text-sm text-slate-500 mt-1">
                            Avaliador: {avaliacao.avaliador_nome || "Não informado"}
                          </p>

                          <p className="text-sm text-slate-500">
                            Registro: #{avaliacao.id}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <div>
                            <p className="text-xs text-slate-500">
                              Pontuação
                            </p>

                            <p className="text-xl font-bold text-slate-800">
                              {pontuacaoTotal.toFixed(2)} pontos
                            </p>
                          </div>

                          <span
                            className={`px-3 py-2 rounded-full text-sm font-semibold ${
                              concluida
                                ? "bg-green-100 text-green-700"
                                : "bg-orange-100 text-orange-700"
                            }`}
                          >
                            {concluida ? "Concluída" : "Pendente"}
                          </span>

                          <span className="text-blue-600 text-sm font-medium">
                            Ver detalhes ↓
                          </span>
                        </div>
                      </div>
                    </summary>

                    <div className="border-t border-slate-200 p-5">
                      <h4 className="font-bold text-slate-800 mb-4">
                        Notas por critério
                      </h4>

                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-100 text-slate-600">
                            <tr>
                              <th className="p-3">Critério</th>
                              <th className="p-3">Nota obtida</th>
                              <th className="p-3">Pontuação máxima</th>
                            </tr>
                          </thead>

                          <tbody>
                            {criterios.map((criterio) => {
                              const nota = notasAvaliacao.find(
                                (item) =>
                                  item.criterio_id === criterio.id
                              );

                              return (
                                <tr
                                  key={criterio.id}
                                  className="border-b border-slate-100"
                                >
                                  <td className="p-3 font-medium text-slate-700">
                                    {criterio.nome}
                                  </td>

                                  <td className="p-3">
                                    {nota
                                      ? nota.nota.toFixed(2)
                                      : "Não preenchida"}
                                  </td>

                                  <td className="p-3">
                                    {Number(
                                      criterio.pontuacao_maxima
                                    ).toFixed(2)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-5 bg-slate-50 rounded-lg p-4">
                        <p className="font-bold text-slate-800">
                          Pontuação total: {pontuacaoTotal.toFixed(2)}
                        </p>

                        <p className="text-sm text-slate-500 mt-1">
                          Critérios preenchidos: {quantidadePreenchida} de {criterios.length}
                        </p>
                      </div>

                      <div className="mt-5">
                        <h4 className="font-bold text-slate-800 mb-2">
                          Observações do professor
                        </h4>

                        <p className="text-slate-600 bg-slate-50 rounded-lg p-4 whitespace-pre-wrap">
                          {avaliacao.observacoes ||
                            "Nenhuma observação registrada."}
                        </p>
                      </div>

                      {avaliacao.realizada_em && (
                        <p className="text-xs text-slate-400 mt-4">
                          Data do registro:{" "}
                          {new Date(
                            avaliacao.realizada_em
                          ).toLocaleString("pt-BR")}
                        </p>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          )}
        </div>

        <a
          href="/"
          className="inline-block mt-10 text-blue-600 hover:underline"
        >
          Voltar ao início
        </a>
      </section>
    </main>
  );
}
export default function AdminPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-slate-600">Carregando painel administrativo...</p>
      </main>
    }>
      <AdminConteudo />
    </Suspense>
  );
}