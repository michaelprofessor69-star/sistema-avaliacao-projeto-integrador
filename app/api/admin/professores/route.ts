import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !publicKey || !serviceKey) {
      return NextResponse.json(
        { error: "Configuração do Supabase incompleta no servidor. Confira as variáveis do arquivo .env.local." },
        { status: 500 }
      );
    }

    const autorizacao = request.headers.get("authorization");

    if (!autorizacao?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Acesso não autorizado. Faça login novamente." },
        { status: 401 }
      );
    }

    const token = autorizacao.substring(7);

    const supabaseUsuario = createClient(url, publicKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: usuarioData, error: usuarioErro } =
      await supabaseUsuario.auth.getUser(token);

    if (usuarioErro || !usuarioData.user) {
      return NextResponse.json(
        { error: "Sessão inválida. Entre novamente como administrador." },
        { status: 401 }
      );
    }

    const supabaseAdmin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: perfil, error: perfilErro } = await supabaseAdmin
      .from("profiles")
      .select("id, nome, papel, ativo")
      .eq("id", usuarioData.user.id)
      .maybeSingle();

    if (perfilErro) {
      return NextResponse.json(
        { error: "Erro ao consultar o perfil: " + perfilErro.message },
        { status: 500 }
      );
    }

    if (!perfil) {
      return NextResponse.json(
        {
          error: "O usuário autenticado não possui perfil na tabela profiles.",
          emailAutenticado: usuarioData.user.email,
        },
        { status: 403 }
      );
    }

    if (perfil.papel !== "admin" || perfil.ativo !== true) {
      return NextResponse.json(
        {
          error: "O perfil encontrado não possui permissão de administrador ativo.",
          emailAutenticado: usuarioData.user.email,
          papelEncontrado: perfil.papel,
          administradorAtivo: perfil.ativo,
        },
        { status: 403 }
      );
    }

    const corpo = await request.json();

    const nome = String(corpo.nome || "").trim();
    const email = String(corpo.email || "").trim().toLowerCase();
    const senha = String(corpo.senha || "");

    if (!nome || !email || !email.includes("@") || senha.length < 6) {
      return NextResponse.json(
        { error: "Informe nome, e-mail válido e senha com pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    const { data: novoUsuario, error: criacaoErro } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password: senha,
        email_confirm: true,
        user_metadata: { nome },
      });

    if (criacaoErro || !novoUsuario.user) {
      return NextResponse.json(
        { error: criacaoErro?.message || "Não foi possível criar a conta." },
        { status: 400 }
      );
    }

    const { error: insercaoErro } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: novoUsuario.user.id,
        nome,
        papel: "professor",
        ativo: true,
      });

    if (insercaoErro) {
      await supabaseAdmin.auth.admin.deleteUser(novoUsuario.user.id);

      return NextResponse.json(
        {
          error: "A conta foi criada, mas não foi possível cadastrar o perfil: " + insercaoErro.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Professor cadastrado com sucesso." },
      { status: 201 }
    );

  } catch (erro) {
    console.error("Erro na API de cadastro de professores:", erro);

    return NextResponse.json(
      { error: "Erro interno ao cadastrar professor." },
      { status: 500 }
    );
  }
}