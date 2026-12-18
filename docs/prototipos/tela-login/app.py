from pathlib import Path

html = r'''<!DOCTYPE html>
<html lang="pt-BR" data-theme="claro">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#f6f8fb">
  <title>Prisma · Entrar</title>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap" rel="stylesheet">

  <style>
    :root {
      color-scheme: light;
      --font: "Figtree", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      --bg: #f6f8fb;
      --surface: #fff;
      --surface-2: #eef2f8;
      --border: #dde4ee;
      --border-strong: #c3cddd;
      --text: #131c2b;
      --text-2: #4b5a6e;
      --text-3: #78879a;
      --brand: #2563eb;
      --brand-hover: #1d4ed8;
      --brand-press: #1e40af;
      --on-brand: #fff;
      --focus: 0 0 0 3px rgba(37, 99, 235, .22);
      --r-sm: 6px;
      --r-md: 10px;
      --r-lg: 16px;
      --sh-1: 0 1px 2px rgba(15, 23, 42, .06);
      --sh-2: 0 22px 65px rgba(31, 48, 84, .14);

      /* Troque o caminho abaixo pelo caminho real da imagem no seu projeto. */
      --prisma-image: url("./assets/prisma-background.png");
      /* Ajuste este valor para escolher qual região da imagem aparece no recorte. */
      --image-position: 50% 50%;
    }

    :root[data-theme="escuro"] {
      color-scheme: dark;
      --bg: #0b111a;
      --surface: #131b26;
      --surface-2: #1a2432;
      --border: #263241;
      --border-strong: #36465b;
      --text: #e7eef8;
      --text-2: #a2b1c3;
      --text-3: #6e7f94;
      --brand: #6b9bff;
      --brand-hover: #8bb2ff;
      --brand-press: #5a8af0;
      --on-brand: #071224;
      --focus: 0 0 0 3px rgba(107, 155, 255, .28);
      --sh-1: 0 1px 2px rgba(0, 0, 0, .4);
      --sh-2: 0 22px 65px rgba(0, 0, 0, .42);
    }

    * { box-sizing: border-box; }

    body {
      min-height: 100vh;
      margin: 0;
      padding: 36px 22px;
      display: grid;
      place-items: center;
      background:
        radial-gradient(ellipse at 50% 0%, rgba(37, 99, 235, .055), transparent 52%),
        var(--bg);
      color: var(--text);
      font-family: var(--font);
      transition: background .25s, color .25s;
    }

    button, input { font: inherit; }

    .theme-toggle {
      position: fixed;
      z-index: 5;
      top: 20px;
      right: 22px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 12px;
      border: 1px solid var(--border);
      border-radius: 999px;
      color: var(--text-2);
      background: var(--surface);
      box-shadow: var(--sh-1);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .theme-toggle svg { width: 15px; height: 15px; }

    .login-card {
      width: min(1080px, 100%);
      min-height: 620px;
      display: grid;
      grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr);
      gap: 12px;
      padding: 12px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, .8);
      border-radius: 25px;
      background: var(--surface);
      box-shadow: var(--sh-2);
    }

    /* Formulário à esquerda */
    .form-panel {
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: clamp(34px, 5.4vw, 76px);
    }

    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 11px;
      margin-bottom: clamp(48px, 7vh, 76px);
    }

    .brand-mark {
      width: 34px;
      height: 34px;
      flex: none;
      color: var(--brand);
    }

    .brand-name {
      font-size: 22px;
      line-height: 1;
      font-weight: 800;
      letter-spacing: -.8px;
    }

    .eyebrow {
      margin: 0 0 10px;
      color: var(--brand);
      font-size: 12px;
      font-weight: 800;
      letter-spacing: .13em;
      text-transform: uppercase;
    }

    h1 {
      margin: 0;
      font-size: clamp(30px, 3vw, 39px);
      line-height: 1.12;
      letter-spacing: -1.5px;
    }

    .intro {
      max-width: 350px;
      margin: 13px 0 35px;
      color: var(--text-2);
      font-size: 14px;
      line-height: 1.65;
    }

    .field { display: block; margin-bottom: 20px; }

    .field-label {
      display: block;
      margin-bottom: 8px;
      color: var(--text);
      font-size: 13px;
      font-weight: 700;
    }

    .input-wrap { position: relative; }

    .field input {
      width: 100%;
      height: 49px;
      padding: 0 15px;
      border: 1px solid var(--border-strong);
      border-radius: var(--r-md);
      outline: none;
      background: var(--surface);
      color: var(--text);
      font-size: 14px;
      transition: border-color .2s, box-shadow .2s;
    }

    .field input::placeholder { color: var(--text-3); }

    .field input:focus {
      border-color: var(--brand);
      box-shadow: var(--focus);
    }

    .password-input { padding-right: 48px !important; }

    .password-toggle {
      position: absolute;
      top: 50%;
      right: 9px;
      width: 32px;
      height: 32px;
      display: grid;
      place-items: center;
      transform: translateY(-50%);
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: var(--text-3);
      cursor: pointer;
    }

    .password-toggle:hover {
      background: var(--surface-2);
      color: var(--text);
    }

    .password-toggle svg { width: 18px; height: 18px; }

    .submit {
      width: 100%;
      height: 49px;
      margin-top: 7px;
      border: 0;
      border-radius: var(--r-md);
      background: var(--brand);
      color: var(--on-brand);
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 7px 17px color-mix(in srgb, var(--brand) 28%, transparent);
      transition: transform .18s, background .18s, box-shadow .18s;
    }

    .submit:hover { background: var(--brand-hover); transform: translateY(-1px); }
    .submit:active { background: var(--brand-press); transform: translateY(0); }

    .form-note {
      min-height: 18px;
      margin: 15px 0 0;
      color: var(--text-3);
      text-align: center;
      font-size: 12px;
      line-height: 1.5;
    }

    /* Imagem à direita: o navegador recorta a imagem grande sem redimensioná-la no arquivo. */
    .visual-panel {
      position: relative;
      min-height: 596px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      isolation: isolate;
      padding: 32px;
      border-radius: 17px;
      color: #fff;
      background: #1829a8 var(--prisma-image) var(--image-position) / cover no-repeat;
    }

    .visual-panel::before {
      content: "";
      position: absolute;
      z-index: -1;
      inset: 0;
      background:
        linear-gradient(180deg, rgba(8, 15, 55, .10) 0%, rgba(8, 15, 55, .02) 42%, rgba(8, 15, 55, .62) 100%),
        linear-gradient(135deg, rgba(25, 55, 170, .12), transparent 55%);
      pointer-events: none;
    }

    .visual-logo {
      width: 47px;
      height: 47px;
      color: #fff;
      filter: drop-shadow(0 2px 10px rgba(12, 20, 80, .22));
    }

    .visual-caption {
      max-width: 390px;
      text-shadow: 0 2px 16px rgba(10, 16, 55, .22);
    }

    .visual-caption .small {
      margin: 0 0 11px;
      font-size: 13px;
      font-weight: 500;
      opacity: .92;
    }

    .visual-caption h2 {
      margin: 0;
      font-size: clamp(25px, 3vw, 35px);
      line-height: 1.12;
      letter-spacing: -.8px;
      font-weight: 800;
    }

    .visual-caption p {
      max-width: 330px;
      margin: 13px 0 0;
      font-size: 13px;
      line-height: 1.6;
      opacity: .9;
    }

    .theme-toggle:focus-visible,
    .password-toggle:focus-visible,
    .submit:focus-visible {
      outline: none;
      box-shadow: var(--focus);
    }

    @media (max-width: 760px) {
      body { padding: 68px 14px 18px; align-items: start; }

      .login-card {
        max-width: 480px;
        min-height: auto;
        grid-template-columns: 1fr;
        padding: 9px;
        border-radius: 20px;
      }

      .form-panel { padding: 30px clamp(20px, 7vw, 42px) 38px; }
      .brand-lockup { margin-bottom: 38px; }

      .visual-panel {
        order: -1;
        min-height: 230px;
        padding: 22px;
        background-position: var(--image-position);
      }

      .visual-logo { width: 36px; height: 36px; }
      .visual-caption h2 { max-width: 300px; font-size: 25px; }
      .visual-caption p { display: none; }
      .theme-toggle { top: 10px; right: 10px; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { transition-duration: .01ms !important; }
    }
  </style>
</head>

<body>
  <button class="theme-toggle" id="themeToggle" type="button" aria-label="Alternar tema">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4"></circle>
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path>
    </svg>
    <span>Alternar tema</span>
  </button>

  <main class="login-card">
    <section class="form-panel" aria-labelledby="login-title">
      <div class="brand-lockup">
        <!-- Símbolo Prisma em SVG vetorial. -->
        <svg class="brand-mark" viewBox="0 0 512 512" role="img" aria-label="Símbolo Prisma">
          <path fill="currentColor" fill-rule="evenodd" d="M256 16 C272 16 284 24 294 38 L485 317 C498 336 499 359 486 377 C481 384 474 389 465 394 L276 491 C263 498 249 498 236 491 L45 389 C27 380 16 364 16 345 C16 335 19 325 26 316 L218 38 C228 24 240 16 256 16 Z M236 67 C238 67 240 69 240 72 L240 447 C240 452 235 455 230 452 L56 360 C45 354 43 344 50 334 L231 70 C232 68 234 67 236 67 Z"/>
        </svg>
        <span class="brand-name">Prisma</span>
      </div>

      <p class="eyebrow">Bem-vindo de volta</p>
      <h1 id="login-title">Entre na sua conta</h1>
      <p class="intro">Acesse seu espaço e continue de onde parou.</p>

      <form id="loginForm">
        <label class="field">
          <span class="field-label">Login</span>
          <input
            type="text"
            name="login"
            autocomplete="username"
            placeholder="Digite seu login"
            required
          >
        </label>

        <label class="field">
          <span class="field-label">Senha</span>
          <span class="input-wrap">
            <input
              class="password-input"
              id="password"
              type="password"
              name="password"
              autocomplete="current-password"
              placeholder="Digite sua senha"
              required
            >
            <button
              class="password-toggle"
              id="passwordToggle"
              type="button"
              aria-label="Mostrar senha"
              title="Mostrar senha"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"></path>
                <circle cx="12" cy="12" r="2.6"></circle>
              </svg>
            </button>
          </span>
        </label>

        <button class="submit" type="submit">Entrar</button>
        <p class="form-note" id="formNote" aria-live="polite">Use suas credenciais para acessar o Prisma.</p>
      </form>
    </section>

    <aside class="visual-panel" aria-label="Apresentação do Prisma">
      <svg class="visual-logo" viewBox="0 0 512 512" role="img" aria-label="Símbolo Prisma">
        <path fill="currentColor" fill-rule="evenodd" d="M256 16 C272 16 284 24 294 38 L485 317 C498 336 499 359 486 377 C481 384 474 389 465 394 L276 491 C263 498 249 498 236 491 L45 389 C27 380 16 364 16 345 C16 335 19 325 26 316 L218 38 C228 24 240 16 256 16 Z M236 67 C238 67 240 69 240 72 L240 447 C240 452 235 455 230 452 L56 360 C45 354 43 344 50 334 L231 70 C232 68 234 67 236 67 Z"/>
      </svg>

      <div class="visual-caption">
        <p class="small">Seu espaço. Suas possibilidades.</p>
        <h2>Clareza para organizar. Liberdade para criar.</h2>
        <p>Reúna suas ideias, acompanhe seus projetos e dê forma ao que você imagina.</p>
      </div>
    </aside>
  </main>

  <script>
    const root = document.documentElement;
    const themeToggle = document.getElementById("themeToggle");
    const password = document.getElementById("password");
    const passwordToggle = document.getElementById("passwordToggle");
    const loginForm = document.getElementById("loginForm");
    const formNote = document.getElementById("formNote");

    themeToggle.addEventListener("click", () => {
      const darkEnabled = root.dataset.theme !== "escuro";
      root.dataset.theme = darkEnabled ? "escuro" : "claro";
      themeToggle.querySelector("span").textContent = darkEnabled ? "Tema claro" : "Tema escuro";
    });

    passwordToggle.addEventListener("click", () => {
      const showPassword = password.type === "password";
      password.type = showPassword ? "text" : "password";
      passwordToggle.setAttribute("aria-label", showPassword ? "Ocultar senha" : "Mostrar senha");
      passwordToggle.title = showPassword ? "Ocultar senha" : "Mostrar senha";
    });

    // Protótipo: evita envio real. Substitua este listener pela integração de autenticação.
    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      formNote.textContent = "Protótipo visual: conecte este formulário ao sistema de autenticação.";
    });
  </script>
</body>
</html>
'''

path = Path("prisma-login.html")
path.write_text(html, encoding="utf-8")
print(f"Arquivo criado: {path} ({path.stat().st_size:,} bytes)")
