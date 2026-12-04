# Peixe Voador RJ

## Executar localmente

Na pasta do projeto, inicia um servidor estático:

```sh
python3 -m http.server 4173
```

Abre `http://localhost:4173`.

## Jogo e conteúdo

O jogo da página `jogo.html` aparece incorporado na secção Jogo do `index.html`.

Depois de entrares como administrador, usa **Gerir conteúdo** na barra superior para:

- criar bandas desenhadas, carregar páginas, acrescentar páginas ou apagar páginas e livros;
- criar peixes animados para a loja, escolhendo cauda, cara, barbatana, padrão, acessório e habilidade, com cor, emoji ou fotografia da cara opcionais.

Na loja do jogo, o administrador pode pré-visualizar qualquer peixe sem o desbloquear. Os restantes jogadores pagam o preço indicado; a moeda, os desbloqueios e o peixe equipado ficam guardados neste navegador.

As imagens são comprimidas e as alterações ficam guardadas no `localStorage` deste navegador. Não são sincronizadas entre dispositivos nem publicadas para outros visitantes. Na abertura, os peixes têm o visual inspirado nas personagens da banda desenhada e nadam de perfil para a direita.

## Acesso de administrador

`auth.js` contém os campos `EMAIL` e `HASH`. O hash esperado é SHA-256 da palavra-passe.

Este login é feito no navegador e serve apenas para desbloquear funcionalidades da interface. **Não é uma proteção segura**: o código e o hash são públicos, e as alterações feitas no navegador não são automaticamente partilhadas com outros visitantes.