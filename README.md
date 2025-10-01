# Vue Expense Tracker

A modern, offline-first expense tracking application built with Vue.js.

## Description

This application provides a seamless and intuitive interface for managing your daily expenses. It's designed to work both online and offline, ensuring you can track your spending anytime, anywhere. With features like real-time data synchronization, interactive maps, and a clean, responsive UI, managing your finances has never been easier.

## Key Features

- **Offline-First:** Powered by PouchDB and IndexedDB, the app works seamlessly without an internet connection.
- **Real-Time Sync:** When online, your data is automatically synced with Firebase.
- **Interactive Map:** Visualize your expenses on an interactive map using OpenLayers.
- **Modern UI:** A clean and responsive user interface built with Vuetify.
- **State Management:** Centralized state management with Pinia for a predictable and maintainable codebase.
- **Fast Development:** Built with Vite for a fast and modern development experience.

## Tech Stack

- **Frontend:** Vue 3, Vite, Vuetify
- **State Management:** Pinia
- **Database:** Firebase (for online sync), PouchDB/IndexedDB (for offline storage)
- **Maps:** OpenLayers
- **Linting & Formatting:** ESLint, Prettier

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm

### Installation

1. Clone the repository:
   ```sh
   git clone https://github.com/your-username/vue-expense-tracker.git
   ```
2. Navigate to the project directory:
   ```sh
   cd vue-expense-tracker
   ```
3. Install the dependencies:
   ```sh
   npm install
   ```

### Running the Application

To start the development server, run:

```sh
npm run dev
```

The application will be available at `http://localhost:5173`.

### Building for Production

To create a production-ready build, run:

```sh
npm run build
```

The output will be in the `dist` directory.