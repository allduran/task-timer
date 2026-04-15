# Task Timer

App para registrar tiempo por tarea. Persiste datos en localStorage.

## Desarrollo local

```bash
npm install
npm run dev
```

## Publicar en GitHub Pages

1. Crea un repo en GitHub llamado `task-timer`
2. Edita `package.json` — reemplaza `TU_USUARIO` por tu usuario de GitHub en `homepage`
3. Conecta el repo:

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/TU_USUARIO/task-timer.git
git push -u origin main
```

4. Despliega:

```bash
npm run deploy
```

5. En GitHub → Settings → Pages → Source: `gh-pages` branch

Tu app estará en: `https://TU_USUARIO.github.io/task-timer`

## Actualizar

Cada vez que hagas cambios:

```bash
npm run deploy
```
