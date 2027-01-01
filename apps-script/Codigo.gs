// Recebe as inscrições do site e grava na planilha.
// Cole este arquivo em Extensões > Apps Script, dentro da planilha. Veja o README.

const VALOR = 300; // igual ao "valor" do config.js
const ABA = "Inscrições";
const PASTA = "Comprovantes do acampamento";
const INICIO = "2027-02-06";
const MAX_PESSOAS = 15;
const LIMITE = 5 * 1024 * 1024;
const TIPOS = {
  "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png",
  "image/webp": "webp", "image/heic": "heic", "image/heif": "heif"
};
const COLUNAS = [
  "Recebida em", "Código", "Nome", "Nascimento", "Idade no acampamento", "Saúde e alimentação",
  "Contato", "WhatsApp", "Emergência", "Telefone de emergência",
  "Responsável legal", "Telefone do responsável", "Menor autorizado",
  "Valor", "Pagamento", "Comprovante"
];
const SITUACOES = ["Falta pagar", "Conferir comprovante", "Pago", "Cancelado"];

// Execute esta função uma vez, antes de publicar.
function configurar() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  const aba = planilha.getSheetByName(ABA) || planilha.insertSheet(ABA);
  const linhas = aba.getMaxRows();
  aba.getRange(1, 1, linhas, COLUNAS.length).setNumberFormat("@");
  aba.getRange(2, 1, linhas - 1, 1).setNumberFormat("dd/mm/yyyy hh:mm");
  aba.getRange(2, 5, linhas - 1, 1).setNumberFormat("0");
  aba.getRange(2, 14, linhas - 1, 1).setNumberFormat("0.00");
  aba.getRange(1, 1, 1, COLUNAS.length).setValues([COLUNAS]).setFontWeight("bold");
  aba.setFrozenRows(1);
  const regra = SpreadsheetApp.newDataValidation().requireValueInList(SITUACOES, true).build();
  aba.getRange(2, 15, linhas - 1, 1).setDataValidation(regra);
  pastaComprovantes_();
}

function doGet() {
  return responder_({ ok: true });
}

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (erro) {
    return responder_({ ok: false, erro: "Os dados não chegaram completos. Tente de novo." });
  }
  if (d && d.site) return responder_({ ok: true }); // campo invisível preenchido: robô

  const erro = validar_(d);
  if (erro) return responder_({ ok: false, erro: erro });

  const trava = LockService.getScriptLock();
  if (!trava.tryLock(25000)) {
    return responder_({ ok: false, erro: "Muitas inscrições ao mesmo tempo. Tente de novo em um minuto." });
  }
  try {
    const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA);
    if (!aba) throw new Error("Execute a função configurar.");

    // O mesmo código enviado de novo não gera outra inscrição.
    const repetida = aba.getRange(1, 2, aba.getMaxRows(), 1)
      .createTextFinder(d.codigo).matchEntireCell(true).findNext();
    if (repetida) return responder_({ ok: true });

    const link = d.comprovante ? guardar_(d) : "";
    const agora = new Date();
    const r = d.responsavel || {};
    const linhas = d.participantes.map(function (p) {
      const menor = idade_(p.nascimento) < 18;
      return [
        agora, d.codigo, texto_(p.nome), p.nascimento.split("-").reverse().join("/"),
        idade_(p.nascimento), texto_(p.saude),
        texto_(d.contato.nome), d.contato.telefone,
        texto_(d.emergencia.nome), d.emergencia.telefone,
        menor ? texto_(r.nome) : "", menor ? r.telefone : "", menor ? "Sim" : "",
        VALOR, link ? "Conferir comprovante" : "Falta pagar", link
      ];
    });
    aba.getRange(aba.getLastRow() + 1, 1, linhas.length, COLUNAS.length).setValues(linhas);
    SpreadsheetApp.flush();
    return responder_({ ok: true });
  } catch (falha) {
    console.error(falha);
    return responder_({ ok: false, erro: "A inscrição não foi gravada. Tente de novo ou fale com a organização." });
  } finally {
    trava.releaseLock();
  }
}

function validar_(d) {
  const nome = function (v) { return typeof v === "string" && v.trim().length > 1 && v.length <= 120; };
  const fone = function (v) { return typeof v === "string" && /^\d{10,11}$/.test(v); };
  const contato = function (c) { return c && nome(c.nome) && fone(c.telefone); };

  if (!d || !/^AC[A-Z0-9]{6}$/.test(d.codigo)) return "Recarregue a página e tente de novo.";
  if (!Array.isArray(d.participantes) || !d.participantes.length || d.participantes.length > MAX_PESSOAS) {
    return "Confira a lista de participantes.";
  }
  const certos = d.participantes.every(function (p) {
    return p && nome(p.nome) && data_(p.nascimento) &&
      (!p.saude || (typeof p.saude === "string" && p.saude.length <= 400));
  });
  if (!certos) return "Confira o nome e o nascimento de cada participante.";
  if (!contato(d.contato)) return "Confira o nome e o WhatsApp do contato.";
  if (!contato(d.emergencia)) return "Confira o contato de emergência.";
  const temMenor = d.participantes.some(function (p) { return idade_(p.nascimento) < 18; });
  if (temMenor && (!contato(d.responsavel) || d.autorizacaoMenor !== true)) {
    return "Informe o responsável legal e marque a autorização.";
  }
  if (d.consentimento !== true) return "Autorize o uso dos dados para continuar.";
  if (d.comprovante) {
    const c = d.comprovante;
    if (!Object.prototype.hasOwnProperty.call(TIPOS, c.tipo) || typeof c.dados !== "string" || !c.dados) {
      return "O comprovante precisa ser uma foto ou um PDF.";
    }
    if (c.dados.length > LIMITE * 1.4) return "O comprovante passa de 5 MB.";
  }
  return "";
}

function data_(v) {
  if (typeof v !== "string" || !/^\d{4}-\d\d-\d\d$/.test(v)) return false;
  const d = new Date(v + "T12:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === v && v >= "1905-01-01" && d <= new Date(Date.now() + 86400000);
}

function idade_(nascimento) {
  const anos = Number(INICIO.slice(0, 4)) - Number(nascimento.slice(0, 4));
  return Math.max(0, nascimento.slice(5) > INICIO.slice(5) ? anos - 1 : anos);
}

// Impede que um texto digitado no site vire fórmula na planilha.
function texto_(v) {
  const t = String(v || "").trim();
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

// A pasta fica privada no Drive de quem publicou o script.
function pastaComprovantes_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("PASTA_ID");
  if (id) return DriveApp.getFolderById(id);
  const pasta = DriveApp.createFolder(PASTA);
  props.setProperty("PASTA_ID", pasta.getId());
  return pasta;
}

function guardar_(d) {
  const nome = d.codigo + "." + TIPOS[d.comprovante.tipo];
  const blob = Utilities.newBlob(Utilities.base64Decode(d.comprovante.dados), d.comprovante.tipo, nome);
  return pastaComprovantes_().createFile(blob).getUrl();
}

function responder_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
