// Monta o código "Pix copia e cola" estático (padrão BR Code do Banco Central).
(function (raiz) {
  function campo(id, valor) {
    return id + String(valor.length).padStart(2, "0") + valor;
  }
  function limpar(texto, max) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9 ]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
  }
  function crc16(texto) {
    let crc = 0xffff;
    for (const letra of texto) {
      crc ^= letra.charCodeAt(0) << 8;
      for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }
  function gerarPix({ chave, nome, cidade, valor, codigo }) {
    const semCrc =
      campo("00", "01") +
      campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave.trim())) +
      campo("52", "0000") + campo("53", "986") +
      campo("54", valor.toFixed(2)) + campo("58", "BR") +
      campo("59", limpar(nome, 25)) + campo("60", limpar(cidade, 15)) +
      campo("62", campo("05", codigo || "***")) + "6304";
    return semCrc + crc16(semCrc);
  }
  raiz.gerarPix = gerarPix;
  raiz.crc16 = crc16;
})(typeof window === "undefined" ? globalThis : window);
