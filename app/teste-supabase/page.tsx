
import { createClient } from "@/utils/supabase/server";
import { Suspense } from "react";

async function TesteSupabaseConteudo() {
  const supabase = await createClient();

  const { error } = await supabase
    .from("teste_conexao")
    .select("*");

  return (
    <main style={{ padding: "40px", fontFamily: "Arial" }}>
      <h1>Teste de conexão com Supabase</h1>

      {error?.code === "PGRST205" ? (
        <p>Conexão estabelecida! A tabela de teste ainda não existe.</p>
      ) : error ? (
        <p>Erro: {error.message}</p>
      ) : (
        <p>Conexão realizada com sucesso!</p>
      )}
    </main>
  );
}
export default function TesteSupabase() {
  return (
    <Suspense fallback={
      <main style={{ padding: "40px", fontFamily: "Arial" }}>
        <p>Testando conexão com Supabase...</p>
      </main>
    }>
      <TesteSupabaseConteudo />
    </Suspense>
  );
}