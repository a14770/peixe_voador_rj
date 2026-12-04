# peixe_voador_rj

## Administração das bandas desenhadas

A gestão de bandas desenhadas usa Supabase para guardar os títulos, páginas e imagens, com autenticação e permissões de administrador.

1. Cria um projeto no [Supabase](https://supabase.com/).
2. Executa `supabase/schema.sql` no SQL Editor do projeto.
3. Cria a conta do administrador em **Authentication → Users** e copia o respetivo User UID.
4. Autoriza essa conta no SQL Editor:

   ```sql
   insert into public.admin_users (user_id)
   values ('UUID-DO-ADMIN');
   ```

5. Em `supabase-config.js`, preenche a URL do projeto e a chave pública (anon/publishable) encontrada em **Project Settings → API**.
   **Nunca uses a chave `service_role` neste site.**
6. Publica os ficheiros atualizados. Em **Bandas desenhadas → Gestão das BD**, o administrador pode iniciar sessão, enviar imagens e apagar bandas desenhadas.

As imagens ficam publicamente acessíveis para os visitantes do site; só administradores autenticados podem enviar ou apagar conteúdo. As permissões são aplicadas no Supabase, não apenas escondidas na interface.