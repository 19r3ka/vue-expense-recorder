# vue-expense-recorder

Vue 3 application designed to simplify expense management.

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vitejs.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```

## Deployment

This application uses tag-based deployment to ensure only "Release Candidate" versions reach the user and that heavy OCR assets are available offline.

### Release Process

1. When the code is ready for release, create and push a tag following semantic versioning:

   ```sh
   git tag v1.1.0
   git push --tags
   ```

2. GitHub Actions will automatically detect the `v*` pattern, build the app, and update the live site.

3. The deployment will only happen when tags matching the `v*` pattern are pushed, ignoring standard branch pushes.

### PWA Features

The application is configured as a Progressive Web App (PWA) with offline capabilities:

- Tesseract OCR engine and trained data files are precached for offline OCR functionality
- The app works offline after the first visit
- Supports installation on mobile and desktop devices
