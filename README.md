# Avasri Mobile

**Avasri – Intelligent Property Management Platform**

Avasri Mobile is the cross-platform mobile application for the Avasri property management ecosystem. It is built with React Native and Expo, targeting iOS and Android while integrating with the existing Avasri backend services.

The mobile application is developed with a focus on maintainability, reusable UI components, consistent design patterns, performance, and cross-platform compatibility.

---

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Available Scripts](#available-scripts)
- [Application Identifiers](#application-identifiers)
- [Development Workflow](#development-workflow)
- [Code Quality and CI](#code-quality-and-ci)
- [Building the Application](#building-the-application)
- [Architecture and Engineering Guidelines](#architecture-and-engineering-guidelines)
- [Related Repositories](#related-repositories)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Avasri is an intelligent property management platform designed to support property owners, tenants, and platform administrators through a connected digital ecosystem.

The mobile application extends the Avasri ecosystem to iOS and Android devices.

### Platform Components

| Application        | Technology          | Responsibility                   |
| ------------------ | ------------------- | -------------------------------- |
| Mobile Application | React Native + Expo | Cross-platform mobile experience |
| Web Application    | React               | Owner and tenant web experience  |
| Admin Application  | Next.js             | Platform administration          |
| Backend Services   | Node.js + Express   | REST APIs and business logic     |
| Database           | MongoDB             | Application data management      |

The mobile application reuses the existing backend services rather than introducing a separate backend implementation.

---

## Technology Stack

### Core Framework

| Technology      | Version            |
| --------------- | ------------------ |
| Expo SDK        | ~58.1.5            |
| React           | 19.3.0             |
| React Native    | 0.88.2             |
| Expo Router     | ~58.1.2            |
| TypeScript      | ~6.0.3             |
| Node.js         | 26.5.0 (CI target) |
| Package Manager | npm                |

### Libraries and Integrations

- Expo Router – File-based navigation and routing.
- Expo Secure Store – Secure local storage capabilities.
- Expo Document Picker – Document selection.
- Expo File System – File-system operations.
- Expo Sharing – Native sharing capabilities.
- React Native Reanimated – Animation support.
- React Native Gesture Handler – Gesture interactions.
- React Native Safe Area Context – Safe-area management.
- React Native SVG – SVG rendering.
- Lucide React Native – Icon library.

### Development and Quality

- ESLint
- TypeScript
- Expo Doctor
- GitHub Actions
- EAS Build

---

## Repository Structure

The project follows an organized Expo application structure.

```text
avasri-mobile/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── assets/
│   ├── fonts/
│   └── images/
│
├── scripts/
│
├── src/
│   └── app/
│       ├── _layout.tsx
│       └── ...
│
├── .env
├── .gitignore
├── AGENTS.md
├── app.json
├── eslint.config.js
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

The structure above illustrates the main project areas. Refer to the repository for the current implementation and additional application modules.

---

## Prerequisites

Before setting up the project, ensure that the following tools are installed:

- Node.js 26.5.0
- npm
- Git
- Visual Studio Code or another preferred IDE

For native development and device testing:

- Android Studio and Android SDK for Android emulator development.
- Xcode for iOS simulator development (macOS only).
- Expo Go for supported development scenarios.

Verify the installed versions:

```bash
node --version
npm --version
git --version
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/anmolmayank/avasri-mobile.git

cd avasri-mobile
```

### 2. Install dependencies

Use `npm ci` when installing from the committed lockfile:

```bash
npm ci
```

For regular local dependency installation, you can also use:

```bash
npm install
```

### 3. Configure environment variables

Create a local environment configuration file:

```bash
touch .env
```

Add the environment variables required by your local development setup.

Do not commit private credentials, access tokens, signing credentials, or other secrets.

### 4. Start the development server

```bash
npm start
```

Or:

```bash
npx expo start
```

### 5. Run on a platform

Android:

```bash
npm run android
```

iOS:

```bash
npm run ios
```

Web:

```bash
npm run web
```

For native development commands, ensure the relevant platform tooling is installed and configured.

---

## Environment Configuration

Environment-specific configuration should be maintained separately from application source code.

Typical configuration categories include:

| Configuration         | Purpose                               |
| --------------------- | ------------------------------------- |
| API base URL          | Backend API endpoint                  |
| Environment           | Development, staging, or production   |
| Feature configuration | Environment-specific feature settings |

Example:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
```

Replace the example URL with the appropriate backend endpoint.

**Security considerations:**

- Never store private API keys or server secrets in `EXPO_PUBLIC_*` variables.
- Public Expo environment variables can be included in the client bundle.
- Keep sensitive credentials out of Git.
- Use environment-specific configuration for development and production.

---

## Available Scripts

The following npm scripts are currently defined in `package.json`.

| Command                 | Description                                    |
| ----------------------- | ---------------------------------------------- |
| `npm start`             | Starts the Expo development server             |
| `npm run android`       | Starts the Android native development workflow |
| `npm run ios`           | Starts the iOS native development workflow     |
| `npm run web`           | Starts the web development workflow            |
| `npm run lint`          | Runs ESLint through Expo                       |
| `npm run reset-project` | Executes the Expo starter reset script         |

TypeScript validation:

```bash
npx tsc --noEmit
```

Expo project diagnostics:

```bash
npx expo-doctor
```

---

## Application Identifiers

Avasri uses permanent application identifiers across both platforms.

| Platform               | Identifier          |
| ---------------------- | ------------------- |
| iOS Bundle Identifier  | `com.avasri.mobile` |
| Android Application ID | `com.avasri.mobile` |
| Expo Slug              | `avasri-mobile`     |
| Application Name       | `Avasri`            |
| App Version            | `1.0.0`             |

These identifiers are configured in `app.json`.

Avoid changing application identifiers after distributing builds, as doing so can affect application upgrades and store identity.

---

## Development Workflow

The recommended development workflow is:

1. Pull the latest changes from `main`.
2. Create a feature branch.
3. Implement the required functionality.
4. Run lint and TypeScript validation locally.
5. Test the changes on the relevant platform.
6. Commit changes with a meaningful message.
7. Push the branch and create a pull request.
8. Review CI results before merging.

Example:

```bash
git checkout main
git pull origin main

git checkout -b feature/your-feature-name

npm run lint
npx tsc --noEmit

git add .
git commit -m "feat(mobile): implement feature"

git push origin feature/your-feature-name
```

---

## Code Quality and CI

Avasri Mobile uses GitHub Actions for continuous integration.

The CI workflow is intended to validate:

- Dependency installation using `npm ci`.
- ESLint checks.
- TypeScript compilation checks.
- Expo project diagnostics using Expo Doctor.

The workflow is configured to run for pushes and pull requests targeting `main`.

CI configuration:

```text
.github/workflows/ci.yml
```

The project currently does not define a dedicated automated unit-test script.

---

## Building the Application

Avasri Mobile uses Expo Application Services (EAS) for cloud-based native application builds.

EAS Build supports Android and iOS build workflows.

### Build Profiles

The intended build profiles are:

| Profile     | Purpose                   |
| ----------- | ------------------------- |
| Development | Development client builds |
| Preview     | Internal testing builds   |
| Production  | Release builds            |

Build configuration is maintained in:

```text
eas.json
```

### EAS CLI

Install or invoke the EAS CLI:

```bash
npx eas-cli --version
```

Authenticate:

```bash
npx eas-cli login
```

Configure EAS for the project:

```bash
npx eas-cli build:configure
```

Example Android preview build:

```bash
npx eas-cli build --platform android --profile preview
```

Example production build:

```bash
npx eas-cli build --platform all --profile production
```

Build execution and distribution depend on the configured EAS project, build profile, platform credentials, and available service quotas.

---

## Architecture and Engineering Guidelines

The project follows these engineering principles:

### 1. Reusability

- Prefer reusable UI components.
- Maintain shared design tokens and theme definitions.
- Avoid duplicating platform-specific implementations when a shared solution is practical.

### 2. Type Safety

- Use TypeScript for application development.
- Avoid unnecessary use of `any`.
- Define explicit interfaces and types for API contracts and component properties.

### 3. Cross-platform Compatibility

- Follow React Native and Expo recommended patterns.
- Handle platform-specific behavior explicitly where required.
- Validate functionality on both Android and iOS.

### 4. Performance

- Avoid unnecessary component re-renders.
- Optimize expensive rendering operations.
- Use appropriate list virtualization.
- Manage application resources and asynchronous operations carefully.

### 5. Security

- Keep sensitive credentials outside source control.
- Use secure storage mechanisms for sensitive local application data.
- Validate authentication and authorization through backend services.
- Never rely solely on client-side authorization.

### 6. Navigation

- Use Expo Router for file-based routing.
- Keep navigation structures organized.
- Follow consistent authentication and navigation patterns.

---

## Related Repositories

Avasri is developed as a connected application ecosystem.

| Repository                                                            | Description                      |
| --------------------------------------------------------------------- | -------------------------------- |
| [avasri-mobile](https://github.com/anmolmayank/avasri-mobile)         | React Native mobile application  |
| [avasri-web](https://github.com/anmolmayank/avasri-web)               | React web application            |
| [avasri-admin-Next](https://github.com/anmolmayank/avasri-admin-Next) | Next.js platform administration  |
| [avasri-api](https://github.com/anmolmayank/avasri-api)               | Node.js backend and API services |

---

## Contributing

Development contributions should follow the established project conventions.

Before submitting changes:

- Ensure the application builds successfully in your development environment.
- Run ESLint.
- Run TypeScript validation.
- Test platform-specific functionality where applicable.
- Avoid committing generated files, local environment files, and credentials.

---

## License and Copyright

Copyright © 2026 Avasri. All rights reserved.

This repository is publicly accessible for viewing and reference purposes only.

The source code, application architecture, implementation, design assets, and related materials are proprietary and confidential intellectual property of their respective rights holder.

No permission is granted to copy, modify, distribute, sublicense, commercially exploit, or create derivative works from any part of this repository without prior written permission.

Public availability of this repository does not constitute an open-source license or grant any rights to use its contents beyond what is permitted by applicable law.
