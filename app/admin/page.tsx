
export default function AdminPage() {
  return (
    <main className="min-h-screen bg-slate-100">

      <header className="bg-slate-900 text-white p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold">
            Painel Administrativo
          </h1>
          <p className="text-slate-300 mt-1">
            Sistema de Avaliação do Projeto Integrador
          </p>
        </div>
      </header>

      <section className="max-w-7xl mx-auto p-6">

        <h2 className="text-2xl font-bold text-slate-800 mb-6">
          Visão Geral
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">

          <div className="bg-white p-6 rounded-xl shadow">
            <p className="text-slate-500">Professores</p>
            <h3 className="text-3xl font-bold text-blue-600 mt-2">0</h3>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <p className="text-slate-500">Projetos</p>
            <h3 className="text-3xl font-bold text-green-600 mt-2">0</h3>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <p className="text-slate-500">Avaliações realizadas</p>
            <h3 className="text-3xl font-bold text-purple-600 mt-2">0</h3>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <p className="text-slate-500">Avaliações pendentes</p>
            <h3 className="text-3xl font-bold text-orange-600 mt-2">0</h3>
          </div>

        </div>

        <h2 className="text-2xl font-bold text-slate-800 mt-12 mb-6">
          Gerenciamento do Sistema
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="text-xl font-bold text-slate-800">
              Professores
            </h3>
            <p className="text-slate-600 mt-2">
              Cadastrar e gerenciar os professores avaliadores.
            </p>
            <button className="mt-5 bg-blue-600 text-white px-5 py-2 rounded-lg">
              Gerenciar professores
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="text-xl font-bold text-slate-800">
              Cursos e Turmas
            </h3>
            <p className="text-slate-600 mt-2">
              Organizar cursos e suas respectivas turmas.
            </p>
            <button className="mt-5 bg-blue-600 text-white px-5 py-2 rounded-lg">
              Gerenciar cursos
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="text-xl font-bold text-slate-800">
              Projetos
            </h3>
            <p className="text-slate-600 mt-2">
              Cadastrar projetos e integrantes dos grupos.
            </p>
            <button className="mt-5 bg-blue-600 text-white px-5 py-2 rounded-lg">
              Gerenciar projetos
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="text-xl font-bold text-slate-800">
              Critérios de Avaliação
            </h3>
            <p className="text-slate-600 mt-2">
              Configurar os critérios utilizados nas avaliações.
            </p>
            <button className="mt-5 bg-blue-600 text-white px-5 py-2 rounded-lg">
              Configurar critérios
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <h3 className="text-xl font-bold text-slate-800">
              Relatórios
            </h3>
            <p className="text-slate-600 mt-2">
              Consultar resultados e acompanhar avaliações.
            </p>
            <button className="mt-5 bg-blue-600 text-white px-5 py-2 rounded-lg">
              Visualizar relatórios
            </button>
          </div>

        </div>

        <div className="mt-10">
          <a href="/" className="text-blue-600 hover:underline">
            Voltar ao início
          </a>
        </div>

      </section>

    </main>
  );
}
