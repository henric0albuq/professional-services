# Professional Services

Imported website: https://55332f6240804464acf9d705752e0b82.live-preview.enter.pro/#servicos

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/607becf1-1829-43dd-b2d9-bde2a2e18a46).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Imagens na Vercel

Os arquivos `.asset.json` são referências de imagens públicas armazenadas na Lovable; não são imagens binárias. Na Vercel, `npm run build` baixa automaticamente todas essas imagens para `public/__l5e/assets-v1/` antes de compilar o site. Assim, logos, folder, tablet e fotos iniciais do portfólio são servidos pelo próprio endereço da Vercel, sem modificar as referências existentes. Os arquivos baixados são saída de publicação e não precisam entrar no GitHub.

Use o comando de build `npm run build` (não `vite build` diretamente) e faça um novo deploy após a sincronização do GitHub. Fora da Vercel, use `EXPORT_LOVABLE_ASSETS=1 npm run build` para exportar as imagens.

O portfólio continua lendo suas fotos e descrições da Lovable Cloud. As fotos adicionadas pela área administrativa usam links seguros da Cloud e não são copiadas para o GitHub. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` na hospedagem com os valores públicos do projeto; não use chaves administrativas. O servidor aceita também `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. Não altere as permissões do armazenamento para publicar o site.
