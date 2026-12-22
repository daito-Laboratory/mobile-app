# 開発環境（Render）で動かすアプリの箱（Docker イメージ）
# 画面（React）と API（Spring Boot）を1つにまとめ、Spring Boot が両方を返す。
# 3段階で作る（マルチステージビルド）。最後の箱には、動かすのに必要なもの（Java と jar）だけを入れる。
#
# 手元で試すとき（手元の DB につなぐ例。手順は README の「開発環境」）:
#   docker build -t mobile-app .
#   docker run --rm -p 18080:8080 -e DB_HOST=host.docker.internal -e POSTGRES_PORT=5432 mobile-app

# ---- 1. 画面をビルドする（React → ブラウザがそのまま読める HTML・JS・CSS） ----
FROM node:22-slim AS frontend
WORKDIR /app/frontend
# 先に package*.json だけをコピーして npm ci する。
# ソースだけを変えたときは、この段の結果（キャッシュ）が使われて速く作り直せる
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- 2. API をビルドする（画面のファイルを static/ に入れてから、1つの jar にまとめる） ----
FROM eclipse-temurin:21-jdk AS backend
WORKDIR /app/backend
COPY backend/.mvn .mvn
COPY backend/mvnw backend/pom.xml ./
# 依存ライブラリを先に取ってくる（pom.xml が変わらなければキャッシュが使われる）
RUN ./mvnw -B -q dependency:go-offline
COPY backend/src src
COPY --from=frontend /app/frontend/dist src/main/resources/static
# テストは CI（.github/workflows/ci.yml）で動かしているので、ここでは省く
RUN ./mvnw -B -q package -DskipTests

# ---- 3. 動かす箱（Java の実行環境 + jar だけ） ----
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /app/backend/target/*.jar app.jar
# 箱に割り当てられたメモリの 75% までを Java が使う（Render の無料プランは 512MB）
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
# Render は待ち受けるポート番号を PORT で渡してくる。なければ 8080
CMD ["sh", "-c", "exec java -Dserver.port=${PORT:-8080} -jar app.jar"]
