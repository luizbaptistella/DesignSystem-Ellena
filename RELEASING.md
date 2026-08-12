# Release Process — DS-OneBox

Checklist obrigatório para cada release.

## Pré-release

- [ ] **CI verde na `main`**: `lint`, `generate:manifest`, `build:lib` passando
- [ ] **Bundle budget verificado**: `npm run size` sem violações
- [ ] **Smoke test passou**: `npm run smoke:iife`
- [ ] **CHANGELOG.md atualizado** com a nova versão, seguindo [Keep a Changelog](https://keepachangelog.com)
- [ ] **Versão bumped em `package.json`**: `npm version [patch|minor|major]`
- [ ] **Sem `--legacy-peer-deps` em lugar nenhum** (validar via `grep -r "legacy-peer-deps" .`)
- [ ] **Sem cores hardcoded**: `npm run lint` deve passar
- [ ] **`public/llms.txt` regenerado**: `npm run build:llms`

## Versionamento SemVer

| Mudança | Bump |
|---|---|
| Quebra de API (remove export, renomeia prop, muda signature) | **MAJOR** |
| Adiciona export, nova prop opcional, novo componente, novo tema | **MINOR** |
| Fix de bug, melhoria de docs, refator sem mudança de API | **PATCH** |
| Mudança só de docs/comments | Não bump (use `[Unreleased]`) |

## Release

```bash
# 1. Garante que está na main limpa
git checkout main
git pull --rebase

# 2. Bump versão (cria commit + tag automaticamente)
npm version minor -m "release: v%s"

# 3. Push com a tag
git push --follow-tags

# 4. CI dispara publish.yml → valida artefatos → publica no NPM
# 5. CI dispara deploy.yml → builda storybook → publica GitHub Pages
# 6. (Opcional) Cria GitHub Release com changelog colado
gh release create v0.X.Y --title "v0.X.Y" --notes-file <(awk '/^## \[0.X.Y\]/,/^## \[/' CHANGELOG.md)
```

## Pós-release

- [ ] **Verificar no NPM**: `npm view ds-onebox versions --json`
- [ ] **Verificar CDN unpkg**: `curl -I https://unpkg.com/ds-onebox@0.X.Y/dist/ds-onebox.iife.js`
- [ ] **Testar exemplo mínimo** em projeto isolado:
  ```bash
  mkdir /tmp/ds-test && cd /tmp/ds-test
  npm init -y && npm install ds-onebox@0.X.Y
  # cria index.html com <script> IIFE e <link> tokens.css
  # abre no browser, verifica que renderiza
  ```
- [ ] **Anunciar internamente** (Slack #design-system)
- [ ] **Atualizar consumers** que fixaram `ds-onebox@1` (eles pegam automaticamente)

## Hotfix de emergência

Se um release introduziu regressão crítica:

```bash
git checkout v0.X.Y
git checkout -b hotfix/v0.X.Z
# fix
npm version patch -m "hotfix: v%s"
git push --follow-tags
# Após merge, main também recebe o patch
```

## Rollback

NPM não permite unpublish após 72h. Se precisar reverter:

```bash
# Opção 1: Publish um patch que reverte
git revert <commit>
npm version patch
git push --follow-tags

# Opção 2: Depreca a versão (NPM permite marcar como deprecated)
npm deprecate ds-onebox@0.X.Y "Critical bug, use 0.X.Z+"

# Opção 3: Em último caso, unpublish dentro de 72h
npm unpublish ds-onebox@0.X.Y
```

## Comunicação

| Severidade | Canal | SLA |
|---|---|---|
| Breaking change não intencional | Slack #design-system + email | Imediato |
| Bug crítico (tela não renderiza) | Slack + criar incident | < 1h |
| Bug menor | Slack apenas | < 24h |
| Mudança de docs | Próximo release notes | Sem urgência |
