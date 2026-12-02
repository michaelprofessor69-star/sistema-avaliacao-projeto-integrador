
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-100">

      <header className="bg-slate-900 text-white px-8 py-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold">
            Sistema de Avaliação
          </h1>
          <p className="text-slate-300">
            Projeto Integrador
          </p>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 py-16">

        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-slate-800">
            Avaliação de Projetos
          </h2>

          <p className="text-slate-600 mt-4 text-lg">
            Plataforma de avaliação dos trabalhos
            desenvolvidos pelos estudantes.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">

          <div className="bg-white rounded-2xl shadow-md p-8">
            <h3 className="text-2xl font-bold text-slate-800">
              Área do Professor
            </h3>

            <p className="text-slate-600 mt-4">
              Acesse para avaliar os projetos e registrar
              suas avaliações.
            </p>

            <Link
              href="/professor"
              className="block text-center mt-8 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg"
            >
              Acessar como Professor
            </Link>
          </div>

          <div className="bg-white rounded-2xl shadow-md p-8">
            <h3 className="text-2xl font-bold text-slate-800">
              Área Administrativa
            </h3>

            <p className="text-slate-600 mt-4">
              Gerencie professores, cursos, salas,
              trabalhos e avaliações.
            </p>

            <Link
              href="/admin"
              className="block text-center mt-8 w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold py-3 rounded-lg"
            >
              Acessar Administração
            </Link>
          </div>

        </div>

        <div className="mt-12 text-center">
          <h3 className="text-slate-700 font-semibold">
            Cursos participantes
          </h3>

          <div className="flex flex-wrap justify-center gap-4 mt-4">

            <span className="bg-white px-6 py-3 rounded-full shadow-sm text-slate-700">
              Técnico em Informática
            </span>

            <span className="bg-white px-6 py-3 rounded-full shadow-sm text-slate-700">
              Técnico em Administração
            </span>

          </div>
        </div>

      </section>

      <footer className="text-center text-slate-500 py-6">
        Sistema de Avaliação do Projeto Integrador
      </footer>

    </main>
  );
}
