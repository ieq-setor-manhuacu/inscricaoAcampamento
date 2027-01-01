# Acampamento de Carnaval 2027

Site de inscrição do acampamento da Igreja do Evangelho Quadrangular, de 6 a 9 de fevereiro de 2027, na APCE, em Alto Jequitibá (MG).

O site fica no GitHub Pages. As inscrições vão para uma planilha do Google e os comprovantes para uma pasta privada do Google Drive. Nenhum dado de inscrito fica neste repositório.

Enquanto faltar a chave Pix ou o endereço da planilha, o site mostra "Site em preparação" e não aceita inscrições.

## 1. Criar a planilha

Use a conta Google da igreja ou da organização.

1. Crie uma planilha em [sheets.new](https://sheets.new).
2. Abra **Extensões > Apps Script**.
3. Apague o que estiver lá, cole todo o conteúdo de `apps-script/Codigo.gs` e salve.
4. Escolha a função `configurar`, clique em **Executar** e autorize o acesso. O Google pode avisar que o app não foi verificado: é o seu próprio script. A aba "Inscrições" aparece na planilha.
5. Clique em **Implantar > Nova implantação** e escolha o tipo **App da Web**.
6. Em "Executar como", escolha **Eu**. Em "Quem pode acessar", escolha **Qualquer pessoa**. O site precisa disso para enviar; a planilha continua privada.
7. Copie o endereço que termina em `/exec`.

## 2. Preencher o `config.js`

No GitHub, abra o `config.js`, clique no lápis e preencha:

| Campo | O que colocar |
| --- | --- |
| `enderecoPlanilha` | o endereço copiado no passo 1 |
| `pixChave`, `pixNome`, `pixCidade` | os dados de quem recebe o Pix |
| `whatsapp` | o número da organização, com 55 e DDD |
| `tema` | o tema, quando for definido |

## 3. Publicar

1. No repositório, abra **Settings > Pages**.
2. Em "Source", escolha **Deploy from a branch**, depois a branch `main` e a pasta `/ (root)`.
3. Salve. O endereço do site aparece nessa mesma página em alguns minutos.

No plano gratuito do GitHub, o repositório precisa ser público para usar o Pages.

## 4. Testar antes de divulgar

1. Leia o QR Code no aplicativo do banco e confira o nome de quem recebe e o valor.
2. Faça uma inscrição de teste com um arquivo qualquer como comprovante.
3. Veja se a linha apareceu na planilha e se o comprovante abre. Depois, apague os dois.

## No dia a dia

- Cada pessoa é uma linha. Uma família inscrita junta tem o mesmo **Código**.
- O código também vai no Pix como identificador. Alguns bancos mostram esse dado no extrato.
- Confira o dinheiro no extrato do banco e só então mude a coluna **Pagamento** para "Pago". O comprovante sozinho não prova o pagamento.
- Para encerrar, mude `inscricoesAbertas` para `false` no `config.js`.
- Para mudar o valor, altere o `config.js` e o `Codigo.gs`. Depois de mexer no `Codigo.gs`, use **Implantar > Gerenciar implantações > Editar > Nova versão** para manter o mesmo endereço.

## Cuidados com os dados

A planilha guarda informações de saúde e de menores de idade. Compartilhe a planilha e a pasta somente com quem organiza o acampamento, e apague os dados quando não forem mais necessários.

A autorização marcada no site não substitui um documento assinado. Combine com a liderança se os menores que forem sem os pais devem levar uma autorização por escrito.

## Créditos

QR Code: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), licença MIT. Fontes Anybody e Atkinson Hyperlegible, licença SIL Open Font.
