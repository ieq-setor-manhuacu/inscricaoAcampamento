// Tudo o que a equipe precisa preencher ou mudar fica neste arquivo.
// Este arquivo é público: não coloque senhas nem dados de inscritos aqui.
window.CONFIG = {
  // Tema do acampamento. Enquanto estiver vazio, ele não aparece no site.
  tema: "",

  // Valor por pessoa, em reais. Se mudar, mude também em apps-script/Codigo.gs.
  valor: 300,

  // Endereço do Google Apps Script (termina em /exec). Veja o passo 1 do README.
  enderecoPlanilha: "",

  // Dados do Pix.
  // Formatos da chave:
  //   CNPJ ou CPF: só números      e-mail: como está
  //   telefone: +5533999999999     aleatória: com os traços
  pixChave: "",
  pixNome: "",   // nome de quem recebe, como aparece no banco
  pixCidade: "", // cidade de quem recebe

  // WhatsApp da organização, só números, com 55 e DDD. Ex.: "5533999999999"
  whatsapp: "",

  // Mude para false quando quiser encerrar as inscrições.
  inscricoesAbertas: true
};
