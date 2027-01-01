(function () {
  const C = window.CONFIG;
  const INICIO = "2027-02-06"; // a idade é calculada no primeiro dia
  const LIMITE = 5 * 1024 * 1024;
  const MAX_PESSOAS = 15;
  const RASCUNHO = "acampamento-rascunho";
  const $ = (id) => document.getElementById(id);
  const form = $("form");
  const lista = $("participantes");
  const reais = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(",00", "");
  const temPix = Boolean(C.pixChave && C.pixNome && C.pixCidade);
  const pronto = Boolean(temPix && C.enderecoPlanilha);
  let codigo = novoCodigo();
  let enviando = false;
  let serie = 0;

  function novoCodigo() {
    const letras = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    return "AC" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letras[n % letras.length]).join("");
  }

  // ---------- Textos que vêm do config.js ----------
  document.querySelectorAll("[data-valor]").forEach((e) => (e.textContent = reais(C.valor)));
  if (C.tema) { $("tema").textContent = C.tema; $("tema").hidden = false; }
  if (C.whatsapp) {
    $("duvidas").hidden = false;
    $("duvidas").firstChild.href = "https://wa.me/" + C.whatsapp;
  }
  if (!C.inscricoesAbertas) avisar("As inscrições estão encerradas.");
  else if (!pronto) avisar("Site em preparação. As inscrições ainda não estão abertas.");
  function avisar(texto) {
    $("aviso").textContent = texto;
    $("aviso").hidden = false;
    $("enviar").disabled = true;
    $("enviar").textContent = C.inscricoesAbertas ? "Inscrições ainda não abertas" : "Inscrições encerradas";
  }

  // ---------- Participantes ----------
  function adicionar(dados = {}) {
    const bloco = $("modelo").content.firstElementChild.cloneNode(true);
    const n = ++serie;
    bloco.querySelectorAll("[data-c]").forEach((campo) => {
      campo.id = "p" + n + "-" + campo.dataset.c;
      campo.previousElementSibling.htmlFor = campo.id;
      campo.value = dados[campo.dataset.c] || "";
    });
    bloco.querySelector(".remover").onclick = () => {
      bloco.remove();
      atualizar();
      $("adicionar").focus();
    };
    lista.append(bloco);
    return bloco;
  }
  function pessoas() {
    return [...lista.children].map((b) => Object.fromEntries(
      [...b.querySelectorAll("[data-c]")].map((c) => [c.dataset.c, c.value.trim()])));
  }
  function menor(nascimento) {
    if (!/^\d{4}-\d\d-\d\d$/.test(nascimento)) return false;
    return Number(nascimento.slice(0, 4)) + 18 + nascimento.slice(4) > INICIO;
  }

  function atualizar() {
    const blocos = [...lista.children];
    blocos.forEach((b, i) => {
      b.querySelector("h3").textContent = "Pessoa " + (i + 1);
      b.setAttribute("aria-label", "Pessoa " + (i + 1));
      const remover = b.querySelector(".remover");
      remover.hidden = blocos.length === 1;
      remover.setAttribute("aria-label", "Remover pessoa " + (i + 1));
    });
    $("adicionar").hidden = blocos.length >= MAX_PESSOAS;
    $("menores").hidden = !pessoas().some((p) => menor(p.nascimento));
    $("campo-arquivo").hidden = $("depois").checked;

    const n = blocos.length;
    const total = n * C.valor;
    $("conta").textContent = n === 1 ? "1 pessoa. Total:" : n + " pessoas x " + reais(C.valor) + ". Total:";
    $("total").textContent = reais(total);
    $("pix").hidden = !temPix;
    $("sem-pix").hidden = temPix;
    if (temPix) {
      const texto = gerarPix({ chave: C.pixChave, nome: C.pixNome, cidade: C.pixCidade, valor: total, codigo });
      if ($("copia").value !== texto) {
        $("copia").value = texto;
        $("recebedor").textContent = "Quem recebe: " + C.pixNome;
        const qr = qrcode(0, "M");
        qr.addData(texto);
        qr.make();
        $("qr").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
      }
    }
  }

  // ---------- Rascunho: o celular pode recarregar a página enquanto a pessoa paga no banco ----------
  const SIMPLES = ["contatoNome", "contatoTel", "emergNome", "emergTel", "respNome", "respTel"];
  function salvar() {
    try {
      const campos = Object.fromEntries(SIMPLES.map((id) => [id, $(id).value]));
      sessionStorage.setItem(RASCUNHO, JSON.stringify({ codigo, campos, pessoas: pessoas() }));
    } catch (e) { /* sem armazenamento, segue sem rascunho */ }
  }
  function restaurar() {
    try {
      const r = JSON.parse(sessionStorage.getItem(RASCUNHO));
      if (!r || !r.pessoas.length) return false;
      codigo = r.codigo;
      r.pessoas.forEach((p) => adicionar(p));
      SIMPLES.forEach((id) => ($(id).value = r.campos[id] || ""));
      return true;
    } catch (e) { return false; }
  }

  // ---------- Validação ----------
  function problema(c) {
    if (c.type === "checkbox") return c.checked ? "" : "Marque esta opção para continuar.";
    if (c.type === "file") {
      const f = c.files[0];
      if (!f) return "Anexe o comprovante ou marque que vai enviar depois.";
      if (!/^image\//.test(f.type) && f.type !== "application/pdf") return "Use uma foto ou um PDF.";
      if (f.type === "application/pdf" && f.size > LIMITE) return "O PDF passa de 5 MB. Anexe uma captura de tela.";
      return "";
    }
    const v = c.value.trim();
    if (!v) return c.type === "date" ? "Informe a data de nascimento." : "Preencha este campo.";
    if (c.dataset.tel !== undefined && !/^\d{10,11}$/.test(telefone(v))) return "Informe o DDD e o número.";
    if (c.type === "date" && (v < "1905-01-01" || v > hoje())) return "Confira a data de nascimento.";
    if (c.dataset.c === "nome" && !/\S+\s+\S+/.test(v)) return "Informe nome e sobrenome.";
    return "";
  }
  function telefone(v) {
    const d = v.replace(/\D/g, "");
    return d.length > 11 && d.startsWith("55") ? d.slice(2) : d;
  }
  function hoje() {
    const d = new Date();
    return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  function mostrar(c, texto) {
    const caixa = c.closest(".campo");
    let p = caixa.querySelector(".erro");
    if (!texto) {
      if (p) p.remove();
      c.removeAttribute("aria-invalid");
      if (c.id === "comprovante") c.setAttribute("aria-describedby", "ajuda-arquivo");
      else c.removeAttribute("aria-describedby");
      return;
    }
    if (!p) {
      p = document.createElement("p");
      p.className = "erro";
      p.id = c.id + "-erro";
      caixa.append(p);
    }
    p.textContent = texto;
    c.setAttribute("aria-invalid", "true");
    c.setAttribute("aria-describedby", p.id);
  }
  function validar() {
    let primeiro = null;
    form.querySelectorAll("[required]").forEach((c) => {
      const texto = c.closest("[hidden]") ? "" : problema(c);
      mostrar(c, texto);
      if (texto && !primeiro) primeiro = c;
    });
    if (primeiro) primeiro.focus();
    return !primeiro;
  }

  // ---------- Comprovante ----------
  function base64(blob) {
    return new Promise((ok, falha) => {
      const r = new FileReader();
      r.onload = () => ok(r.result.split(",")[1]);
      r.onerror = () => falha(new Error("Não foi possível ler o comprovante. Escolha o arquivo de novo."));
      r.readAsDataURL(blob);
    });
  }
  async function preparar(arquivo) {
    let blob = arquivo;
    if (arquivo.type !== "application/pdf") {
      try { // reduz fotos grandes para o envio ser rápido no 4G
        const img = await createImageBitmap(arquivo);
        const escala = Math.min(1, 1800 / Math.max(img.width, img.height));
        const tela = document.createElement("canvas");
        tela.width = Math.round(img.width * escala);
        tela.height = Math.round(img.height * escala);
        const ctx = tela.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, tela.width, tela.height);
        ctx.drawImage(img, 0, 0, tela.width, tela.height);
        blob = (await new Promise((ok) => tela.toBlob(ok, "image/jpeg", 0.85))) || arquivo;
      } catch (e) { /* formato que o navegador não abre: envia o original */ }
    }
    if (blob.size > LIMITE) throw new Error("A imagem passa de 5 MB. Anexe uma captura de tela.");
    return { tipo: blob.type, dados: await base64(blob) };
  }

  // ---------- Envio ----------
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (enviando || !pronto || !C.inscricoesAbertas) return;
    $("erro").textContent = "";
    if (!validar()) {
      $("erro").textContent = "Confira os campos marcados em vermelho.";
      return;
    }
    enviando = true;
    $("enviar").disabled = true;
    $("enviar").textContent = "Enviando inscrição…";
    try {
      const depois = $("depois").checked;
      const temMenor = !$("menores").hidden;
      const corpo = {
        codigo,
        participantes: pessoas(),
        contato: { nome: $("contatoNome").value.trim(), telefone: telefone($("contatoTel").value) },
        emergencia: { nome: $("emergNome").value.trim(), telefone: telefone($("emergTel").value) },
        responsavel: temMenor ? { nome: $("respNome").value.trim(), telefone: telefone($("respTel").value) } : null,
        autorizacaoMenor: temMenor && $("autorizo").checked,
        consentimento: $("lgpd").checked,
        comprovante: depois ? null : await preparar($("comprovante").files[0]),
        site: form.elements.site.value
      };
      let resposta;
      try {
        // Sem cabeçalho de JSON: o Apps Script não aceita a checagem prévia (preflight) do navegador.
        const r = await fetch(C.enderecoPlanilha, { method: "POST", body: JSON.stringify(corpo) });
        resposta = await r.json();
      } catch (e) {
        throw new Error("Não recebemos a confirmação do envio. Verifique a internet e toque em Enviar inscrição de novo. Ela não será duplicada, e você não precisa pagar outra vez.");
      }
      if (!resposta.ok) throw new Error(resposta.erro || "A inscrição não foi gravada. Tente de novo.");
      concluir(depois);
    } catch (e) {
      $("erro").textContent = e.message;
    } finally {
      enviando = false;
      $("enviar").disabled = false;
      $("enviar").textContent = "Enviar inscrição";
    }
  });

  function concluir(depois) {
    try { sessionStorage.removeItem(RASCUNHO); } catch (e) { /* nada a limpar */ }
    $("codigo").textContent = codigo;
    $("proximo").textContent = !depois
      ? "A equipe vai conferir o comprovante."
      : C.whatsapp
        ? "Falta o pagamento. Depois do Pix, envie o comprovante para a organização no WhatsApp."
        : "Falta o pagamento. Depois do Pix, entregue o comprovante à organização com este código.";
    $("zap").hidden = !(depois && C.whatsapp);
    $("zap").href = "https://wa.me/" + C.whatsapp + "?text=" +
      encodeURIComponent("Olá! Segue o comprovante da inscrição " + codigo + " no Acampamento de Carnaval.");
    form.hidden = true;
    $("pronto").hidden = false;
    $("pronto").focus();
    $("pronto").scrollIntoView({ block: "center" });
  }

  // ---------- Botões e eventos ----------
  $("adicionar").onclick = () => {
    const b = adicionar();
    atualizar();
    salvar();
    b.querySelector("input").focus();
  };
  $("copiar").onclick = async () => {
    try { await navigator.clipboard.writeText($("copia").value); }
    catch (e) { $("copia").select(); document.execCommand("copy"); }
    $("copiar").textContent = "Código Pix copiado";
    setTimeout(() => ($("copiar").textContent = "Copiar código Pix"), 2500);
  };
  $("nova").onclick = () => {
    form.reset();
    lista.replaceChildren();
    codigo = novoCodigo();
    adicionar();
    atualizar();
    $("pronto").hidden = true;
    form.hidden = false;
    lista.querySelector("input").focus();
  };
  form.addEventListener("input", (ev) => {
    if (ev.target.getAttribute("aria-invalid")) mostrar(ev.target, problema(ev.target));
    atualizar();
    salvar();
  });
  form.addEventListener("click", (ev) => { if (ev.target.matches(".remover")) salvar(); });

  if (!restaurar()) adicionar();
  atualizar();
})();
