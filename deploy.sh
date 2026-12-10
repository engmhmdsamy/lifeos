#!/bin/bash
# Rebuild and redeploy LIFE OS to the Cloudflare Pages project "lifeos".
# Needs two environment variables from the Cloudflare dashboard (My Profile > API Tokens):
#   CLOUDFLARE_API_TOKEN   token with permissions: Account > Cloudflare Pages > Edit, Account > D1 > Edit
#   CLOUDFLARE_ACCOUNT_ID  account id (Workers & Pages overview page)
# Nothing is stored in this repo; export them in your shell before running.
set -e
cd "$(dirname "$0")"
: "${CLOUDFLARE_API_TOKEN:?export CLOUDFLARE_API_TOKEN first}"
: "${CLOUDFLARE_ACCOUNT_ID:?export CLOUDFLARE_ACCOUNT_ID first}"
npm install
npx vite build
npx wrangler pages deploy dist --project-name lifeos --branch main --commit-dirty=true
