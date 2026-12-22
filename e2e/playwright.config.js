import { defineConfig } from '@playwright/test'

// 画面の E2E テスト。DB・API（:8080）・画面（:5173）をつないだ状態で、ブラウザを動かして試す。
// - 手元：DB（docker compose up -d）だけ起動しておけば、API と画面は自動で起動する。
//   すでに起動していればそれを使う（reuseExistingServer）。
// - CI：.github/workflows/e2e.yml が DB を用意して実行する。

const isCI = !!process.env.CI

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  // 同じ DB を使うので、1つずつ順番に動かす
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : [['list']],

  use: {
    baseURL: 'http://localhost:5173',
    // スマホの画面の大きさ（iPhone 13 相当）。高精細で撮る
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    launchOptions: {
      // 文字の縁の色のにじみ（LCD 方式のアンチエイリアス）を切る。
      // フォーカスされた入力欄の文字が、実行ごとにわずかに違って撮れ、変更がなくても「変更あり」になるため
      args: ['--disable-lcd-text'],
    },
  },

  webServer: [
    {
      // API。E2E_BACKEND_COMMAND で起動コマンドを変えられる（例：Maven を直接使うとき）
      command: process.env.E2E_BACKEND_COMMAND ?? './mvnw -B -q spring-boot:run',
      cwd: '../backend',
      url: 'http://localhost:8080/api/health',
      reuseExistingServer: !isCI,
      timeout: 180_000,
    },
    {
      // 画面（/api は Vite が API に転送する）
      command: 'npm run dev -- --port 5173 --strictPort',
      cwd: '../frontend',
      url: 'http://localhost:5173',
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
  ],
})
