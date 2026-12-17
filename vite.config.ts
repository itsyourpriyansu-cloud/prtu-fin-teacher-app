import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// .claude/ holds agent skills with their own node:test scripts; they are not app tests.
export default defineConfig({ plugins: [react()], test: { exclude: [...configDefaults.exclude, '.claude/**'] } });
