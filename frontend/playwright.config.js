import { defineConfig, devices } from '@playwright/test'

const isWindows = process.platform === 'win32'

// 画面の自動テスト（e2e/）の設定。使い方は README.md の「画面の自動テスト」
// DB は先に起動しておく（docker compose up -d）。バックエンドと画面は、動いていなければここで起動する
export default defineConfig({
  testDir: './e2e',
  // スクショは test-results/screenshots/ に入る（実行のたびに作り直される）
  outputDir: './test-results',
  // 結果とスクショを1つのページで見られるレポート（playwright-report/）
  reporter: [['list'], ['html', { open: 'never' }]],
  forbidOnly: !!process.env.CI,
  use: {
    ...devices['Pixel 7'], // スマホの大きさで表示する
    baseURL: 'http://localhost:5173',
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    screenshot: 'only-on-failure', // 失敗したときは、その瞬間の画面も残す
  },
  webServer: [
    {
      command: isWindows ? 'mvnw.cmd -q spring-boot:run' : './mvnw -q spring-boot:run',
      cwd: '../backend',
      url: 'http://localhost:8080/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
})
