import { register } from 'node:module';

register(new URL('./resolveHook.mjs', import.meta.url));
