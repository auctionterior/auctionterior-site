# Claude 공식 SDK(@anthropic-ai/sdk)를 functions에서 쓰기 위한 묶음 파일 만들기

Cloudflare Pages 빌드가 npm 설치 없이 돌아가도록, 공식 SDK를 한 파일로 묶어 `functions/api/_vendor/anthropic-sdk.js`에 넣어 둡니다.
SDK 버전을 올릴 때만 아래를 다시 실행합니다.

    cd tools/anthropic-vendor && npm install && npx esbuild entry.js --bundle --minify --legal-comments=inline --format=esm --platform=browser --target=es2022 --outfile=../../functions/api/_vendor/anthropic-sdk.js
