import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="pl-PL">
      <Head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Inter z osią optycznego rozmiaru: duże nagłówki dostają ciaśniejszy,
            „displayowy” krój, tekst zostaje czytelny - efekt bliski SF Pro */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#ffffff" />
        {/* Flaga JS przed pierwszym malowaniem: animacje „reveal” ukrywają
            treść tylko gdy skrypt może ją potem pokazać (boty i no-JS widzą
            wszystko). Bezpiecznik: jeśli aplikacja nie wystartuje w 5 s (błąd
            JS, zablokowany bundle), flaga znika i cała treść jest widoczna. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('js');setTimeout(function(){if(!window.__dnlReady)document.documentElement.classList.remove('js')},5000)",
          }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
