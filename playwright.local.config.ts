import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./tests/service-e2e',workers:1,fullyParallel:false,retries:0,reporter:'list',timeout:90000,expect:{timeout:15000},
  use:{baseURL:'http://localhost:3107',actionTimeout:15000,navigationTimeout:30000,trace:'off',screenshot:'off',launchOptions:process.platform==='win32'?{channel:'msedge'}:{}},
  webServer:{command:'node scripts/run-local-app.mjs',url:'http://localhost:3107/api/health',reuseExistingServer:false,timeout:180000},
});
