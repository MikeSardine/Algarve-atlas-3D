// Configuração pública. Aqui só entram valores que podem ser vistos por qualquer visitante, nunca chaves privadas.
export const CONFIG = {
  servidor: 'https://wmlifwdclwpnimqslkow.supabase.co',      // endereço do projeto Supabase, por exemplo https://xxxx.supabase.co. Vazio: tudo fica neste browser.
  chavePublica: 'sb_publishable_FeuWn3PtlLUQnrkRa5sa0Q_SBGw0R4y',  // chave "anon"/"publishable" do Supabase, protegida pelas regras de acesso da base de dados.
  analiseIA: false,  // true só com a função analisar-fotos instalada e com chave no servidor.
  maxFicheiroMB: 50, // limite por ficheiro do plano grátis do Supabase.
  exportar: false,   // true só na versão entregue às imobiliárias, que inclui js/exportar.js.
  maxFotos: 80,
};
